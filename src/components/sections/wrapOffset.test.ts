import { describe, expect, it } from "vitest";
import { wrapOffset } from "./wrapOffset";

describe("wrapOffset", () => {
  it("keeps an offset inside one list width, left of the start", () => {
    expect(wrapOffset(-200, 1000)).toBe(-200);
    expect(wrapOffset(0, 1000)).toBe(0);
  });

  it("wraps a drag to the right back into the loop", () => {
    expect(wrapOffset(300, 1000)).toBe(-700);
  });

  it("wraps a drag past a whole list to the left", () => {
    expect(wrapOffset(-1250, 1000)).toBe(-250);
    expect(wrapOffset(-1000, 1000)).toBe(0);
  });

  it("leaves the offset at 0 when there is no width to wrap by", () => {
    expect(wrapOffset(120, 0)).toBe(0);
  });
});
