import { describe, expect, it } from "vitest";
import { dollyProgress, starFrame } from "./stars";

describe("starFrame", () => {
  it("keeps the hero framing on desktop", () => {
    expect(starFrame("hero", 1600, 900, false)).toEqual({ f: 900 * 1.15, ox: 800, oy: 900 * 0.42 });
  });

  it("keeps the hero framing on phones", () => {
    expect(starFrame("hero", 400, 800, true)).toEqual({ f: 400 * 0.72, ox: 200, oy: 800 * 0.36 });
  });

  it("centres a tighter, larger cloud in the menu box", () => {
    expect(starFrame("menu", 600, 700, false)).toEqual({ f: 600 * 2.6, ox: 300, oy: 350 });
  });
});

describe("dollyProgress", () => {
  it("is 0 with the hero at the top and 1 once 45 % of it has scrolled away", () => {
    expect(dollyProgress(0, 900)).toBe(0);
    expect(dollyProgress(405, 900)).toBe(1);
    expect(dollyProgress(900, 900)).toBe(1);
  });

  it("eases in and out: half way at 22.5 %, slower at both ends than in the middle", () => {
    expect(dollyProgress(202.5, 900)).toBeCloseTo(0.5);
    const step = (y: number) => dollyProgress(y + 20, 900) - dollyProgress(y, 900);
    expect(step(0)).toBeLessThan(step(192));
    expect(step(385)).toBeLessThan(step(192));
  });

  it("stays inside 0..1 above the top, and with no height", () => {
    expect(dollyProgress(-50, 900)).toBe(0);
    expect(dollyProgress(100, 0)).toBe(0);
  });
});
