"use client";

import s from "@/components/case-study/NotFound.module.css";
import type { Locale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default function ErrorView({ locale, retry = () => window.location.reload() }: {
  locale: Locale;
  retry?: () => void;
}) {
  const t = getDictionary(locale).error;

  return (
    <main id="main" className={s.wrap}>
      <p className={s.label}>{t.label}</p>
      <h1 className={s.title}>{t.title}</h1>
      <p className={s.text}>{t.description}</p>
      <div className={s.actions}>
        <button type="button" className={s.back} onClick={() => retry()} data-cursor="open">
          {t.retry}
        </button>
        <a className={s.back} href={`/${locale}`} data-cursor="open">
          ← {t.back}
        </a>
      </div>
    </main>
  );
}
