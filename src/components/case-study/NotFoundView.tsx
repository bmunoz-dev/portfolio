"use client";

import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import s from "./NotFound.module.css";
import { NotFoundTerminal } from "./NotFoundTerminal";

export function NotFoundView({ locale, pathname }: { locale: Locale; pathname: string }) {
  const t = getDictionary(locale).notFound;
  const quick = [
    { href: `/${locale}`, label: t.home },
    { href: `/${locale}#work`, label: t.drops },
    { href: `/${locale}#contact`, label: t.contact },
  ];
  return (
    <main id="main" className={`${s.wrap} ${s.split}`}>
      <div className={s.intro}>
        <p className={s.label}>{t.label}</p>
        <p className={s.code} data-error-code>
          {t.code}
        </p>
        <h1 className={s.title}>{t.title}</h1>
        <p className={s.text}>{t.description}</p>
        <a className={s.back} href={`/${locale}`} data-cursor="open">
          ← {t.back}
        </a>
      </div>
      <div className={s.side}>
        <NotFoundTerminal path={pathname} message={t.description} label={t.terminal} />
        <nav aria-label={t.quickLinks}>
          <ul className={s.quick}>
            {quick.map((q) => (
              <li key={q.href}>
                <a href={q.href} data-cursor="open">
                  {q.label} <span aria-hidden="true">→</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </main>
  );
}
