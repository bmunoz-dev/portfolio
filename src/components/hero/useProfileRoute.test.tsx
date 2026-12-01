import { act, renderHook } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Locale } from "../../i18n/config";
import { apiUrl } from "../../lib/env";
import { PROFILE_SECTIONS, type HeroSectionView, type ProfileSection } from "../../lib/profile-sections";
import { useProfileRoute } from "./useProfileRoute";

const fallback = Object.fromEntries(
  PROFILE_SECTIONS.map((s) => [s, { headline: [`local ${s} 1`, `local ${s} 2`], data: { src: "local" } }]),
) as unknown as Record<ProfileSection, HeroSectionView>;

const apiBody = (section: string, lang = "en") => ({
  section,
  lang,
  headline: [`api ${section} 1`, `api ${section} 2`],
  data: { src: "api" },
  updatedAt: "2026-12-01T00:00:00.000Z",
});
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });
const sectionOf = (url: unknown) => String(url).match(/\/profile\/(\w+)/)![1];

const callUrl = (f: { mock: { calls: unknown[] } }, i: number) => String((f.mock.calls[i] as unknown[])[0]);

type Deferred = { resolve: (r: Response) => void };
function deferredFetch() {
  const pending: Deferred[] = [];
  const f = vi.fn(() => new Promise<Response>((resolve) => pending.push({ resolve })));
  return { f, pending };
}

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const fallbackEs = Object.fromEntries(
  PROFILE_SECTIONS.map((s) => [s, { headline: [`local es ${s} 1`, `local es ${s} 2`], data: { src: "local-es" } }]),
) as unknown as Record<ProfileSection, HeroSectionView>;
const fallbackFor = (lang: Locale) => (lang === "es" ? fallbackEs : fallback);

const render = (lang: Locale = "en") =>
  renderHook(({ lang }) => useProfileRoute(lang, fallbackFor(lang)), { initialProps: { lang } });

