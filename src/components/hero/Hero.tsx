import type { Profile } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { HeroSectionView, ProfileSection } from "@/lib/profile-sections";
import { HeroStage } from "./HeroStage";

type Props = {
  profile: Profile;
  dict: Dictionary;
  lang: Locale;
  /** Local copy of every route, so the first paint (and a dead API) never waits on the network. */
  fallback: Record<ProfileSection, HeroSectionView>;
  /** The code revealed behind each route (content/xray). Accepted here; the x-ray lens that renders it is not wired yet. */
  xray: Record<ProfileSection, string>;
};

/** Server half of the hero: picks what the client stage needs from the profile. */
export function Hero({ profile, dict, lang, fallback }: Props) {
  return (
    <HeroStage
      lang={lang}
      dict={dict}
      fullName={profile.fullName}
      tagline={profile.tagline}
      cvUrl={profile.cvUrl}
      fallback={fallback}
    />
  );
}
