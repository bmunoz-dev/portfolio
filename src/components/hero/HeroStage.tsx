"use client";

import dynamic from "next/dynamic";
import { useRef, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toHeroStatus } from "@/lib/hero-status";
import type { HeroSectionView, ProfileSection } from "@/lib/profile-sections";
import { HeroKinetic } from "@/motion/hero/HeroKinetic";
import s from "./Hero.module.css";
import { HeroHeadline } from "./HeroHeadline";
import { RequestBar } from "./RequestBar";
import { ScanLine } from "./ScanLine";
import { useProfileRoute } from "./useProfileRoute";
import { XrayLayer } from "./XrayLayer";

// Client-only and in its own chunk: the server-rendered headline never waits on the wand.
const LumosWand = dynamic(() => import("@/motion/lumos/LumosWand").then((m) => m.LumosWand), { ssr: false });

type Props = {
  lang: Locale;
  dict: Dictionary;
  fullName: string;
  fallback: Record<ProfileSection, HeroSectionView>;
  /** The code behind each route, revealed under the wand's light. */
  xray: Record<ProfileSection, string>;
  children: ReactNode;
};

/**
 * The hero's client surface: the active route, its headline and the status of the real request; under the wand's
 * light, the code and the response body behind that route.
 */
export function HeroStage({ lang, dict, fullName, fallback, xray, children }: Props) {
  const { section, view, fetchState, select } = useProfileRoute(lang, fallback);
  const stageRef = useRef<HTMLElement>(null);
  const xrayRef = useRef<HTMLDivElement>(null);

  return (
    <HeroKinetic
      ref={stageRef}
      className={s.hero}
      aria-labelledby="hero-title"
      data-hero
      data-wand
      rebuildKey={view.headline.join("|")}
    >
      <RequestBar
        section={section}
        onSelect={select}
        status={toHeroStatus(fetchState, dict.hero.status)}
        lang={lang}
        dict={dict}
      />
      <div className={s.title}>
        <HeroHeadline lines={view.headline} accessibleName={`${fullName} — ${dict.hero.role}`} />
        <ScanLine />
      </div>
      {children}
      <XrayLayer ref={xrayRef} lines={view.headline} code={xray[section]} data={view.data} />
      <LumosWand stageRef={stageRef} xrayRef={xrayRef} dict={dict} />
    </HeroKinetic>
  );
}
