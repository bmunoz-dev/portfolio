import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "../../i18n/config";
import { ApiError, getProfileSection, profilePath } from "../../lib/api";
import { apiUrl } from "../../lib/env";
import type { HeroFetchState } from "../../lib/hero-status";
import type { HeroSectionView, ProfileSection } from "../../lib/profile-sections";

/** How long a request may stay silent before the status line admits the API is waking up. */
const WAKING_AFTER_MS = 2500;

/**
 * Served from the HTTP cache: the API is cross-origin, so without Timing-Allow-Origin both sizes read 0, which
 * proves nothing; only an empty transfer with a non-empty body counts.
 */
function wasCached(url: string, startedAt: number): boolean {
  if (typeof performance === "undefined" || typeof performance.getEntriesByName !== "function") return false;
  const entry = (performance.getEntriesByName(url) as PerformanceResourceTiming[])
    .filter((e) => e.startTime >= startedAt)
    .at(-1);
  return !!entry && entry.transferSize === 0 && entry.decodedBodySize > 0;
}

export function useProfileRoute(lang: Locale, fallback: Record<ProfileSection, HeroSectionView>) {
  const [section, setSection] = useState<ProfileSection>("whoami");
  const [view, setView] = useState<HeroSectionView>(fallback.whoami);
  const [fetchState, setFetchState] = useState<HeroFetchState>({ kind: "checking" });

  const latest = useRef({ lang, fallback, section });
  const requestId = useRef(0);
  const wakingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Declared before the request effect so it always sees the props of the render that triggered it.
  useEffect(() => {
    latest.current.lang = lang;
    latest.current.fallback = fallback;
  }, [lang, fallback]);

  const invalidate = useCallback(() => {
    requestId.current += 1;
    clearTimeout(wakingTimer.current);
  }, []);

  const load = useCallback(
    (target: ProfileSection) => {
      invalidate();
      const id = requestId.current;
      const { lang: requestLang, fallback: local } = latest.current;
      const isCurrent = () => requestId.current === id;

      latest.current.section = target;
      setSection(target);
      setView(local[target]);
      setFetchState({ kind: "sending" });
      wakingTimer.current = setTimeout(() => {
        if (!isCurrent()) return;
        setFetchState({ kind: "waking" });
      }, WAKING_AFTER_MS);

      const startedAt = performance.now();
      getProfileSection(target, requestLang).then(
        (res) => {
          if (!isCurrent()) return;
          const ms = performance.now() - startedAt;
          clearTimeout(wakingTimer.current);
          setView({ headline: res.headline, data: res.data });
          setFetchState({ kind: "ok", code: 200, ms, cached: wasCached(apiUrl() + profilePath(target, requestLang), startedAt) });
        },
        (error: unknown) => {
          if (!isCurrent()) return;
          clearTimeout(wakingTimer.current);
          setView(local[target]);
          setFetchState({ kind: "fallback", reason: error instanceof ApiError ? error.status : "network" });
        },
      );
    },
    [invalidate],
  );

  // Mount and every lang change: ask for the active section again; leaving drops whatever is still in flight.
  useEffect(() => {
    load(latest.current.section);
    return invalidate;
  }, [lang, load, invalidate]);

  return { section, view, fetchState, select: load };
}
