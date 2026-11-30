import { playerEngine } from "@/features/player";
import { api, mediaUrl, toClientTrack } from "@/shared/api";

export interface ReleaseHint {
  releaseType?: string;
  trackCount?: number;
}

const QUICK_LOOK_MS = 350;

export function isSingleRelease(hint: ReleaseHint): boolean | undefined {
  if (hint.releaseType === "single" || hint.trackCount === 1) return true;
  if (hint.releaseType === "ep") return false;
  if (hint.trackCount !== undefined && hint.trackCount > 1) return false;
  return undefined;
}

function wait(ms: number): Promise<null> {
  return new Promise((resolve) => setTimeout(() => resolve(null), ms));
}

/**
 * Match the newer desktop release interaction without replacing LYNE's catalog
 * adapter: one-track releases play immediately, while albums/EPs open normally.
 */
export async function openRelease(
  id: string,
  open: () => void,
  hint: ReleaseHint = {},
): Promise<void> {
  const single = isSingleRelease(hint);
  if (single === false) {
    open();
    return;
  }

  const lookup = api.getAlbum(id).catch(() => null);
  const data =
    single === true
      ? await lookup
      : await Promise.race([lookup, wait(QUICK_LOOK_MS)]);

  const tracks = (data?.tracks ?? []).map((track) => toClientTrack(track));
  if (!data || tracks.length !== 1) {
    open();
    return;
  }

  const coverUrl = data.cover?.url
    ? mediaUrl(data.cover.url)
    : tracks[0]?.coverUrl;

  playerEngine.clearQueue();
  void playerEngine.playTrack(
    tracks[0],
    tracks,
    `album:${id}`,
    coverUrl,
  );
}
