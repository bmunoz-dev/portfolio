"use client";

import { useRef, type KeyboardEvent } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toHeroStatus, type HeroStatusView } from "@/lib/hero-status";
import { PROFILE_SECTIONS, type ProfileSection } from "@/lib/profile-sections";
import s from "./Hero.module.css";

type TabsProps = {
  section: ProfileSection;
  onSelect: (section: ProfileSection) => void;
  /** Id of the element the routes change, for the tabs' `aria-controls`. */
  controls: string;
  dict: Dictionary;
};

/** The four API routes as pills (a tablist: arrows, Home and End move and select). */
export function RouteTabs({ section, onSelect, controls, dict }: TabsProps) {
  const tabs = useRef<Partial<Record<ProfileSection, HTMLButtonElement | null>>>({});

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

  return (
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
  );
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

type StatusProps = {
  status: HeroStatusView;
  /** Whether the request in view was asked for by the user; only then is its settled status announced. */
  announce: boolean;
  dict: Dictionary;
};

/** The honest status line of the request in view, its no-JS stand-in and the polite announcer. */
export function HeroStatus({ status, announce, dict }: StatusProps) {
  // Only a settled answer to a route the user picked is announced; the status line itself stays silent.
  const announcement = announce && status.tone !== "wait" ? statusText(status) : "";
  return (
    <>
      <StatusLine status={status} data-hero-status />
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
