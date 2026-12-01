"use client";

import dynamic from "next/dynamic";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { toHeroStatus } from "@/lib/hero-status";
import type { HeroSectionView, ProfileSection } from "@/lib/profile-sections";
import { HeroKinetic } from "@/motion/hero/HeroKinetic";
import s from "./Hero.module.css";
import { HeroBrief, HeroPrompt } from "./HeroBrief";
import { HeroHeadline } from "./HeroHeadline";
import { HeroStatus, RouteTabs } from "./RouteTabs";
import { useProfileRoute } from "./useProfileRoute";

// Client-only and in its own chunk: the server-rendered headline never waits on the point cloud.
const SignalField = dynamic(() => import("@/motion/signal/SignalField").then((m) => m.SignalField), { ssr: false });

/** The part of the hero the route tabs change (their `aria-controls`). */
const ROUTE_VIEW_ID = "hero-route-view";

type Props = {
  lang: Locale;
  dict: Dictionary;
  fullName: string;
  tagline: string;
  cvUrl: string;
  fallback: Record<ProfileSection, HeroSectionView>;
};

/**
 * The hero: a frame with the point cloud of the active route behind it; top left the route's prompt and the status
 * of the real request, top right the route tabs, bottom left the headline, bottom right the facts, text and buttons.
 */
export function HeroStage({ lang, dict, fullName, tagline, cvUrl, fallback }: Props) {
  const { section, view, fetchState, select, byUser } = useProfileRoute(lang, fallback);

  return (
    <HeroKinetic className={s.hero} aria-labelledby="hero-title" data-hero>
      <div className={s.frame}>
        <SignalField section={section} className={s.signal} />
        <div className={s.top} data-hero-fade>
          <HeroPrompt section={section} copy={dict.hero.copy} animate={byUser} />
          <HeroStatus status={toHeroStatus(fetchState, dict.hero.status)} announce={byUser} dict={dict} />
        </div>
        <div className={s.tabs} data-hero-fade>
          <RouteTabs section={section} onSelect={select} controls={ROUTE_VIEW_ID} dict={dict} />
        </div>
        <div id={ROUTE_VIEW_ID} className={s.view}>
          <div className={s.title} data-hero-title>
            <HeroHeadline lines={view.headline} accessibleName={`${fullName} — ${dict.hero.role}`} announce={byUser} />
          </div>
          <HeroBrief section={section} view={view} dict={dict} tagline={tagline} cvUrl={cvUrl} animate={byUser} />
        </div>
      </div>
    </HeroKinetic>
  );
}
