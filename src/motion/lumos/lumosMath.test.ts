import { describe, expect, it } from "vitest";
import { diveRadius, idlePoint, lightRadius, smooth, stepMotes, tiltFor, wandScale, type Mote } from "./lumosMath";

describe("wandScale", () => {
  it("follows the width between 1.2 and 1.85", () => {
    expect(wandScale(500)).toBe(1.2);
    expect(wandScale(1440)).toBe(1.5);
    expect(wandScale(3000)).toBe(1.85);
  });
});

describe("lightRadius", () => {
  it("is 15% of the width at rest, between 130 and 250", () => {
    expect(lightRadius(1440, 900, 0, 0)).toBe(216);
    expect(lightRadius(375, 800, 0, 0)).toBe(130);
  });
  it("covers the whole stage at full boost", () => {
    expect(lightRadius(1440, 900, 1, 0)).toBeGreaterThan(1800);
  });
});

describe("idlePoint", () => {
  it("starts at 40% across and half way down", () => {
    expect(idlePoint(0, 1000, 800)).toEqual({ x: 400, y: 400 });
  });
});

describe("tiltFor", () => {
  it("leans with the horizontal speed, at most 26 degrees either way", () => {
    expect(tiltFor(0)).toBe(50);
    expect(tiltFor(100)).toBe(76);
    expect(tiltFor(-100)).toBe(24);
  });
});

describe("stepMotes", () => {
  const mote = (life: number, decay: number): Mote => ({ x: 10, y: 10, vx: 1, vy: -0.5, life, r: 1, phase: 0, decay });

  it("drops a mote whose life runs out", () => {
    expect(stepMotes([mote(0.005, 0.01)], 0)).toEqual([]);
  });
  it("moves a living mote and spends its life", () => {
    const [m] = stepMotes([mote(1, 0.01)], 0);
    expect(m.life).toBeCloseTo(0.99);
    expect(m.x).toBeCloseTo(11);
    expect(m.y).toBeCloseTo(9.5);
  });
});

describe("smooth", () => {
  it("is a smoothstep clamped to 0–1", () => {
    expect(smooth(0, 1, -1)).toBe(0);
    expect(smooth(0, 1, 2)).toBe(1);
    expect(smooth(0, 1, 0.5)).toBe(0.5);
  });
});

describe("diveRadius", () => {
  it("opens from the wand's light to 1.15× the distance to the farthest corner", () => {
    expect(diveRadius(200, 1000, 0)).toBe(200);
    expect(diveRadius(200, 1000, 1)).toBe(1150);
  });
});
