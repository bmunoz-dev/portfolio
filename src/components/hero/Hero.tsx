import type { Profile } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { StarField } from "@/motion/stars/StarField";
import s from "./Hero.module.css";
import { HeroName } from "./HeroName";

type Props = { profile: Profile; dict: Dictionary };

/**
 * The hero (design/brutalismo/hero-ola.html): a field of particles behind three hairlines, the role line top left,
 * one button on each edge and the name across the full width at the bottom. The name's letters stretch to a soft
 * boundary between its two rows, which rises under the pointer only while it hovers.
 */
export function Hero({ profile, dict }: Props) {
  const t = dict.hero;
  return (
    <section className={s.hero} aria-labelledby="hero-title" data-hero>
      <StarField className={s.stars} />
      <span className={`${s.axis} ${s.a1}`} aria-hidden="true" />
      <span className={`${s.axis} ${s.a2}`} aria-hidden="true" />
      <span className={`${s.axis} ${s.a3}`} aria-hidden="true" />
      <div className={s.inner}>
        <p className={`${s.tag} ${s.fade}`} data-hero-tag>
          {t.tag.role} · {t.tag.place} · <b>{t.tag.available}</b> {t.tag.mode}
        </p>
        <div className={`${s.cta} ${s.fade}`} data-hero-cta>
          <a className={`${s.btn} ${s.primary}`} href="#work" data-astro-reload="" data-cursor="open">
            {t.projects} <span className={s.arr} aria-hidden="true">→</span>
          </a>
          <a className={s.btn} href={profile.cvUrl} data-cursor="cv" download>
            {t.cv} <span className={s.arr} aria-hidden="true">↓</span>
          </a>
        </div>
        <h1 id="hero-title" className={s.title}>
          <span className="visually-hidden">{`${profile.fullName} — ${t.role}`}</span>
          <HeroName name={profile.fullName} />
        </h1>
      </div>
    </section>
  );
}
