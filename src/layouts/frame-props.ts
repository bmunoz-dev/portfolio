import { getDrops, getProfile } from "@/content/read";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { menuFacts } from "@/lib/menu-facts";
import type { SiteFrameProps } from "./SiteFrame";

export function frameProps(lang: Locale, pathname: string, drops = getDrops(lang)): SiteFrameProps {
  const dict = getDictionary(lang);
  const profile = getProfile(lang);
  const facts = menuFacts({ drops, profile, dropForms: dict.nav.poster.drops, lang });
  return { lang, pathname, dict, profile, facts };
}
