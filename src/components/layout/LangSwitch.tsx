"use client";

import type { MouseEvent } from "react";
import { locales, type Locale } from "@/i18n/config";
import { anchorInView } from "./anchorInView";
import s from "./Nav.module.css";

type Props = { lang: Locale; pathname: string; label: string };

/** On a case study, the other locale's link keeps the slug; anywhere else it goes to that locale's home. */
function hrefFor(target: Locale, pathname: string | null): string {
  const [, , section, slug, ...rest] = (pathname ?? "").split("/");
  return (section === "drops" || section === "work") && slug && rest.length === 0 ? `/${target}/${section}/${slug}` : `/${target}`;
}

/** On the home page the other locale opens on the part in view (a section, a work row, the drop on top), not the hero. */
function keepPlace(e: MouseEvent<HTMLAnchorElement>) {
  const link = e.currentTarget;
  const url = new URL(link.href);
  const id = anchorInView();
  url.hash = id ? `#${id}` : "";
  link.href = url.href;
}

export function LangSwitch({ lang, pathname, label }: Props) {
  const home = (pathname ?? "").split("/").filter(Boolean).length === 1;
  return (
    <ul className={s.lang} aria-label={label}>
      {locales.map((l) => (
        <li key={l}>
          <a
            href={hrefFor(l, pathname)}
            hrefLang={l}
            lang={l}
            aria-current={l === lang ? "page" : undefined}
            onClick={home && l !== lang ? keepPlace : undefined}
            data-cursor="open"
          >
            {l.toUpperCase()}
          </a>
        </li>
      ))}
    </ul>
  );
}
