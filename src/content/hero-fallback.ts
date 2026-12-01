import "server-only";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { HeroSectionView, ProfileSection } from "@/lib/profile-sections";
import { getDrops, getHeroContent } from "./read";

/**
 * Local copy of the API's hero sections, used when the API cannot be reached. Headlines and data come from
 * `content/<lang>/hero.json` (a mirror of the API's content, same shape); only the drops headline is computed here,
 * from the published drops.
 */
export function buildHeroFallback(
  lang: Locale,
  dict: Dictionary,
): Record<ProfileSection, HeroSectionView> {
  const hero = getHeroContent(lang);

  const published = getDrops(lang).filter((d) => d.status === "published");
  const leader = published.reduce((a, b) => (b.order > a.order ? b : a), published[0]);
  const others = published.length - 1;
  const dropsHeadline: [string, string] = [
    leader?.title ?? "Drops",
    others > 0 ? dict.hero.dropsMore.replace("{n}", String(others)) : "Drop.",
  ];

  return {
    whoami: hero.whoami,
    stack: hero.stack,
    availability: hero.availability,
    drops: { headline: dropsHeadline, data: hero.drops.data },
  };
}