describe("useProfileRoute", () => {
  it("starts on whoami with the local view and checking", () => {
    function Probe() {
      const r = useProfileRoute("en", fallback);
      return <span>{`${r.section}|${r.view.headline[0]}|${r.fetchState.kind}`}</span>;
    }
    expect(renderToString(<Probe />)).toContain("whoami|local whoami 1|checking");
  });

  it("shows the API headline and an ok state with the measured latency", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(apiBody("whoami"))));
    vi.spyOn(performance, "now").mockReturnValueOnce(100).mockReturnValueOnce(140);
    const { result } = render();
    expect(result.current.fetchState).toEqual({ kind: "sending" });
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.view.headline).toEqual(["api whoami 1", "api whoami 2"]);
    expect(result.current.fetchState).toEqual({ kind: "ok", code: 200, ms: 40, cached: false });
  });

  it("reports the real 2xx code the API sent", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(apiBody("whoami"), 203)));
    const { result } = render();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.fetchState).toMatchObject({ kind: "ok", code: 203 });
  });

  it("treats a body for another section as invalid and keeps the local view", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(apiBody("stack"))));
    const { result } = render();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.fetchState).toEqual({ kind: "fallback", reason: "invalid" });
    expect(result.current.view).toEqual(fallback.whoami);
  });

  it("treats a body in another language as invalid and keeps the local view", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json(apiBody("whoami", "es"))));
    const { result } = render("en");
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.fetchState).toEqual({ kind: "fallback", reason: "invalid" });
    expect(result.current.view).toEqual(fallback.whoami);
  });

  it("marks only user selections as user requests, not the one on mount or on a language change", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: unknown) => json(apiBody(sectionOf(url)))));
    const { result, rerender } = render("en");
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.fetchState.kind).toBe("ok");
    expect(result.current.byUser).toBe(false);
    act(() => result.current.select("stack"));
    expect(result.current.byUser).toBe(true);
    rerender({ lang: "es" });
    expect(result.current.byUser).toBe(false);
  });

  it("goes waking with the local view at 2500 ms, then ok when the answer arrives at 5000 ms", async () => {
    const { f, pending } = deferredFetch();
    vi.stubGlobal("fetch", f);
    const { result } = render();
    await act(() => vi.advanceTimersByTimeAsync(2499));
    expect(result.current.fetchState.kind).toBe("sending");
    expect(result.current.view).toEqual(fallback.whoami);
    await act(() => vi.advanceTimersByTimeAsync(1));
    expect(result.current.fetchState.kind).toBe("waking");
    expect(result.current.view).toEqual(fallback.whoami);
    await act(() => vi.advanceTimersByTimeAsync(2500));
    await act(async () => pending[0].resolve(json(apiBody("whoami"))));
    expect(result.current.fetchState.kind).toBe("ok");
    expect(result.current.view.data).toEqual({ src: "api" });
  });

  it("falls back with reason 503 on a 503", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({}, 503)));
    const { result } = render();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.fetchState).toEqual({ kind: "fallback", reason: 503 });
    expect(result.current.view).toEqual(fallback.whoami);
  });

  it("falls back with reason 'invalid' on a malformed 200", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ nope: true })));
    const { result } = render();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(result.current.fetchState).toEqual({ kind: "fallback", reason: "invalid" });
    expect(result.current.view).toEqual(fallback.whoami);
  });

  it("only the last of four quick selections paints", async () => {
    const { f, pending } = deferredFetch();
    vi.stubGlobal("fetch", f);
    const { result } = render();
    const picks: ProfileSection[] = ["stack", "availability", "drops", "stack"];
    // pending[0] is the mount request; the four selections are pending[1..4].
    act(() => picks.forEach((s) => result.current.select(s)));
    expect(result.current.section).toBe("stack");
    for (const i of [4, 3, 2, 1, 0]) {
      const section = sectionOf(callUrl(f, i));
      await act(async () => pending[i].resolve(json(apiBody(section))));
    }
    expect(result.current.section).toBe("stack");
    expect(result.current.view.headline[0]).toBe("api stack 1");
    expect(result.current.fetchState.kind).toBe("ok");
  });

  it("shows the local view of the target section immediately on select, while sending", async () => {
    const { f, pending } = deferredFetch();
    vi.stubGlobal("fetch", f);
    const { result } = render();
    act(() => result.current.select("stack"));
    expect(result.current.section).toBe("stack");
    expect(result.current.view).toEqual(fallback.stack);
    expect(result.current.fetchState.kind).toBe("sending");
    await act(async () => pending[1].resolve(json(apiBody("stack"))));
    expect(result.current.view.headline[0]).toBe("api stack 1");
  });

  it("switches to the new language's local view at once and ignores the old answer", async () => {
    const { f, pending } = deferredFetch();
    vi.stubGlobal("fetch", f);
    const { result, rerender } = render("en");
    expect(result.current.view).toEqual(fallback.whoami);
    rerender({ lang: "es" });
    expect(f).toHaveBeenCalledTimes(2);
    expect(callUrl(f, 1)).toContain("lang=es");
    expect(result.current.view).toEqual(fallbackEs.whoami);
    expect(result.current.fetchState.kind).toBe("sending");
    await act(async () => pending[0].resolve(json(apiBody("whoami", "en"))));
    expect(result.current.view).toEqual(fallbackEs.whoami);
    expect(result.current.fetchState.kind).toBe("sending");
    await act(async () => pending[1].resolve(json(apiBody("whoami", "es"))));
    expect(result.current.fetchState.kind).toBe("ok");
  });

  describe("cache detection", () => {
    const url = () => `${apiUrl()}/profile/whoami?lang=en`;
    const run = async (entries: Partial<PerformanceResourceTiming>[]) => {
      vi.stubGlobal("fetch", vi.fn(async () => json(apiBody("whoami"))));
      vi.spyOn(performance, "getEntriesByName").mockImplementation((n) =>
        n === url() ? (entries as PerformanceEntry[]) : [],
      );
      const { result } = render();
      await act(() => vi.advanceTimersByTimeAsync(0));
      return result.current.fetchState;
    };

    it("is cached when the last entry has transferSize 0 and a body", async () => {
      const state = await run([
        { transferSize: 300, decodedBodySize: 90, startTime: 5 },
        { transferSize: 0, decodedBodySize: 90, startTime: 10 },
      ]);
      expect(state).toMatchObject({ kind: "ok", cached: true });
    });

    it("is not cached when both sizes are 0 (cross-origin without timing access)", async () => {
      expect(await run([{ transferSize: 0, decodedBodySize: 0, startTime: 10 }])).toMatchObject({ kind: "ok", cached: false });
    });

    it("ignores entries from before this request", async () => {
      expect(await run([{ transferSize: 0, decodedBodySize: 90, startTime: -50 }])).toMatchObject({
        kind: "ok",
        cached: false,
      });
    });

    it("is not cached when there is no entry", async () => {
      expect(await run([])).toMatchObject({ kind: "ok", cached: false });
    });
  });
});
