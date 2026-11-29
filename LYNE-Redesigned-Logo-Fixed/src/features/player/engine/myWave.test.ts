import { describe, expect, it } from "vitest";
import type { ApiRadioTrack } from "@/shared/api";
import { arrangeRadioTracks } from "./myWave";

const tracks = Array.from({ length: 20 }, (_, index) => ({
  id: `track-${index}`,
  title: `Track ${index}`,
  artists: [{ id: index < 10 ? "familiar-artist" : `artist-${index}`, name: "Artist" }],
  durationMs: 180000,
})) satisfies ApiRadioTrack[];

const profile = {
  playedTrackIds: new Set(tracks.slice(0, 10).map((track) => track.id)),
  likedTrackIds: new Set<string>(),
  artistPlayCounts: new Map([["familiar-artist", 4]]),
  recentTrackOrder: new Map<string, number>(),
};

describe("My Wave recommendation modes", () => {
  it("leaves Auto in server-provided order", () => {
    expect(arrangeRadioTracks(tracks, "auto", profile)).toEqual(tracks);
  });

  it("puts unheard tracks first in New mode", () => {
    const result = arrangeRadioTracks(tracks, "new", profile);
    expect(result.slice(0, 10).map((track) => track.id)).toEqual(
      tracks.slice(10).map((track) => track.id),
    );
  });

  it("keeps approximately 10% fresh tracks in Familiar mode", () => {
    const result = arrangeRadioTracks(tracks, "familiar", profile);
    const freshCount = result.filter((track) => !profile.playedTrackIds.has(track.id)).length;
    expect(freshCount).toBe(2);
  });

  it("balances familiar and fresh tracks", () => {
    const result = arrangeRadioTracks(tracks, "balanced", profile);
    const freshCount = result.filter((track) => !profile.playedTrackIds.has(track.id)).length;
    expect(freshCount).toBe(10);
  });

  it("targets 70% fresh tracks in Fresh mode", () => {
    const result = arrangeRadioTracks(tracks, "fresh", profile);
    const freshCount = result.filter((track) => !profile.playedTrackIds.has(track.id)).length;
    expect(freshCount).toBe(14);
  });
});
