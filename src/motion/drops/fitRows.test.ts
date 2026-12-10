import { describe, expect, it } from "vitest";
import { fitSize, fitWdth } from "./fitRows";

describe("fitWdth", () => {
  it("finds the widest wdth whose row still fits the box", () => {
    const w = fitWdth((wd) => 4 * wd, 400);
    expect(w).toBeGreaterThanOrEqual(98);
    expect(w).toBeLessThanOrEqual(98.6);
  });

  it("stops at 150 when the row fits at any width", () => {
    expect(fitWdth((wd) => wd, 10_000)).toBe(150);
  });

  it("falls back to 50 when not even the narrowest width fits", () => {
    expect(fitWdth((wd) => 4 * wd, 10)).toBe(50);
  });
});

describe("fitSize", () => {
  it("is bound by the height when the rows are short", () => {
    expect(fitSize({ width: 800, height: 300 }, 400, 2)).toBeCloseTo(300 / 2 / 0.82, 5);
  });

  it("is bound by the width so a long single word never spills out", () => {
    expect(fitSize({ width: 300, height: 300 }, 600, 1)).toBeCloseTo(49.25, 5);
  });
});
