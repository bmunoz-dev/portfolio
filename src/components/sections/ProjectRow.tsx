"use client";

import { createContext, type ReactNode, use, useCallback, useState } from "react";
import s from "./ProjectRow.module.css";

type Rows = { openId: string | null; toggle: (id: string) => void };

const RowsContext = createContext<Rows | null>(null);

/** Holds which row of About is open, so opening one closes the other, across the job and the personal blocks. */
export function RowsGroup({ initial, children }: { initial: string | null; children: ReactNode }) {
  const [openId, setOpenId] = useState(initial);
  const toggle = useCallback((id: string) => setOpenId((current) => (current === id ? null : id)), []);
  return <RowsContext value={{ openId, toggle }}>{children}</RowsContext>;
}

type DataAttributes = { [key: `data-${string}`]: string };

type Props = DataAttributes & {
  /** Unique in the page: the base of the heading, button and panel ids. */
  id: string;
  /** Position in the whole list of About, from 1. */
  index: number;
  name: string;
  description: string;
  /** Under the description, on the closed row too: whether the numbers are live, cached or missing. */
  status?: ReactNode;
  /** The count shown on the closed row: the commits, or "—" while there are none. */
  count: string;
  /** Activity per week, oldest first, drawn as small bars on the closed row. */
  weeks: number[];
  /** What a screen reader hears in place of the count and the bars; nothing while there is no data. */
  spoken: string | null;
  /** Open on first load when the row has no RowsGroup around it (the group decides otherwise). */
  defaultOpen?: boolean;
  /** The numbers, shown when the row opens. */
  children: ReactNode;
  /** Left of the open row's foot: where the work lives (repo, private repos). */
  where: ReactNode;
  /** Right of the open row's foot: the link to the case, when there is one. */
  action?: ReactNode;
};

/**
 * One project or work area of About as an accordion row (the WAI pattern: a heading holding a button): its name,
 * one line on it, its state, its weeks and its count; the full numbers open under it. The button covers the whole
 * row, so a click anywhere on it toggles, while the heading's name stays just the project's.
 */
export function ProjectRow(props: Props) {
  const { id, index, name, description, status, count, weeks, spoken, defaultOpen = false, children, where, action, ...data } = props;
  const rows = use(RowsContext);
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const open = rows ? rows.openId === id : localOpen;
  const toggle = () => (rows ? rows.toggle(id) : setLocalOpen((o) => !o));
  const max = Math.max(1, ...weeks);
  return (
    <div className={s.row} data-open={open ? "" : undefined} {...data}>
      <div className={s.head}>
        <span className={s.n} aria-hidden="true">
          {String(index).padStart(2, "0")}
        </span>
        <span className={s.who}>
          <h4 id={`${id}-heading`} className={s.heading}>
            <button
              type="button"
              id={`${id}-button`}
              className={s.button}
              aria-expanded={open}
              aria-controls={`${id}-panel`}
              onClick={toggle}
            >
              <span className={s.name}>{name}</span>
            </button>
          </h4>
          <span className={s.desc}>{description}</span>
          {status !== undefined && (
            <span className={s.status} data-row-status>
              {status}
            </span>
          )}
        </span>
        <span className={s.bars} aria-hidden="true">
          {weeks.map((w, i) => (w > 0 ? <i key={i} style={{ height: `${Math.max(18, (w / max) * 100)}%` }} /> : <i key={i} data-zero />))}
        </span>
        <span className={s.count} aria-hidden="true">
          {count}
        </span>
        {spoken && <span className={s.sr}>{spoken}</span>}
        <span className={s.toggle} aria-hidden="true" />
      </div>
      {/* Closed, the panel is inert: out of the tab order and the accessibility tree, while its height animates. */}
      <div id={`${id}-panel`} className={s.body} inert={!open}>
        <div className={s.clip}>
          <div className={s.panel}>
            {children}
            <div className={s.foot}>
              <span className={s.where}>{where}</span>
              {action}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** The link to a project's case, at the foot of its open row. */
export const rowLinkClass = s.link;
/** A small tag in a row's status line (EN CACHÉ). */
export const rowTagClass = s.tag;
