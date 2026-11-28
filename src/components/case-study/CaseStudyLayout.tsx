import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./CaseStudy.module.css";

type Props = { lang: Locale; dict: Dictionary; header: React.ReactNode; children: React.ReactNode };

export function CaseStudyLayout({ lang, dict, header, children }: Props) {
  return (
    <>
      <Nav lang={lang} dict={dict} base={`/${lang}`} />
      <main id="main" className={s.main}>
        <Link className={s.back} href={`/${lang}#work`} data-cursor="open">
          ← {dict.caseStudy.back}
        </Link>
        {header}
        <div className={s.body}>{children}</div>
      </main>
      <Footer dict={dict} />
    </>
  );
}
