"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getProjectActivity, type ProjectActivity, type ProjectStats } from "@/lib/api";
import { isActive, type ProjectMeta, projectName, timeAgo } from "@/lib/projects";
import s from "./ProjectsPanel.module.css";
import { StatsBody } from "./StatsBody";
import { useSystemStatus } from "./StatusProvider";

const DAYS = 112;
export const activityAnchor = "github-activity";

type View = { kind: "idle" } | { kind: "ready"; data: ProjectActivity } | { kind: "offline" };

type Labels = Dictionary["projects"];

/** Fetch the shared activity feed when the reader reaches this case's repositories. */
export function ProjectsPanel({ projects, labels, lang }: {
  projects: readonly ProjectMeta[];
  labels: Labels;
  lang: Locale;
}) {
  const ref = useRef<HTMLElement>(null);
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
  const offline = view.kind === "offline";
  return (
    <section ref={ref} className={s.activity} aria-labelledby={activityAnchor}>
      <h2 id={activityAnchor}>{labels.panelLabel}</h2>
      <p className={s.notice} role="status">{offline ? labels.offline : null}</p>
      {projects.map((meta) => {
        const stats = data?.projects.find((project) => project.id === meta.id) ?? null;
        return (
          <ProjectCard
            key={meta.id}
            meta={meta}
            stats={stats}
            stale={data?.stale ?? false}
            missing={data !== null && stats === null}
            now={now}
            labels={labels}
            lang={lang}
            showName={projects.length > 1}
          />
        );
      })}
    </section>
  );
}

type CardProps = {
  meta: ProjectMeta;
  stats: ProjectStats | null;
  stale: boolean;
  missing: boolean;
  now: Date | null;
  labels: Labels;
  lang: Locale;
  showName: boolean;
};

function ProjectCard({ meta, stats, stale, missing, now, labels: p, lang, showName }: CardProps) {
  const active = !stale && stats && now ? isActive(stats.lastCommitAt, now) : false;
  const last = stats?.lastCommitAt && now ? p.last.replace("{ago}", timeAgo(stats.lastCommitAt, now, lang)) : null;
  const state = missing ? p.missing : active ? p.active : last;
  const calendar = { mode: "day" as const, rows: 7, cells: Array.from({ length: DAYS }, (_, i) => stats?.days[i]?.level ?? 0) };
  const fmt = new Intl.NumberFormat(lang);
  const summary = stats
    ? p.summary.replace("{commits}", fmt.format(stats.commits)) + " " + p.linesSummary
      .replace("{added}", fmt.format(stats.additions))
      .replace("{removed}", fmt.format(stats.deletions))
    : null;
  return (
    <article className={s.repo} data-project={meta.id}>
      <header className={s.repoHead}>
        <div>
          <h3>{showName ? projectName(meta, lang) : meta.repo}</h3>
          {showName && <span className={s.k}>{meta.repo}</span>}
        </div>
        {stats && stale && <span className={s.cached}>{p.cached}</span>}
      </header>
      <p className={s.repoState}>{state}</p>
      {summary && <p className="visually-hidden">{summary}</p>}
      <StatsBody
        big={stats ? fmt.format(stats.commits) : "—"}
        label={p.commits}
        additions={stats?.additions ?? null}
        deletions={stats?.deletions ?? null}
        calendar={calendar}
        areas={stats?.areas ?? null}
        languages={stats?.languages ?? []}
        p={p}
      />
    </article>
  );
}
