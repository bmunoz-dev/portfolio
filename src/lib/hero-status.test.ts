import { describe, expect, it } from "vitest";
import { getDictionary } from "../i18n/get-dictionary";
import { toHeroStatus } from "./hero-status";

const d = getDictionary("es").hero.status;

describe("toHeroStatus", () => {
  it("waiting states carry no detail", () => {
    expect(toHeroStatus({ kind: "checking" }, d)).toEqual({ code: d.checking, detail: [], tone: "wait" });
    expect(toHeroStatus({ kind: "sending" }, d)).toEqual({ code: d.sending, detail: [], tone: "wait" });
    expect(toHeroStatus({ kind: "waking" }, d)).toEqual({ code: d.waking, detail: [], tone: "wait" });
  });

  it("ok shows rounded latency, or cache when cached", () => {
    expect(toHeroStatus({ kind: "ok", code: 200, ms: 41.6, cached: false }, d)).toEqual({
      code: "200 OK",
      detail: ["42 ms", "application/json"],
      tone: "live",
    });
    expect(toHeroStatus({ kind: "ok", code: 200, ms: 3, cached: true }, d)).toEqual({
      code: "200 OK",
      detail: [d.cached, "application/json"],
      tone: "live",
    });
  });

  it("fallback on HTTP errors shows the code and local data", () => {
    expect(toHeroStatus({ kind: "fallback", reason: 429 }, d)).toEqual({
      code: "429",
      detail: [d.tooMany, d.local],
      tone: "local",
    });
    expect(toHeroStatus({ kind: "fallback", reason: 503 }, d)).toEqual({ code: "503", detail: [d.local], tone: "local" });
  });

  it("fallback without a response reads as offline", () => {
    for (const reason of ["timeout", "network", "invalid"] as const)
      expect(toHeroStatus({ kind: "fallback", reason }, d)).toEqual({ code: d.offline, detail: [d.local], tone: "local" });
  });
});
