import { GlassesLogo } from "@/components/brand/GlassesLogo";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { StatusDot, StatusText } from "@/components/live/StatusDot";
import { LangSwitch } from "./LangSwitch";
import s from "./Nav.module.css";

/** `base` prefixes the section anchors so they also work from pages other than home (e.g. `/en`). */
type Props = { lang: Locale; dict: Dictionary; base?: string };

export function Nav({ lang, dict, base = "" }: Props) {
  const links = [
    { href: `${base}#work`, label: dict.nav.work },
    { href: `${base}#changelog`, label: dict.nav.experience },
    { href: `${base}#about`, label: dict.nav.about },
    { href: `${base}#contact`, label: dict.nav.contact },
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
            <StatusDot />
            <StatusText labels={dict.status} />
          </span>
          <LangSwitch lang={lang} label={dict.langSwitch.label} />
        </div>
      </nav>
    </header>
  );
}
