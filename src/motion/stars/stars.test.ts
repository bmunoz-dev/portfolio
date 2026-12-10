import { describe, expect, it } from "vitest";
import { starFrame } from "./stars";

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
