import { describe, expect, it } from "vitest";
import type { ApiRadioTrack } from "@/shared/api";
import { arrangeRadioTracks } from "./myWave";

const tracks = Array.from({ length: 24 }, (_, index) => ({
  id: `track-${index}`,
  title: `Track ${index}`,
  artists: [{ id: index < 10 ? "familiar-artist" : `artist-${index}`, name: "Artist" }],
  durationMs: 180000,
})) satisfies ApiRadioTrack[];

const familiarExtras = Array.from({ length: 8 }, (_, index) => ({
  id: `saved-${index}`,
  title: `Saved ${index}`,
  artists: [{ id: "familiar-artist", name: "Artist" }],
  durationMs: 180000,
})) satisfies ApiRadioTrack[];

const profile = {
  playedTrackIds: new Set(tracks.slice(0, 10).map((track) => track.id)),
  likedTrackIds: new Set<string>(),
  artistPlayCounts: new Map([["familiar-artist", 4]]),
  recentTrackOrder: new Map<string, number>(),
  familiarTracks: [...tracks.slice(0, 10), ...familiarExtras],
};
const familiarIds = new Set(profile.familiarTracks.map((track) => track.id));
const freshCount = (items: ApiRadioTrack[]) =>
  items.filter((track) => !familiarIds.has(track.id)).length;

describe("My Wave recommendation modes", () => {
  it("leaves Auto in server-provided order", () => {
    expect(arrangeRadioTracks(tracks, "auto", profile)).toEqual(tracks.slice(0, 20));
  });

  it("puts unheard tracks first in New mode", () => {
    const result = arrangeRadioTracks(tracks, "new", profile);
    expect(result).toHaveLength(14);
    expect(result.map((track) => track.id)).toEqual(
      tracks.slice(10).map((track) => track.id),
    );
  });

  it("builds a 90/10 familiar mix", () => {
    const result = arrangeRadioTracks(tracks, "familiar", profile);
    expect(result).toHaveLength(20);
    expect(freshCount(result)).toBe(2);
  });

  it("balances familiar and fresh tracks", () => {
    const result = arrangeRadioTracks(tracks, "balanced", profile);
    expect(result).toHaveLength(20);
    expect(freshCount(result)).toBe(10);
  });

  it("targets 70% fresh tracks in Fresh mode", () => {
    const result = arrangeRadioTracks(tracks, "fresh", profile);
    expect(result).toHaveLength(20);
    expect(freshCount(result)).toBe(14);
  });

  it("uses a personalized familiar-first mix for Your Pace", () => {
    const result = arrangeRadioTracks(tracks, "your-pace", profile);
    expect(result).toHaveLength(20);
    expect(freshCount(result)).toBe(5);
  });
});
