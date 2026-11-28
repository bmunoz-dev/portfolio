import { GlassesLogo } from "@/components/brand/GlassesLogo";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { LangSwitch } from "./LangSwitch";
import s from "./Nav.module.css";

type Props = { lang: Locale; dict: Dictionary };

export function Nav({ lang, dict }: Props) {
  // "Case studies" are the drops (#work); "Work" is the experience changelog.
  const links = [
    { href: "#changelog", label: dict.nav.work },
    { href: "#work", label: dict.nav.cases },
    { href: "#about", label: dict.nav.about },
    { href: "#contact", label: dict.nav.contact },
  ];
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
        <ul className={s.links}>
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} data-cursor="open">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className={s.right}>
          <span className={s.status}>
            <span className={s.dot} data-status-dot aria-hidden="true" />
            <span data-status-text>{dict.status.checking}</span>
          </span>
          <LangSwitch lang={lang} label={dict.langSwitch.label} />
        </div>
      </nav>
    </header>
  );
}
