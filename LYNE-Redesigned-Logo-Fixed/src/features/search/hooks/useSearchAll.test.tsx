// @vitest-environment jsdom
import React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/shared/api";
import { useSearchAll } from "./useSearchAll";

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

vi.mock("@/shared/api", () => ({
  api: { search: vi.fn() },
}));

describe("useSearchAll", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    container = document.createElement("div");
    document.body.appendChild(container);
    root = createRoot(container);
    vi.clearAllMocks();
  });

  afterEach(() => {
    act(() => root.unmount());
    document.body.removeChild(container);
  });

  it("does not repeatedly request a query that legitimately has no results", async () => {
    vi.mocked(api.search).mockResolvedValue({ items: [] } as any);
    let result: ReturnType<typeof useSearchAll> | undefined;

    function Probe() {
      result = useSearchAll("no matching song", {
        enabled: true,
        limit: 20,
        debounceMs: 0,
      });
      return null;
    }

    act(() => {
      root.render(<Probe />);
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(api.search).toHaveBeenCalledTimes(1);
    expect(result?.hasLoaded).toBe(true);
    expect(result?.loading).toBe(false);
    expect(result?.items).toEqual([]);
  });

  it("keeps failed searches from looping and allows an explicit retry", async () => {
    vi.mocked(api.search)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ items: [] } as any);
    let result: ReturnType<typeof useSearchAll> | undefined;

    function Probe() {
      result = useSearchAll("retry this search", {
        enabled: true,
        limit: 20,
        debounceMs: 0,
      });
      return null;
    }

    act(() => {
      root.render(<Probe />);
    });
    await act(async () => {
      // Allow the passive effect to schedule and complete its zero-delay debounce.
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(api.search).toHaveBeenCalledTimes(1);
    expect(result?.partialWarning).toContain("Press Enter");

    await act(async () => {
      result?.runNow();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(api.search).toHaveBeenCalledTimes(2);
    expect(result?.partialWarning).toBeUndefined();
  });
});
