"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { type Activity, getActivity } from "@/lib/api";
import s from "./ActivityPanel.module.css";

const COLORS = ["#ffffff12", "#3a2d5c", "#5d43a3", "#8b5cf6", "#c9b2ff"];

type View = { kind: "idle" } | { kind: "ready"; data: Activity } | { kind: "offline" };

export function ActivityPanel({ dict }: { dict: Dictionary }) {
  const a = dict.activity;
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ kind: "idle" });

  useEffect(() => {
    let alive = true;
    let started = false;
    const load = () => {
      if (started) return;
      started = true;
      getActivity().then(
        (data) => alive && setView({ kind: "ready", data }),
        () => alive && setView({ kind: "offline" }),
      );
    };
    if (typeof IntersectionObserver === "undefined") {
      load();
      return () => {
        alive = false;
      };
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        load();
      }
    });
    if (ref.current) io.observe(ref.current);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, []);

  const data = view.kind === "ready" ? view.data : null;
  // Column-major: day i sits in week floor(i / 7), weekday i % 7 (grid-auto-flow: column).
  return (
    <div ref={ref} className={s.panel} role="group" aria-label={a.panelLabel}>
      <p className={s.head}>
        <span>SYSTEM.ACTIVITY</span>
        {data?.stale && <b className={s.tag}>{a.cached}</b>}
      </p>
      <p className={s.total}>{data ? `${data.totalContributions} ${a.header}` : view.kind === "offline" ? "\u00a0" : a.loading}</p>
      <div className={s.gridWrap}>
        <div className={s.grid} data-offline={view.kind === "offline" || undefined} aria-hidden="true">
          {Array.from({ length: 112 }, (_, i) => {
            const d = data?.days[i];
            return <i key={i} data-cell data-level={d?.level ?? 0} style={{ background: COLORS[d?.level ?? 0] }} />;
          })}
        </div>
        {view.kind === "offline" && <p className={s.offline}>{a.offline}</p>}
      </div>
      {data && <p className={s.sr}>{a.summary.replace("{total}", String(data.totalContributions))}</p>}
    </div>
  );
}
