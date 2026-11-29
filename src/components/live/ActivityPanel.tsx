"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { activityStats } from "@/lib/activity-stats";
import { type Activity, getActivity } from "@/lib/api";
import s from "./ActivityPanel.module.css";
import { useSystemStatus } from "./StatusProvider";

const COLORS = ["#ffffff12", "#3a2d5c", "#5d43a3", "#8b5cf6", "#c9b2ff"];

type View = { kind: "idle" } | { kind: "ready"; data: Activity } | { kind: "offline" };

export function ActivityPanel({ dict }: { dict: Dictionary }) {
  const a = dict.activity;
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ kind: "idle" });
  const status = useSystemStatus();
  const alive = useRef(true);
  const failed = useRef(false);
  const lastStatus = useRef(status);

  const load = useCallback(() => {
    getActivity().then(
      (data) => {
        if (!alive.current) return;
        failed.current = false;
        setView({ kind: "ready", data });
      },
      () => {
        if (!alive.current) return;
        failed.current = true;
        setView({ kind: "offline" });
      },
    );
  }, []);

  useEffect(() => {
    alive.current = true;
    let started = false;
    const once = () => {
      if (started) return;
      started = true;
      load();
    };
    if (typeof IntersectionObserver === "undefined") {
      once();
      return () => {
        alive.current = false;
      };
    }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        once();
      }
    });
    if (ref.current) io.observe(ref.current);
    return () => {
      alive.current = false;
      io.disconnect();
    };
  }, [load]);

  // A cold API fails the first fetch; retry once each time the backend comes back (status → online/degraded).
  useEffect(() => {
    if (status === lastStatus.current) return;
    lastStatus.current = status;
    if ((status === "online" || status === "degraded") && failed.current) load();
  }, [status, load]);

  const data = view.kind === "ready" ? view.data : null;
  const stats = data ? activityStats(data.days) : null;
  // Same markup in every state (dashes until data arrives), so the panel never changes height.
  const cells = [
    { label: a.statTotal, value: stats?.total },
    { label: a.statMax, value: stats?.maxDay },
    { label: a.statStreak, value: stats?.streak },
  ];
  // Column-major: day i sits in week floor(i / 7), weekday i % 7 (grid-auto-flow: column).
  return (
    <div ref={ref} className={s.panel} role="group" aria-label={a.panelLabel}>
      <p className={s.head}>
        <span>SYSTEM.ACTIVITY</span>
        {data?.stale && <b className={s.tag}>{a.cached}</b>}
      </p>
      <p className={s.total}>{data ? `${data.totalContributions} ${a.header}` : view.kind === "offline" ? "\u00a0" : a.loading}</p>
      <dl className={s.stats} data-activity-stats>
        {cells.map((c) => (
          <div key={c.label} className={s.stat}>
            <dt>{c.label}</dt>
            <dd>{c.value ?? "—"}</dd>
          </div>
        ))}
      </dl>
      <div className={s.gridWrap}>
        <div className={s.grid} data-offline={view.kind === "offline" || undefined} aria-hidden="true">
          {Array.from({ length: 112 }, (_, i) => {
            const d = data?.days[i];
            return <i key={i} data-cell data-level={d?.level ?? 0} style={{ background: COLORS[d?.level ?? 0] }} />;
          })}
        </div>
        {view.kind === "offline" && <p className={s.offline}>{a.offline}</p>}
      </div>
      <p className={s.legend} aria-hidden="true">
        <span>{a.less}</span>
        {COLORS.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
        <span>{a.more}</span>
      </p>
      {data && <p className={s.sr}>{a.summary.replace("{total}", String(data.totalContributions))}</p>}
    </div>
  );
}
