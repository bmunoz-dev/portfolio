import { describe, expect, it } from "vitest";
import { PROFILE_SECTIONS } from "@/lib/profile-sections";
import { angleAt, arcPoint, buildShape, LINK_ARCS, packetT, projectedExtent, seeded, turnOf } from "./signalShapes";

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

  it("draws the handshake: two nodes, arcs between them, and lit packets on the arcs", () => {
    const { targets, hot, packets } = buildShape("availability", 1000);
    expect(packets).not.toBeNull();
    const p = packets!;
    // Only the packets glow, and they are the last points.
    expect([...hot.slice(0, p.first)].every((h) => h === 0)).toBe(true);
    expect([...hot.slice(p.first)].every((h) => h === 1)).toBe(true);
    // The first points are on the two nodes, one on each side.
    const xs = Array.from({ length: 200 }, (_, i) => targets[i * 3]);
    expect(xs.some((x) => x < -0.7) && xs.some((x) => x > 0.7)).toBe(true);
    // Every packet sits on its arc.
    for (let k = 0; k < p.arc.length; k++) {
      const [x, y, z] = arcPoint(p.arc[k], p.offset[k]);
      const i = p.first + k;
      expect([targets[i * 3], targets[i * 3 + 1], targets[i * 3 + 2]]).toEqual([
        expect.closeTo(x, 5),
        expect.closeTo(y, 5),
        expect.closeTo(z, 5),
      ]);
      expect(p.arc[k]).toBeLessThan(LINK_ARCS);
    }
    expect(buildShape("whoami", 100).packets).toBeNull();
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

describe("projectedExtent", () => {
  it("bounds a unit sphere a little past 1 (perspective) and is symmetric", () => {
    const e = projectedExtent(buildShape("whoami", 800).targets, 0.32, turnOf("whoami"));
    expect(e.x).toBeGreaterThan(1);
    expect(e.x).toBeLessThan(1.25);
    expect(e.y).toBeGreaterThan(1);
    expect(e.y).toBeLessThan(1.25);
  });

  it("keeps the swaying wave wider than tall", () => {
    const e = projectedExtent(buildShape("drops", 800).targets, 0.32, turnOf("drops"));
    expect(e.x).toBeGreaterThan(e.y * 1.5);
  });
});

describe("turnOf / angleAt", () => {
  it("spins the round shapes; the wave and the handshake sway inside their range", () => {
    for (const s of ["whoami", "stack"] as const) expect(turnOf(s).sway).toBe(false);
    expect(turnOf("availability").sway).toBe(true);
    const wave = turnOf("drops");
    for (let p = 0; p < 20; p += 0.37) {
      const a = angleAt(wave, p);
      expect(a).toBeGreaterThanOrEqual(wave.from - 1e-9);
      expect(a).toBeLessThanOrEqual(wave.to + 1e-9);
    }
  });
});

describe("arcPoint / packetT", () => {
  it("joins the two nodes: every arc starts at the client and ends at the server", () => {
    for (let a = 0; a < LINK_ARCS; a++) {
      expect(arcPoint(a, 0)).toEqual([expect.closeTo(-1.05, 5), expect.closeTo(0, 5), expect.closeTo(0, 5)]);
      expect(arcPoint(a, 1)).toEqual([expect.closeTo(1.05, 5), expect.closeTo(0, 5), expect.closeTo(0, 5)]);
    }
  });

  it("loops packets in both directions and stays in [0, 1)", () => {
    expect(packetT(0.9, 1, 0.5)).toBeCloseTo(0.075, 5);
    expect(packetT(0.1, -1, 0.5)).toBeCloseTo(0.925, 5);
    for (let t = 0; t < 30; t += 0.7) {
      for (const d of [1, -1] as const) {
        const v = packetT(0.3, d, t);
        expect(v).toBeGreaterThanOrEqual(0);
        expect(v).toBeLessThan(1);
      }
    }
  });
});
