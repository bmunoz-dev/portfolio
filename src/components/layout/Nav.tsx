import { GlassesLogo } from "@/components/brand/GlassesLogo";
import { StatusFoot } from "@/components/live/StatusFoot";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { StatusDot, StatusText } from "@/components/live/StatusDot";
import { LangSwitch } from "./LangSwitch";
import { MedellinClock } from "./MedellinClock";
import { NavLinks } from "./NavLinks";
import s from "./Nav.module.css";

type Props = { lang: Locale; dict: Dictionary };

/**
 * The site header, rendered once by the locale layout for every page. From 768px up it is fixed to the top
 * (see --nav-h); on phones it stays in the page flow. From 1100px up it reads as a row of small labelled cells:
 * Currently, Based in (with Medellín's local time), Status and Navigation. The section links work from any page.
 */
export function Nav({ lang, dict }: Props) {
  const meta = dict.nav.meta;
  return (
    <header className={s.header}>
      <a className={s.skip} href="#main">
        {dict.skipLink}
      </a>
      <nav className={s.nav} aria-label={dict.nav.label}>
        <a className={s.logo} href={`/${lang}`} data-cursor="open">
          <GlassesLogo />
          <span>BM® STUDIO</span>
        </a>
        <p className={`${s.cell} ${s.currently}`}>
          <span className={s.label}>{meta.currently}</span>
          <span>{meta.currentlyValue}</span>
        </p>
        <p className={`${s.cell} ${s.based}`}>
          <span className={s.label}>{meta.basedIn}</span>
          <span>
            {meta.basedInValue} (<MedellinClock />)
          </span>
        </p>
        <p className={`${s.cell} ${s.status}`}>
          <span className={s.label}>{meta.status}</span>
          <span className={s.statusRow}>
            <StatusDot />
            <span className={s.short}>
              <StatusText labels={dict.status} />
            </span>
            <span className={s.long}>
              <StatusFoot labels={dict.statusFoot} />
            </span>
          </span>
        </p>
        <div className={`${s.cell} ${s.navCell}`}>
          <span className={s.label}>{meta.navigation}</span>
          <div className={s.navRow}>
            <NavLinks lang={lang} labels={dict.nav} />
            <LangSwitch lang={lang} label={dict.langSwitch.label} />
          </div>
        </div>
      </nav>
    </header>
  );
}
