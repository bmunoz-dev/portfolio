"use client";

import Link from "next/link";
import { type CSSProperties, useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getProjectActivity, type ProjectActivity, type ProjectStats } from "@/lib/api";
import {
  AREAS,
  areaShares,
  compactLines,
  isActive,
  PROJECTS,
  type ProjectMeta,
  projectName,
  testsRatio,
  timeAgo,
  topLanguages,
} from "@/lib/projects";
import s from "./ProjectsPanel.module.css";
import { useSystemStatus } from "./StatusProvider";

const HEAT = ["#ffffff12", "#3a2d5c", "#5d43a3", "#8b5cf6", "#c9b2ff"];
const AREA_COLOR = { code: "#9b6bff", tests: "#5fd39a", docs: "#6aa8ff", styles: "#ff9466", config: "#55555c" };
const DAYS = 112;

type View = { kind: "idle" } | { kind: "ready"; data: ProjectActivity } | { kind: "offline" };

/** One card per project with its commits of the last 16 weeks. Fetches once the section scrolls into view. */
export function ProjectsPanel({ dict, lang }: { dict: Dictionary; lang: Locale }) {
  const ref = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ kind: "idle" });
  const status = useSystemStatus();
  const alive = useRef(true);
  const failed = useRef(false);
  const lastStatus = useRef(status);

  const load = useCallback(() => {
    getProjectActivity().then(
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
  // Read the clock only once data is here, so the server render and the first client render agree.
  const now = data ? new Date() : null;
  return (
    <div ref={ref} className={s.cards} role="group" aria-label={dict.projects.panelLabel}>
      {PROJECTS.map((meta) => (
        <ProjectCard
          key={meta.id}
          meta={meta}
          stats={data?.projects.find((p) => p.id === meta.id) ?? null}
          stale={data?.stale ?? false}
          offline={view.kind === "offline"}
          now={now}
          dict={dict}
          lang={lang}
        />
      ))}
    </div>
  );
}

type CardProps = {
  meta: ProjectMeta;
  stats: ProjectStats | null;
  stale: boolean;
  offline: boolean;
  now: Date | null;
  dict: Dictionary;
  lang: Locale;
};

// Same markup in every state (dashes until data arrives), so a card never changes height.
function ProjectCard({ meta, stats, stale, offline, now, dict, lang }: CardProps) {
  const p = dict.projects;
  const name = projectName(meta, lang);
  const shares = stats ? areaShares(stats.areas) : null;
  const langs = stats ? topLanguages(stats.languages) : [];
  const ratio = stats ? testsRatio(stats.areas) : null;
  const active = stats && now ? isActive(stats.lastCommitAt, now) : false;
  const last = stats?.lastCommitAt && now ? p.last.replace("{ago}", timeAgo(stats.lastCommitAt, now, lang)) : " ";
  // The link is named by its own text: the project name, then this summary for screen readers.
  const summary = stats ? p.link.replace("{commits}", String(stats.commits)) : null;
  return (
    <Link className={s.card} href={`/${lang}/drops/${meta.drop}`} data-project={meta.id} data-cursor="viewDrop">
      <p className={s.strip}>
        <span>
          {name}
          {stale && stats && <b className={s.tag}>{p.cached}</b>}
        </span>
        <span className={s.repo} aria-hidden="true">
          {meta.repo}
        </span>
      </p>
      {summary && <span className={s.sr}>{summary}</span>}
      <div className={s.body} aria-hidden="true">
        <div className={s.top}>
          <span className={s.big}>{stats?.commits ?? "—"}</span>
          <span className={s.meta}>
            <span className={s.k}>{p.commits}</span>
            {active ? <span className={s.live}>{p.active}</span> : <span className={s.k}>{last}</span>}
          </span>
          <span className={s.lines}>
            <span className={s.add}>+{stats ? compactLines(stats.additions) : "—"}</span>
            <span className={s.del}>−{stats ? compactLines(stats.deletions) : "—"}</span>
          </span>
        </div>
        <div className={s.mid}>
          <div className={s.heatWrap}>
            <div className={s.heat} data-offline={offline || undefined}>
              {Array.from({ length: DAYS }, (_, i) => (
                <i key={i} data-cell style={{ background: HEAT[stats?.days[i]?.level ?? 0] }} />
              ))}
            </div>
            {offline && <span className={s.offline}>{p.offline}</span>}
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
    </Link>
  );
}
