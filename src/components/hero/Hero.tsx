import { UtcDate } from "@/components/layout/UtcDate";
import { StatusFoot } from "@/components/live/StatusFoot";
import type { Profile } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { HeroSectionView, ProfileSection } from "@/lib/profile-sections";
import { AvailabilityPill } from "./AvailabilityPill";
import s from "./Hero.module.css";
import { HeroStage } from "./HeroStage";

type Props = {
  profile: Profile;
  dict: Dictionary;
  lang: Locale;
  /** Local copy of every route, so the first paint (and a dead API) never waits on the network. */
  fallback: Record<ProfileSection, HeroSectionView>;
  xray: Record<ProfileSection, string>;
};

/** Server half of the hero: the static parts render here and ride into the client stage as children. */
export function Hero({ profile, dict, lang, fallback, xray }: Props) {
  return (
    <HeroStage lang={lang} dict={dict} fullName={profile.fullName} fallback={fallback} xray={xray}>
      <div className={s.bottom} data-hero-surface>
        <p className={s.sub}>{profile.tagline}</p>
        <div className={s.cta} data-hero-cta>
          <AvailabilityPill text={profile.availability} />
          <a className={s.cv} href={profile.cvUrl} data-cursor="cv" download>
            CV.PDF <span aria-hidden="true">↓</span>
          </a>
        </div>
      </div>
      <div className={s.foot} data-hero-foot>
        <span>
          SYS.TIME <UtcDate part="date" built={new Date().toISOString()} />
        </span>
        <StatusFoot labels={dict.statusFoot} />
      </div>
    </HeroStage>
  );
}
