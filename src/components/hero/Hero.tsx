import { StatusFoot } from "@/components/live/StatusFoot";
import type { Profile } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { HeroKinetic } from "@/motion/hero/HeroKinetic";
import { AvailabilityPill } from "./AvailabilityPill";
import s from "./Hero.module.css";
import { ScanLine } from "./ScanLine";
import { SpecLabel } from "./SpecLabel";

type Props = { profile: Profile; dict: Dictionary };

const pad = (n: number) => String(n).padStart(2, "0");
const sysDate = (d: Date) => `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`;

export function Hero({ profile, dict }: Props) {
  return (
    <HeroKinetic className={s.hero} aria-labelledby="hero-title" data-hero>
      <div className={s.title}>
        <h1 id="hero-title" className={s.headline}>
          <span className="visually-hidden">Backend</span>
          <span aria-hidden="true">
            <span data-kinetic="BACK">Back</span>
            <br />
            <span data-kinetic="END" className={s.outline}>
              End
            </span>
            <span data-kinetic-dot className={s.dot}>
              .
            </span>
          </span>
        </h1>
        <ScanLine />
      </div>
      <SpecLabel spec={profile.spec} displayName={profile.displayName} />
      <div className={s.cta} data-hero-cta>
        <AvailabilityPill text={profile.availability} />
        <a className={s.cv} href={profile.cvUrl} data-cursor="cv" download>
          CV.PDF <span aria-hidden="true">↓</span>
        </a>
      </div>
      <p className={s.sub}>{profile.tagline}</p>
      <div className={s.foot} data-hero-foot>
        <span>SYS.TIME {sysDate(new Date())}</span>
        <StatusFoot labels={dict.statusFoot} />
      </div>
    </HeroKinetic>
  );
}
