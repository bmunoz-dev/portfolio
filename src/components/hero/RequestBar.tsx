"use client";

import { useLayoutEffect, useRef, type KeyboardEvent } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { apiUrl } from "@/lib/env";
import type { HeroStatusView } from "@/lib/hero-status";
import { PROFILE_SECTIONS, type ProfileSection } from "@/lib/profile-sections";
import { useMotion } from "@/motion/MotionProvider";
import s from "./Hero.module.css";

type Props = {
  section: ProfileSection;
  onSelect: (section: ProfileSection) => void;
  status: HeroStatusView;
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

/** The request bar: GET, the real URL being typed, the four routes as tabs, and the honest status line. */
export function RequestBar({ section, onSelect, status, lang, dict }: Props) {
  const route = `${section}?lang=${lang}`;
  const routeRef = useTypedRoute(route);
  const tabs = useRef<Partial<Record<ProfileSection, HTMLButtonElement | null>>>({});
  const [scheme, host] = splitScheme(apiUrl());

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = PROFILE_SECTIONS.indexOf(section);
    const next = PROFILE_SECTIONS[(i + step + PROFILE_SECTIONS.length) % PROFILE_SECTIONS.length];
    tabs.current[next]?.focus();
    onSelect(next);
  };

  return (
    <>
      {/* data-wand-skip: the site cursor comes back over the whole bar, not only over its tabs. */}
      <div className={s.req} data-wand-skip>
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
      <p className={s.status} data-hero-status data-tone={status.tone} aria-live="polite">
        <span className={s.code}>{status.code}</span>
        {status.detail.map((d, i) => (
          <span key={i}>{` · ${d}`}</span>
        ))}
      </p>
    </>
  );
}
