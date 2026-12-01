import type { Dictionary } from "@/i18n/get-dictionary";
import { toHeroFacts } from "@/lib/hero-facts";
import { PROFILE_SECTIONS, type HeroSectionView, type ProfileSection } from "@/lib/profile-sections";
import s from "./Hero.module.css";

/** Where each route's main button leads: a section of the home page. */
const CTA_HREF: Record<ProfileSection, string> = {
  whoami: "#work",
  stack: "#material",
  availability: "#contact",
  drops: "#work",
};

type Copy = Dictionary["hero"]["copy"];

/** The short line over the status, one per route: a white lead-in and a grey rest. */
export function HeroPrompt({ section, copy, animate }: { section: ProfileSection; copy: Copy; animate: boolean }) {
  const c = copy[section];
  return (
    <p key={section} className={s.prompt} data-swap={animate || undefined} data-hero-prompt>
      <b>{c.qStrong}</b> {c.q}
    </p>
  );
}

type Props = {
  section: ProfileSection;
  view: HeroSectionView;
  dict: Dictionary;
  /** The profile's tagline: whoami's text. */
  tagline: string;
  cvUrl: string;
  /** Fade the new route in: only when the user changed it, never on the first paint. */
  animate: boolean;
};

/**
 * The bottom-right block: three facts read from the route's response, the route's text, its main button with the
 * CV beside it, and where this route sits among the four.
 */
export function HeroBrief({ section, view, dict, tagline, cvUrl, animate }: Props) {
  const copy = dict.hero.copy[section];
  const facts = toHeroFacts(section, view.data, dict.hero.facts);
  const n = PROFILE_SECTIONS.indexOf(section) + 1;
  const index = dict.hero.index
    .replace("{n}", String(n).padStart(2, "0"))
    .replace("{total}", String(PROFILE_SECTIONS.length).padStart(2, "0"))
    .replace("{route}", section);

  return (
    <div className={s.brief} data-hero-brief data-hero-fade>
      <div key={section} className={s.briefBody} data-swap={animate || undefined}>
        {facts.length > 0 && (
          <dl className={s.facts} data-hero-facts>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p className={s.lead}>
          {"lead" in copy ? (
            <>
              {copy.lead} <em>{copy.leadEm}</em>
            </>
          ) : (
            tagline
          )}
        </p>
        <div className={s.actions}>
          <a className={`${s.btn} ${s.primary}`} href={CTA_HREF[section]} data-cursor="open" data-hero-cta>
            {copy.cta}
          </a>
          <a className={s.btn} href={cvUrl} data-cursor="cv" download>
            {dict.hero.cv} <span aria-hidden="true">↓</span>
          </a>
        </div>
        <p className={s.index} aria-hidden="true">
          {index}
        </p>
      </div>
    </div>
  );
}
