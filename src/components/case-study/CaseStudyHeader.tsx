import Link from "next/link";
import { KIND } from "@/components/sections/DropCard";
import type { DropMeta } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./CaseStudy.module.css";

/** `number` is the drop's 1-based position on the home page, so the card reads "DROP 04" like its home card. */
type Props = { drop: DropMeta; number: number | null; lang: Locale; dict: Dictionary["caseStudy"] };

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");

/**
 * Two columns on desktop: back link, kind, title and summary on the left; on the right a garment-tag spec card
 * (inverted header bar, then KIND / METRIC / STACK / REPO / DEMO rows). One column on phones, card under the title.
 */
export function CaseStudyHeader({ drop, number, lang, dict }: Props) {
  const kind = KIND[drop.kind];
  const links = [
    { key: dict.spec.repo, href: drop.links?.repo, label: dict.repo },
    { key: dict.spec.demo, href: drop.links?.demo, label: dict.demo },
  ].filter((l): l is { key: string; href: string; label: string } => !!l.href);

  return (
    <header className={s.head}>
      <div className={s.intro}>
        <Link className={s.back} href={`/${lang}#work`} data-cursor="open">
          ← {dict.back}
        </Link>
        <p className={s.kind}>{kind}</p>
        <h1 className={s.title}>{drop.title}</h1>
        <p className={s.summary}>{drop.summary}</p>
      </div>
      <aside className={s.card} aria-label={dict.details} data-spec-card>
        <p className={s.cardHead}>
          <span>{number ? `DROP ${String(number).padStart(2, "0")}` : kind}</span>
          <i aria-hidden="true">●</i>
        </p>
        <dl className={s.rows}>
          <div className={s.row}>
            <dt>{dict.spec.kind}</dt>
            <dd>{kind}</dd>
          </div>
          {drop.metric && (
            <div className={s.row}>
              <dt>{dict.spec.metric}</dt>
              <dd className={s.metric}>
                <b>{drop.metric.value}</b> {drop.metric.label}
              </dd>
            </div>
          )}
          {drop.stack && drop.stack.length > 0 && (
            <div className={s.row}>
              <dt>{dict.spec.stack}</dt>
              <dd>
                <ul className={s.chips}>
                  {drop.stack.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </dd>
            </div>
          )}
          {links.map((l) => (
            <div key={l.key} className={s.row}>
              <dt>{l.key}</dt>
              <dd>
                <a href={l.href} target="_blank" rel="noopener noreferrer" data-cursor="open" title={host(l.href)}>
                  {l.label} <span aria-hidden="true">↗</span>
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </aside>
    </header>
  );
}
