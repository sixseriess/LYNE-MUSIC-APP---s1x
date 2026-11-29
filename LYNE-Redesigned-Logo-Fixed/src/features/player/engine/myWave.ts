import { api } from "@/shared/api";
import type { ApiRadioTrack } from "@/shared/api";
import { getAuthSession } from "@/shared/api/auth-session";

export type MyWaveMode =
  | "auto"
  | "familiar"
  | "new"
  | "balanced"
  | "your-pace"
  | "fresh";

const MODE_KEY = "lyne_my_wave_mode_v1";
const PROFILE_TTL_MS = 3 * 60 * 1000;

interface FamiliarityProfile {
  playedTrackIds: Set<string>;
  likedTrackIds: Set<string>;
  artistPlayCounts: Map<string, number>;
  recentTrackOrder: Map<string, number>;
  familiarTracks: ApiRadioTrack[];
}

const EMPTY_PROFILE: FamiliarityProfile = {
  playedTrackIds: new Set(),
  likedTrackIds: new Set(),
  artistPlayCounts: new Map(),
  recentTrackOrder: new Map(),
  familiarTracks: [],
};

let cachedProfile: FamiliarityProfile | null = null;
let cachedAt = 0;
let profileRequest: Promise<FamiliarityProfile> | null = null;

export function getMyWaveMode(): MyWaveMode {
  try {
    const value = localStorage.getItem(MODE_KEY);
    if (
      value === "familiar" ||
      value === "new" ||
      value === "balanced" ||
      value === "your-pace" ||
      value === "fresh"
    ) return value;
  } catch {}
  return "auto";
}

async function loadFamiliarityProfile(): Promise<FamiliarityProfile> {
  const username = getAuthSession()?.user?.username;
  if (!username) return EMPTY_PROFILE;

  const [historyResult, likesResult] = await Promise.allSettled([
    api.getUserHistory(username, undefined, "100"),
    api.listLikedTracks(100),
  ]);
  const profile: FamiliarityProfile = {
    playedTrackIds: new Set(),
    likedTrackIds: new Set(),
    artistPlayCounts: new Map(),
    recentTrackOrder: new Map(),
    familiarTracks: [],
  };
  const familiarById = new Map<string, ApiRadioTrack>();

  if (historyResult.status === "fulfilled") {
    historyResult.value.items.forEach((entry, index) => {
      const track = entry.track;
      if (!track?.id) return;
      const countsAsFamiliar =
        entry.completed || entry.playedDurationMs >= 30_000 || entry.completionRate >= 0.5;
      if (!countsAsFamiliar) return;
      profile.playedTrackIds.add(track.id);
      profile.recentTrackOrder.set(track.id, index);
      familiarById.set(track.id, track);
      for (const artist of track.artists ?? []) {
        if (artist.id) profile.artistPlayCounts.set(
          artist.id,
          (profile.artistPlayCounts.get(artist.id) ?? 0) + 1,
        );
      }
    });
  }

  if (likesResult.status === "fulfilled") {
    for (const item of likesResult.value.items) {
      if (item.track?.id) {
        profile.likedTrackIds.add(item.track.id);
        familiarById.set(item.track.id, item.track);
      }
    }
  }
  profile.familiarTracks = Array.from(familiarById.values());
  return profile;
}

async function getFamiliarityProfile(): Promise<FamiliarityProfile> {
  if (cachedProfile && Date.now() - cachedAt < PROFILE_TTL_MS) return cachedProfile;
  if (profileRequest) return profileRequest;
  profileRequest = loadFamiliarityProfile()
    .catch(() => EMPTY_PROFILE)
    .then((profile) => {
      cachedProfile = profile;
      cachedAt = Date.now();
      return profile;
    })
    .finally(() => { profileRequest = null; });
  return profileRequest;
}

function familiarityScore(track: ApiRadioTrack, profile: FamiliarityProfile): number {
  let score = 0;
  if (profile.playedTrackIds.has(track.id)) score += 100;
  if (profile.likedTrackIds.has(track.id)) score += 120;
  for (const artist of track.artists ?? []) {
    score += Math.min(40, (profile.artistPlayCounts.get(artist.id) ?? 0) * 5);
  }
  const recent = profile.recentTrackOrder.get(track.id);
  if (recent !== undefined) score += Math.max(0, 20 - recent);
  return score;
}

export function arrangeRadioTracks(
  items: ApiRadioTrack[],
  mode: MyWaveMode,
  profile: FamiliarityProfile = EMPTY_PROFILE,
): ApiRadioTrack[] {
  if (items.length === 0) return items;
  if (mode === "auto") return items.slice(0, 20);

  const ranked = items.map((track, index) => ({
    track,
    index,
    score: familiarityScore(track, profile),
  }));
  const fresh = ranked.filter((entry) => entry.score === 0);
  const familiar = ranked
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index);
  const includedIds = new Set(items.map((track) => track.id));

  for (const track of profile.familiarTracks) {
    if (!track.id || includedIds.has(track.id)) continue;
    includedIds.add(track.id);
    familiar.push({
      track,
      index: items.length + familiar.length,
      score: familiarityScore(track, profile),
    });
  }
  familiar.sort((a, b) => b.score - a.score || a.index - b.index);

  const freshRatio = mode === "familiar" ? 0.1
    : mode === "new" ? 1
    : mode === "balanced" ? 0.5
    : mode === "fresh" ? 0.7
    : 0.25;
  const targetCount = Math.min(20, fresh.length + familiar.length);
  let freshCount = Math.min(fresh.length, Math.round(targetCount * freshRatio));
  let familiarCount = Math.min(familiar.length, targetCount - freshCount);

  // If one side has fewer candidates than the selected mix needs, fill from the other.
  if (freshCount + familiarCount < targetCount) {
    freshCount = Math.min(fresh.length, targetCount - familiarCount);
    familiarCount = Math.min(familiar.length, targetCount - freshCount);
  }

  const selectedFresh = fresh.slice(0, freshCount);
  const selectedFamiliar = familiar.slice(0, familiarCount);
  if (mode === "new") {
    return [...selectedFresh, ...selectedFamiliar].map((entry) => entry.track);
  }

  const result: typeof ranked = [];
  let freshIndex = 0;
  let familiarIndex = 0;
  while (freshIndex < selectedFresh.length || familiarIndex < selectedFamiliar.length) {
    const desiredFreshCount = Math.round((result.length + 1) * freshRatio);
    const shouldAddFresh = freshIndex < selectedFresh.length &&
      (familiarIndex >= selectedFamiliar.length || freshIndex < desiredFreshCount);
    if (shouldAddFresh) result.push(selectedFresh[freshIndex++]);
    else if (familiarIndex < selectedFamiliar.length) result.push(selectedFamiliar[familiarIndex++]);
    else result.push(selectedFresh[freshIndex++]);
  }
  return result.map((entry) => entry.track);
}

export async function applyMyWaveMode(items: ApiRadioTrack[]): Promise<ApiRadioTrack[]> {
  const mode = getMyWaveMode();
  if (mode === "auto") return items.slice(0, 20);
  if (items.length < 2) return items;
  const profile = await getFamiliarityProfile();
  return arrangeRadioTracks(items, mode, profile);
}

export function clearMyWaveProfileCacheForTests() {
  cachedProfile = null;
  cachedAt = 0;
  profileRequest = null;
}
