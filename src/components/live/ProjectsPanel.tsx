"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getProjectActivity, type ProjectActivity, type ProjectStats } from "@/lib/api";
import { isActive, PROJECTS, type ProjectMeta, projectName, timeAgo } from "@/lib/projects";
import s from "./ProjectsPanel.module.css";
import { StatsBody } from "./StatsBody";
import { useSystemStatus } from "./StatusProvider";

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
      <StatsBody
        big={stats ? String(stats.commits) : "—"}
        label={p.commits}
        status={active ? <span className={s.live}>{p.active}</span> : <span className={s.k}>{last}</span>}
        additions={stats?.additions ?? null}
        deletions={stats?.deletions ?? null}
        calendar={{ mode: "day", rows: 7, cells: Array.from({ length: DAYS }, (_, i) => stats?.days[i]?.level ?? 0) }}
        offline={offline ? p.offline : undefined}
        areas={stats?.areas ?? null}
        languages={stats?.languages ?? []}
        p={p}
      />
    </Link>
  );
}
