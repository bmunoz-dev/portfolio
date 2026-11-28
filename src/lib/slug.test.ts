import { describe, expect, it } from "vitest";
import { headingId, slugify } from "./slug";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Decisions & trade-offs")).toBe("decisions-trade-offs");
  });
  it("strips accents", () => {
    expect(slugify("Arquitectura y Decisión")).toBe("arquitectura-y-decision");
  });
  it("trims stray separators", () => {
    expect(slugify("  --Hello, world!--  ")).toBe("hello-world");
  });
});

describe("headingId", () => {
  it("flattens React-like children to text before slugging", () => {
    expect(headingId(["Results ", "and ", ["metrics"]])).toBe("results-and-metrics");
  });
  it("returns undefined when there is no text", () => {
    expect(headingId(undefined)).toBeUndefined();
  });
});
