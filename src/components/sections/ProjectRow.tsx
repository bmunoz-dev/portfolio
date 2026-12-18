import type { ReactNode } from "react";
import s from "./ProjectRow.module.css";

type DataAttributes = { [key: `data-${string}`]: string };

type Props = DataAttributes & {
  /** Unique in the page: the row's own id (the area's page links back to it) and the base of the heading id. */
  id: string;
  /** Position in the whole list of About, from 1. */
  index: number;
  name: string;
  description: string;
  /** The count shown on the row: the commits, or "—" while there are none. */
  count: string;
  /** Activity per week, oldest first, drawn as small bars. */
  weeks: number[];
  /** What a screen reader hears in place of the count and the bars; nothing while there is no data. */
  spoken: string | null;
  /** The area's own page. */
  href: string;
  /** Drawn under the line: where the area's lines went. */
  split?: ReactNode;
};

/**
 * One work area of About as a link row: a heading holding a link named by the area, then one line on it and where its
 * lines went, its weeks and its count. The link's hit area covers the whole row, while its accessible name stays just the area's.
 */
export function ProjectRow(props: Props) {
  const { id, index, name, description, count, weeks, spoken, href, split, ...data } = props;
  const max = Math.max(1, ...weeks);
  return (
    <div id={id} className={s.row} {...data}>
      <div className={s.head}>
        <span className={s.n} aria-hidden="true">
          {String(index).padStart(2, "0")}
        </span>
        <div>
          <h4 id={`${id}-heading`} className={s.heading}>
            <a className={s.link} href={href} data-cursor="open">
              <span className={s.name}>{name}</span>
            </a>
          </h4>
          <span className={s.desc}>{description}</span>
          {split && <div className={s.split}>{split}</div>}
        </div>
        <span className={s.bars} aria-hidden="true">
          {weeks.map((w, i) => (w > 0 ? <i key={i} style={{ height: `${Math.max(18, (w / max) * 100)}%` }} /> : <i key={i} data-zero />))}
        </span>
        <span className={s.count} aria-hidden="true">
          {count}
        </span>
        {spoken && <span className={s.sr}>{spoken}</span>}
        <span className={s.arrow} aria-hidden="true">
          →
        </span>
      </div>
    </div>
  );
}
