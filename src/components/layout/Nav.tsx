import { GlassesLogo } from "@/components/brand/GlassesLogo";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { StatusDot, StatusText } from "@/components/live/StatusDot";
import { LangSwitch } from "./LangSwitch";
import { NavLinks } from "./NavLinks";
import s from "./Nav.module.css";

type Props = { lang: Locale; dict: Dictionary };

/**
 * The site header, rendered once by the locale layout for every page. From 768px up it is fixed to the top
 * (see --nav-h); on phones it stays in the page flow. The section links work from any page (see NavLinks).
 */
export function Nav({ lang, dict }: Props) {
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
        <NavLinks lang={lang} labels={dict.nav} />
        <div className={s.right}>
          <span className={s.status}>
            <StatusDot />
            <StatusText labels={dict.status} />
          </span>
          <LangSwitch lang={lang} label={dict.langSwitch.label} />
        </div>
      </nav>
    </header>
  );
}
