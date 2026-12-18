import type { CSSProperties, ReactNode } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { ProjectStats } from "@/lib/api";
import { AREAS, areaShares, compactLines, testsRatio, topLanguages } from "@/lib/projects";
import type { Calendar } from "@/lib/work-period";
import s from "./ProjectsPanel.module.css";

/** Commit heat, empty to busiest: p700, p600 and its two lifts toward white (see tokens.css). */
const HEAT = ["#f1ebf512", "#3a025b", "#520380", "#a074b9", "#d4c0df"];
/** Code takes the palette's orchid; the other four areas step out of it so the five stay apart. */
export const AREA_COLOR = { code: "#a074b9", tests: "#6fe3a0", docs: "#e8c547", styles: "#ff9466", config: "#7d6a8a" };
/** The personal cards' 16 weeks. A calendar with fewer columns keeps their cell size instead of stretching. */
const MIN_COLUMNS = 16;

export type StatsBodyProps = {
  /** The commit count, or "—" while there is none. */
  big: string;
  /** What the count is: "commits · 16 sem", "commits · 19 PRs". */
  label: string;
  /** Under the label: ACTIVO or the last commit on the live cards, the snapshot's date on the work cards. */
  status?: ReactNode;
  additions: number | null;
  deletions: number | null;
  calendar: Calendar;
  /** The offline note laid over the calendar, when the API failed. */
  offline?: string;
  areas: ProjectStats["areas"] | null;
  languages: ProjectStats["languages"];
  p: Dictionary["projects"];
};

/** The numbers of a card, under its strip: same markup for live and static cards, so they look the same. */
export function StatsBody({ big, label, status, additions, deletions, calendar, offline, areas, languages, p }: StatsBodyProps) {
  const shares = areas ? areaShares(areas) : null;
  const langs = topLanguages(languages);
  const ratio = areas ? testsRatio(areas) : null;
  const cols = Math.max(MIN_COLUMNS, Math.ceil(calendar.cells.length / calendar.rows));
  return (
    <div className={s.body} aria-hidden="true">
      <div className={s.top}>
        <span className={s.big}>{big}</span>
        <span className={s.meta}>
          <span className={s.k}>{label}</span>
          {status}
        </span>
        <span className={s.lines}>
          <span className={s.add}>+{additions === null ? "—" : compactLines(additions)}</span>
          <span className={s.del}>−{deletions === null ? "—" : compactLines(deletions)}</span>
        </span>
      </div>
      <div className={s.mid}>
        <div className={s.heatWrap}>
          <div
            className={s.heat}
            data-mode={calendar.mode}
            data-offline={offline ? true : undefined}
            style={{ "--rows": calendar.rows, "--cols": cols } as CSSProperties}
          >
            {calendar.cells.map((c, i) =>
              c === null ? <i key={i} data-cell data-empty /> : <i key={i} data-cell style={{ background: HEAT[c] }} />,
            )}
          </div>
          {offline && <span className={s.offline}>{offline}</span>}
        </div>
        <div className={s.areas}>
          <span className={s.k}>{p.linesIn}</span>
          {AREAS.map((a) => (
            <span key={a} className={s.arow} style={{ "--c": AREA_COLOR[a] } as CSSProperties}>
              <span>{p.areas[a]}</span>
              <span className={s.track}>
                <i style={{ width: `${shares?.[a] ?? 0}%` }} />
              </span>
              <b>{shares ? `${shares[a]}%` : "—"}</b>
            </span>
          ))}
        </div>
      </div>
      <div className={s.foot}>
        <span className={s.langs}>
          {langs.length ? (
            langs.map((l) => (
              <span key={l.ext}>
                .{l.ext}
                <b>{l.pct}%</b>
              </span>
            ))
          ) : (
            <span>—</span>
          )}
        </span>
        <span className={s.k}>
          {p.testsRatio} <b className={s.ratio}>{ratio ?? "—"}</b>
        </span>
      </div>
    </div>
  );
}
