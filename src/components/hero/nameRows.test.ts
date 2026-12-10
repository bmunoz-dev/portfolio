import { describe, expect, it } from "vitest";
import { hoverCurve, letterShare, nameRows, restCurve } from "./nameRows";

describe("nameRows", () => {
  it("puts the first word above and the rest below, upper-cased, with a width per letter", () => {
    const rows = nameRows("Bayrol Muñoz");
    expect(rows.filter((l) => l.row === 0).map((l) => l.ch).join("")).toBe("BAYROL");
    expect(rows.filter((l) => l.row === 1).map((l) => l.ch).join("")).toBe("MUÑOZ");
    expect(rows.every((l) => l.wdth >= 50 && l.wdth <= 150)).toBe(true);
  });

  it("joins every word after the first into the second row", () => {
    expect(nameRows("Ana María Gómez").filter((l) => l.row === 1).map((l) => l.ch).join("")).toBe("MARÍAGÓMEZ");
  });
});

describe("the boundary between the rows", () => {
  it("is the rest curve while nothing hovers", () => {
    for (const x of [0, 0.3, 0.7, 1]) expect(hoverCurve(x, 0.5, 0, 3)).toBeCloseTo(restCurve(x), 10);
  });

  it("rises under the pointer: the top row gets a larger share there than far away", () => {
    const lift = (x: number) => hoverCurve(x, 0.25, 1, 0) - restCurve(x);
    expect(lift(0.25)).toBeGreaterThan(0.08);
    expect(Math.abs(lift(0.9))).toBeLessThan(0.06);
  });

  it("gives a top-row letter the lowest boundary over its span and a bottom-row letter the highest", () => {
    const curve = (x: number) => x; // rising line
    expect(letterShare(0, 0.2, 0.4, curve)).toBeCloseTo(0.2);
    expect(letterShare(1, 0.2, 0.4, curve)).toBeCloseTo(0.4);
  });
});
