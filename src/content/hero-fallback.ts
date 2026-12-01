import "server-only";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { HeroSectionView, ProfileSection } from "@/lib/profile-sections";
import { getDrops, getHeroContent, getProfile, getStack } from "./read";

/** Local copy of the API's hero sections, used when the API cannot be reached. */
export function buildHeroFallback(
  lang: Locale,
  dict: Dictionary,
): Record<ProfileSection, HeroSectionView> {
  const hero = getHeroContent(lang);
  const profile = getProfile(lang);

  const published = getDrops(lang).filter((d) => d.status === "published");
  const leader = published.reduce((a, b) => (b.order > a.order ? b : a), published[0]);
  const others = published.length - 1;
  const dropsHeadline: [string, string] = [
    leader?.title ?? "Drops",
    others > 0 ? dict.hero.dropsMore.replace("{n}", String(others)) : "Drop.",
  ];

  return {
    whoami: {
      headline: hero.whoami,
      data: { name: profile.fullName, role: dict.hero.role, availability: profile.availability },
    },
    stack: {
      headline: hero.stack,
      data: Object.fromEntries(getStack(lang).map((g) => [g.category, g.items.map((i) => i.name)])),
    },
    availability: {
      headline: hero.availability,
      data: { availability: profile.availability, contact: "/contact" },
    },
    drops: {
      headline: dropsHeadline,
      data: {
        items: published.map((d) => ({
          title: d.title,
          key: d.summary,
          ...(d.metric && { metric: `${d.metric.value} ${d.metric.label}` }),
        })),
      },
    },
  };
}
