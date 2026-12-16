import type { DropMeta } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import { DropTitle } from "./DropTitle";
import s from "./Drops.module.css";
import { titleRows } from "./titleRows";

export const KIND: Record<DropMeta["kind"], string> = {
  "case-study": "CASE STUDY",
  "side-project": "SIDE PROJECT",
};

/** The short status/kind label shown on a card (and by the stack's counter). */
export const dropLabel = (drop: DropMeta) => (drop.status === "coming-soon" ? "COMING SOON" : KIND[drop.kind]);

type Props = { drop: DropMeta; index: number; lang: Locale; viewLabel: string };

/**
 * A drop as a "Carta" (design/brutalismo/drops-direcciones.html, A2): the kind and number on top, the name in rows
 * that fill the card, and at the foot the metric and the link label. The summary lives on the drop's own page.
 */
export function DropCard({ drop, index, lang, viewLabel }: Props) {
  const soon = drop.status === "coming-soon";
  const body = (
    <>
      <p className={s.top}>
        <span className={s.tag}>{dropLabel(drop)}</span>{" "}
        <span className={s.num}>DROP {String(index + 1).padStart(2, "0")}</span>
      </p>
      <DropTitle className={s.name} rowsClassName={s.rows} title={drop.title} rows={titleRows(drop.title, drop.rows)} />
      <p className={s.foot}>
        {drop.metric ? (
          <span className={s.metric} data-metric>
            <b>{drop.metric.value}</b> {drop.metric.label}
          </span>
        ) : (
          <span />
        )}
        {/* The link already says where it goes: the label and its arrow are for the eye only. */}
        {!soon && (
          <span className={s.go} aria-hidden="true">
            {viewLabel}
          </span>
        )}
      </p>
    </>
  );

  if (soon) {
    return (
      <article id={`drop-${drop.slug}`} className={s.card} data-drop data-status="coming-soon" data-cursor="comingSoon">
        <div className={s.box}>{body}</div>
      </article>
    );
  }
  return (
    <article id={`drop-${drop.slug}`} className={s.card} data-drop data-status="published">
      <a className={`${s.box} ${s.link}`} href={`/${lang}/drops/${drop.slug}`} data-cursor="viewDrop">
        {body}
      </a>
    </article>
  );
}
