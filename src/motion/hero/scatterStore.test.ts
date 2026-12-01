import { describe, expect, it, vi } from "vitest";
import { getScatter, onScatter, setScatter } from "./scatterStore";

describe("scatterStore", () => {
  it("is 0 for a stage that never scattered", () => {
    expect(getScatter({} as HTMLElement)).toBe(0);
  });

  it("keeps one value per stage and tells only that stage's listeners", () => {
    const a = {} as HTMLElement;
    const b = {} as HTMLElement;
    const seen = vi.fn();
    const off = onScatter(a, seen);
    setScatter(a, 0.4);
    setScatter(b, 0.9);
    expect(getScatter(a)).toBe(0.4);
    expect(getScatter(b)).toBe(0.9);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledWith(0.4);
    setScatter(a, 0.4);
    expect(seen).toHaveBeenCalledTimes(1);
    off();
    setScatter(a, 0.5);
    expect(seen).toHaveBeenCalledTimes(1);
  });
});
