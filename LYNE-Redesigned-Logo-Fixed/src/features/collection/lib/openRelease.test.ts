import { beforeEach, describe, expect, it, vi } from "vitest";

const { getAlbum, playTrack, clearQueue } = vi.hoisted(() => ({
  getAlbum: vi.fn(),
  playTrack: vi.fn(),
  clearQueue: vi.fn(),
}));

vi.mock("@/shared/api", () => ({
  api: { getAlbum },
  mediaUrl: (url: string) => url,
  toClientTrack: (track: unknown) => track,
}));

vi.mock("@/features/player", () => ({
  playerEngine: { playTrack, clearQueue },
}));

import { isSingleRelease, openRelease } from "./openRelease";

const track = (id: string) => ({ id, title: id, artists: "Artist" });

describe("isSingleRelease", () => {
  it("recognizes a single by its release type or track count", () => {
    expect(isSingleRelease({ releaseType: "single" })).toBe(true);
    expect(isSingleRelease({ trackCount: 1 })).toBe(true);
  });

  it("recognizes albums and EPs as multi-track releases", () => {
    expect(isSingleRelease({ trackCount: 12 })).toBe(false);
    expect(isSingleRelease({ releaseType: "ep" })).toBe(false);
  });

  it("does not guess when release metadata is missing", () => {
    expect(isSingleRelease({})).toBeUndefined();
  });
});

describe("openRelease", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  it("plays a one-track release directly", async () => {
    const singleTrack = track("track-1");
    getAlbum.mockResolvedValue({
      tracks: [singleTrack],
      cover: { url: "cover-url" },
    });
    const open = vi.fn();

    await openRelease("single-1", open, { releaseType: "single" });

    expect(open).not.toHaveBeenCalled();
    expect(clearQueue).toHaveBeenCalledOnce();
    expect(playTrack).toHaveBeenCalledWith(
      singleTrack,
      [singleTrack],
      "album:single-1",
      "cover-url",
    );
  });

  it("opens a release page if the lookup contains multiple tracks", async () => {
    getAlbum.mockResolvedValue({ tracks: [track("one"), track("two")] });
    const open = vi.fn();

    await openRelease("release-1", open, { releaseType: "single" });

    expect(open).toHaveBeenCalledOnce();
    expect(playTrack).not.toHaveBeenCalled();
  });

  it("opens known albums without requesting their track list", async () => {
    const open = vi.fn();

    await openRelease("album-1", open, { trackCount: 10 });

    expect(open).toHaveBeenCalledOnce();
    expect(getAlbum).not.toHaveBeenCalled();
  });

  it("plays an unknown release if its quick lookup finds one track", async () => {
    getAlbum.mockResolvedValue({ tracks: [track("one")] });
    const open = vi.fn();

    await openRelease("unknown-single", open);

    expect(open).not.toHaveBeenCalled();
    expect(playTrack).toHaveBeenCalledOnce();
  });

  it("opens an unknown release when the quick lookup is slow", async () => {
    vi.useFakeTimers();
    getAlbum.mockReturnValue(new Promise(() => undefined));
    const open = vi.fn();

    const pending = openRelease("slow-release", open);
    await vi.advanceTimersByTimeAsync(400);
    await pending;

    expect(open).toHaveBeenCalledOnce();
    expect(playTrack).not.toHaveBeenCalled();
  });
});
