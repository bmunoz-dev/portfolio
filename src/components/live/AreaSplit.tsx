import type { CSSProperties } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { ProjectStats } from "@/lib/api";
import { AREAS, areaShares } from "@/lib/projects";
import s from "./AreaSplit.module.css";
import cards from "./ProjectsPanel.module.css";
import { AREA_COLOR } from "./StatsBody";

type Props = {
  areas: ProjectStats["areas"] | null;
  p: Dictionary["projects"];
};

/**
 * Where the lines went: one bar split by area, largest first, and a legend with each share. Areas with no lines are
 * left out. Screen readers hear it as one sentence instead of the drawing.
 */
export function AreaSplit({ areas, p }: Props) {
  const shares = areas ? areaShares(areas) : null;
  const split = shares ? AREAS.filter((a) => shares[a] > 0).sort((a, b) => shares[b] - shares[a]) : [];
  const spoken = `${p.linesIn}: ${split.length ? split.map((a) => `${p.areas[a]} ${shares![a]}%`).join(", ") : "—"}.`;
  return (
    <div data-area-split>
      <span className="visually-hidden">{spoken}</span>
      <div aria-hidden="true">
        <p className={`${cards.k} ${s.label}`}>{p.linesIn}</p>
        <div className={s.split} data-split>
          {split.map((a) => (
            <i key={a} style={{ flexGrow: shares![a], background: AREA_COLOR[a] }} />
          ))}
        </div>
        <div className={s.legend} data-legend>
          {split.length ? (
            split.map((a) => (
              <span key={a} style={{ "--c": AREA_COLOR[a] } as CSSProperties}>
                {p.areas[a]}
                <b>{shares![a]}%</b>
              </span>
            ))
          ) : (
            <span>—</span>
          )}
        </div>
      </div>
    </div>
  );
}
