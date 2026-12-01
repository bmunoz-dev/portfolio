import { describe, expect, it, vi } from "vitest";
import { getDive, onDive, setDive } from "./diveStore";

describe("diveStore", () => {
  it("is 0 for a stage that never descended", () => {
    expect(getDive({} as HTMLElement)).toBe(0);
  });

  it("keeps one value per stage and tells only that stage's listeners", () => {
    const a = {} as HTMLElement;
    const b = {} as HTMLElement;
    const seen = vi.fn();
    const off = onDive(a, seen);
    setDive(a, 0.4);
    setDive(b, 0.9);
    expect(getDive(a)).toBe(0.4);
    expect(getDive(b)).toBe(0.9);
    expect(seen).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledWith(0.4);
    setDive(a, 0.4);
    expect(seen).toHaveBeenCalledTimes(1);
    off();
    setDive(a, 0.5);
    expect(seen).toHaveBeenCalledTimes(1);
  });
});
