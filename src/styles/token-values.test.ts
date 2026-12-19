import { describe, expect, it } from "vitest";
import { tokenValue } from "./token-values";

describe("tokenValue", () => {
  it("reads a token's value from tokens.css", () => {
    expect(tokenValue("bg")).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("follows a token that points at another", () => {
    expect(tokenValue("acc-name")).toBe(tokenValue("acc-vivid"));
  });

  it("throws on a token that does not exist", () => {
    expect(() => tokenValue("no-such-token")).toThrow(/--no-such-token/);
  });
});
