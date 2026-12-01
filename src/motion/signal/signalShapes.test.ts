import { describe, expect, it } from "vitest";
import { PROFILE_SECTIONS } from "@/lib/profile-sections";
import { buildShape, MEDELLIN_POINTS, seeded } from "./signalShapes";

const radius = (t: Float32Array, i: number) => Math.hypot(t[i * 3], t[i * 3 + 1], t[i * 3 + 2]);

describe("buildShape", () => {
  it("gives every route a full, finite cloud", () => {
    for (const s of PROFILE_SECTIONS) {
      const { targets, hot } = buildShape(s, 500);
      expect(targets).toHaveLength(1500);
      expect(hot).toHaveLength(500);
      expect([...targets].every(Number.isFinite)).toBe(true);
      expect([...targets].every((v) => Math.abs(v) <= 1.7)).toBe(true);
    }
  });

  it("is deterministic for a seed", () => {
    expect(buildShape("drops", 200, 3).targets).toEqual(buildShape("drops", 200, 3).targets);
    expect(buildShape("drops", 200, 3).targets).not.toEqual(buildShape("drops", 200, 4).targets);
  });

  it("puts whoami on a unit sphere", () => {
    const { targets } = buildShape("whoami", 400);
    for (let i = 0; i < 400; i++) expect(radius(targets, i)).toBeCloseTo(1, 1);
  });

  it("stacks three discs for the stack route", () => {
    const { targets } = buildShape("stack", 600);
    const levels = new Set<number>();
    for (let i = 0; i < 600; i++) levels.add(Math.round(targets[i * 3 + 1] / 0.62));
    expect([...levels].sort()).toEqual([-1, 0, 1]);
  });

  it("lights only Medellín on the globe", () => {
    const { targets, hot } = buildShape("availability", 800);
    expect(hot.slice(0, MEDELLIN_POINTS).every((h) => h === 1)).toBe(true);
    expect(hot.slice(MEDELLIN_POINTS).every((h) => h === 0)).toBe(true);
    // Medellín is just north of the equator.
    const ys = Array.from({ length: MEDELLIN_POINTS }, (_, i) => targets[i * 3 + 1]);
    expect(Math.min(...ys)).toBeGreaterThan(0);
  });
});

describe("seeded", () => {
  it("stays in [0, 1)", () => {
    const r = seeded(1);
    for (let i = 0; i < 1000; i++) {
      const v = r();
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
});
