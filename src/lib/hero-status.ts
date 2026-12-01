import type { Dictionary } from "../i18n/get-dictionary";

export type HeroFetchState =
  | { kind: "checking" }
  | { kind: "sending" }
  | { kind: "waking" }
  | { kind: "ok"; code: number; ms: number; cached: boolean }
  | { kind: "fallback"; reason: number | "timeout" | "network" | "invalid" };

export type HeroStatusView = { code: string; detail: string[]; tone: "wait" | "live" | "local" };

/** Maps what really happened to the request into the status line; only real results ever read as live. */
export function toHeroStatus(state: HeroFetchState, d: Dictionary["hero"]["status"]): HeroStatusView {
  switch (state.kind) {
    case "checking":
    case "sending":
    case "waking":
      return { code: d[state.kind], detail: [], tone: "wait" };
    case "ok":
      return {
        code: `${state.code} OK`,
        detail: [state.cached ? d.cached : `${Math.round(state.ms)} ms`, "application/json"],
        tone: "live",
      };
    case "fallback":
      if (typeof state.reason === "number") {
        return {
          code: String(state.reason),
          detail: state.reason === 429 ? [d.tooMany, d.local] : [d.local],
          tone: "local",
        };
      }
      return { code: d.offline, detail: [d.local], tone: "local" };
  }
}
