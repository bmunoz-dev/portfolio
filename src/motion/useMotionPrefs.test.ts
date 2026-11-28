// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMotionPrefs } from "./useMotionPrefs";

type Flags = { reduce: boolean; fine: boolean; wide: boolean };

function mockMQ(flags: Flags) {
  const listeners = new Map<string, Set<() => void>>();
  const state = { ...flags };
  const matches = (q: string) =>
    q.includes("prefers-reduced-motion") ? state.reduce : q.includes("pointer: fine") ? state.fine : q.includes("min-width") ? state.wide : false;
  vi.stubGlobal("matchMedia", (q: string) => ({
    get matches() {
      return matches(q);
    },
    media: q,
    addEventListener: (_: string, cb: () => void) => {
      if (!listeners.has(q)) listeners.set(q, new Set());
      listeners.get(q)!.add(cb);
    },
    removeEventListener: (_: string, cb: () => void) => listeners.get(q)?.delete(cb),
  }));
  return {
    set(next: Partial<Flags>) {
      Object.assign(state, next);
      listeners.forEach((set) => set.forEach((cb) => cb()));
    },
    count: () => [...listeners.values()].reduce((n, s) => n + s.size, 0),
  };
}

afterEach(() => vi.unstubAllGlobals());

describe("useMotionPrefs", () => {
  it("full only when not reduced, fine pointer and wide", () => {
    mockMQ({ reduce: false, fine: true, wide: true });
    expect(renderHook(useMotionPrefs).result.current.full).toBe(true);
  });
  it("not full under reduced motion", () => {
    mockMQ({ reduce: true, fine: true, wide: true });
    expect(renderHook(useMotionPrefs).result.current.full).toBe(false);
  });
  it("not full on touch or narrow", () => {
    mockMQ({ reduce: false, fine: false, wide: true });
    expect(renderHook(useMotionPrefs).result.current.full).toBe(false);
    mockMQ({ reduce: false, fine: true, wide: false });
    expect(renderHook(useMotionPrefs).result.current.full).toBe(false);
  });
  it("reacts to media query changes and cleans up", () => {
    const mq = mockMQ({ reduce: false, fine: true, wide: true });
    const { result, unmount } = renderHook(useMotionPrefs);
    expect(result.current.full).toBe(true);
    act(() => mq.set({ reduce: true }));
    expect(result.current.reduced).toBe(true);
    expect(result.current.full).toBe(false);
    unmount();
    expect(mq.count()).toBe(0);
  });
});
