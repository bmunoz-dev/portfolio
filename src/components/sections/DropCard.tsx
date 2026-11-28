import Link from "next/link";
import type { DropMeta } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import s from "./Drops.module.css";

const KIND: Record<DropMeta["kind"], string> = {
  "case-study": "CASE STUDY",
  "side-project": "SIDE PROJECT",
};

type Props = { drop: DropMeta; index: number; lang: Locale };

export function DropCard({ drop, index, lang }: Props) {
  const num = `DROP ${String(index + 1).padStart(2, "0")}`;
  const soon = drop.status === "coming-soon";
  const body = (
    <>
      <p className={s.meta}>
        {num} · {soon ? "COMING SOON" : KIND[drop.kind]}
      </p>
      <h3 className={s.name}>{drop.title}</h3>
      <p className={s.summary}>{drop.summary}</p>
      {!soon && drop.metric && (
        <p className={s.metric}>
          <b>{drop.metric.value}</b> {drop.metric.label}
        </p>
      )}
    </>
  );

  if (soon) {
    return (
      <article className={s.card} data-drop data-status="coming-soon" data-cursor="comingSoon">
        {body}
      </article>
    );
  }
  return (
    <article className={s.card} data-drop data-status="published">
      <Link className={s.link} href={`/${lang}/drops/${drop.slug}`} data-cursor="viewDrop">
        {body}
      </Link>
    </article>
  );
}
