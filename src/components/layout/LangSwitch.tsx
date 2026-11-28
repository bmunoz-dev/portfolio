import { locales, type Locale } from "@/i18n/config";
import s from "./Nav.module.css";

type Props = { lang: Locale; label: string };

export function LangSwitch({ lang, label }: Props) {
  return (
    <ul className={s.lang} aria-label={label}>
      {locales.map((l) => (
        <li key={l}>
          <a
            href={`/${l}`}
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
