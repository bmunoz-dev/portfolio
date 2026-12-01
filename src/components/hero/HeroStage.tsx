"use client";

import type { ReactNode } from "react";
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

type Props = {
  lang: Locale;
  dict: Dictionary;
  fullName: string;
  fallback: Record<ProfileSection, HeroSectionView>;
  /** The code behind each route. Not read yet: the revealed layer that shows it arrives with the wand. */
  xray: Record<ProfileSection, string>;
  children: ReactNode;
};

/** The hero's client surface: the active route, its headline and the status of the real request. */
export function HeroStage({ lang, dict, fullName, fallback, children }: Props) {
  const { section, view, fetchState, select } = useProfileRoute(lang, fallback);

  return (
    <HeroKinetic className={s.hero} aria-labelledby="hero-title" data-hero data-wand rebuildKey={view.headline.join("|")}>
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
    </HeroKinetic>
  );
}
