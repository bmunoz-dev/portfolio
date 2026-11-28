"use client";

import { usePathname } from "next/navigation";
import { locales, type Locale } from "@/i18n/config";
import s from "./Nav.module.css";

type Props = { lang: Locale; label: string };

/** On a case study, the other locale's link keeps the slug; anywhere else it goes to that locale's home. */
function hrefFor(target: Locale, pathname: string | null): string {
  const [, , section, slug, ...rest] = (pathname ?? "").split("/");
  return section === "drops" && slug && rest.length === 0 ? `/${target}/drops/${slug}` : `/${target}`;
}

export function LangSwitch({ lang, label }: Props) {
  const pathname = usePathname();
  return (
    <ul className={s.lang} aria-label={label}>
      {locales.map((l) => (
        <li key={l}>
          <a
            href={hrefFor(l, pathname)}
            hrefLang={l}
            lang={l}
            aria-current={l === lang ? "page" : undefined}
            data-cursor="open"
          >
            {l.toUpperCase()}
          </a>
        </li>
      ))}
    </ul>
  );
}
