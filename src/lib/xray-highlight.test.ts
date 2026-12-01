import { describe, expect, it } from "vitest";
import { highlightXray } from "./xray-highlight";

describe("highlightXray", () => {
  it("marks keywords and values, and keeps every character", () => {
    const text = "@Get('x') return 5";
    const parts = highlightXray(text);
    expect(parts.map((p) => p.text).join("")).toBe(text);
    expect(parts).toContainEqual({ text: "@Get", tone: "keyword" });
    expect(parts).toContainEqual({ text: "return", tone: "keyword" });
    expect(parts).toContainEqual({ text: "'x'", tone: "value" });
    expect(parts).toContainEqual({ text: "5", tone: "value" });
  });

  it("marks JSON strings and SQL keywords, not words that only contain one", () => {
    const parts = highlightXray('SELECT id FROM t WHERE "selected": 12');
    expect(parts.filter((p) => p.tone === "keyword").map((p) => p.text)).toEqual(["SELECT", "FROM", "WHERE"]);
    expect(parts.filter((p) => p.tone === "value").map((p) => p.text)).toEqual(['"selected"', "12"]);
  });

  it("leaves digits inside identifiers alone", () => {
    expect(highlightXray("v2 x_10")).toEqual([{ text: "v2 x_10", tone: "plain" }]);
  });
});
