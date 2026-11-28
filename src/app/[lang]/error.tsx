"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import s from "@/components/case-study/NotFound.module.css";
import { defaultLocale, isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

/** Last-resort boundary for the locale's pages: anything that throws while rendering lands here, styled. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { lang } = useParams<{ lang?: string }>();
  const locale = lang && isLocale(lang) ? lang : defaultLocale;
  const t = getDictionary(locale).error;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id="main" className={s.wrap}>
      <p className={s.label}>{t.label}</p>
      <h1 className={s.title}>{t.title}</h1>
      <p className={s.text}>{t.description}</p>
      <div className={s.actions}>
        <button type="button" className={s.back} onClick={() => retry()} data-cursor="open">
          {t.retry}
        </button>
        <Link className={s.back} href={`/${locale}`} data-cursor="open">
          ← {t.back}
        </Link>
      </div>
    </main>
  );
}
