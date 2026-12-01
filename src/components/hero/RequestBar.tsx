"use client";

import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { apiUrl } from "@/lib/env";
import { toHeroStatus, type HeroStatusView } from "@/lib/hero-status";
import { PROFILE_SECTIONS, type ProfileSection } from "@/lib/profile-sections";
import { useMotion } from "@/motion/MotionProvider";
import s from "./Hero.module.css";

type Props = {
  section: ProfileSection;
  onSelect: (section: ProfileSection) => void;
  status: HeroStatusView;
  /** Whether the request in view was asked for by the user; only then is its settled status announced. */
  announce: boolean;
  /** Id of the element the routes change (the headline), for the tabs' `aria-controls`. */
  controls: string;
  lang: Locale;
  dict: Dictionary;
};

const TYPE_MS = 45;

/** `https://api.example.dev` → ["https://", "api.example.dev"], so the scheme can be dimmed. */
function splitScheme(url: string): [string, string] {
  const m = url.match(/^[a-z]+:\/\//i);
  return m ? [m[0], url.slice(m[0].length)] : ["", url];
}

/** Types the route into the visible URL, one letter at a time, whenever it changes (never on the first render). */
function useTypedRoute(route: string) {
  const ref = useRef<HTMLElement>(null);
  const typed = useRef(route);
  const { reduced } = useMotion();

  useLayoutEffect(() => {
    const el = ref.current;
    if (typed.current === route || !el) return;
    typed.current = route;
    if (reduced) {
      el.textContent = route;
      return;
    }
    let n = 0;
    el.textContent = "";
    const timer = setInterval(() => {
      n += 1;
      el.textContent = route.slice(0, n);
      if (n >= route.length) clearInterval(timer);
    }, TYPE_MS);
    // Only stop typing: the next run (or React, on a new route) writes the text, never a stale one from here.
    return () => clearInterval(timer);
  }, [route, reduced]);

  return ref;
}

/** `503 · local data`, as the status line reads. */
const statusText = (status: HeroStatusView) => [status.code, ...status.detail].join(" · ");

function StatusLine({ status, ...rest }: { status: HeroStatusView } & Record<`data-${string}`, boolean>) {
  return (
    <p className={s.status} data-tone={status.tone} {...rest}>
      <span className={s.code}>{status.code}</span>
      {status.detail.map((d, i) => (
        <span key={i}>{` · ${d}`}</span>
      ))}
    </p>
  );
}

/** The request bar: GET, the real URL being typed, the four routes as tabs, and the honest status line. */
export function RequestBar({ section, onSelect, status, announce, controls, lang, dict }: Props) {
  const route = `${section}?lang=${lang}`;
  const routeRef = useTypedRoute(route);
  const tabs = useRef<Partial<Record<ProfileSection, HTMLButtonElement | null>>>({});
  const [scheme, host] = splitScheme(apiUrl());

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const i = PROFILE_SECTIONS.indexOf(section);
    const last = PROFILE_SECTIONS.length - 1;
    const to: Record<string, number> = {
      ArrowRight: i === last ? 0 : i + 1,
      ArrowLeft: i === 0 ? last : i - 1,
      Home: 0,
      End: last,
    };
    if (!(e.key in to)) return;
    e.preventDefault();
    const next = PROFILE_SECTIONS[to[e.key]];
    tabs.current[next]?.focus();
    if (next !== section) onSelect(next);
  };
  // Only a settled answer to a route the user picked is announced; the status line itself stays silent.
  const announcement = announce && status.tone !== "wait" ? statusText(status) : "";

  return (
    <>
      {/* data-wand-skip: the site cursor comes back over the whole bar, not only over its tabs. */}
      <div className={s.req} data-wand-skip data-hero-surface>
        <span className={s.verb}>GET</span>
        <span className={s.url} aria-hidden="true">
          <span className={s.scheme}>{scheme}</span>
          {host}/profile/
          <b ref={routeRef} className={s.route}>
            {route}
          </b>
          <i className={s.caret} />
        </span>
        <div className={s.routes} role="tablist" aria-label={dict.hero.routes}>
          {PROFILE_SECTIONS.map((r) => {
            const active = r === section;
            return (
              <button
                key={r}
                ref={(el) => {
                  tabs.current[r] = el;
                }}
                type="button"
                role="tab"
                aria-selected={active}
                aria-controls={controls}
                tabIndex={active ? 0 : -1}
                data-cursor="send"
                onClick={() => onSelect(r)}
                onKeyDown={onKeyDown}
              >
                /{r}
              </button>
            );
          })}
        </div>
      </div>
      <StatusLine status={status} data-hero-status data-hero-surface />
      {/* Without JavaScript no request is ever sent: say the page shows local data instead of "checking" forever. */}
      <noscript>
        <style>{"[data-hero-status]{display:none}"}</style>
        <StatusLine status={toHeroStatus({ kind: "fallback", reason: "network" }, dict.hero.status)} data-hero-status-nojs />
      </noscript>
      <p className="visually-hidden" aria-live="polite" data-hero-announce>
        {announcement}
      </p>
    </>
  );
}
