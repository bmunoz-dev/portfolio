"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { defaultLocale, isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import s from "./NotFound.module.css";

/** Client only to read the locale from the URL (not-found receives no params); it is still server-rendered. */
export function NotFoundView() {
  const { lang } = useParams<{ lang?: string }>();
  const locale = lang && isLocale(lang) ? lang : defaultLocale;
  const t = getDictionary(locale).notFound;
  return (
    <main id="main" className={s.wrap}>
      <p className={s.label}>{t.label}</p>
      <p className={s.code}>
        {t.code}
      </p>
      <h1 className={s.title}>{t.title}</h1>
      <p className={s.text}>{t.description}</p>
      <Link className={s.back} href={`/${locale}`} data-cursor="open">
        ← {t.back}
      </Link>
    </main>
  );
}
