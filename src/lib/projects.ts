import type { Locale } from "@/i18n/config";
import type { ProjectStats } from "./api";

/** Public repositories keyed to the drop where their activity is shown. */
export const PROJECTS = [
  {
    id: "nexus-soft",
    name: "Nexus Soft",
    repo: "dbnexus69/nexus_soft",
    drop: "nexus-soft",
  },
  {
    id: "anderp",
    name: "andERP",
    repo: "bmunoz-dev/andERP",
    drop: "anderp",
  },
  {
    id: "portfolio",
    name: { es: "Portafolio", en: "Portfolio" },
    repo: "bmunoz-dev/portfolio",
    drop: "portfolio",
  },
  {
    id: "portfolio-api",
    name: "Portfolio API",
    repo: "bmunoz-dev/portfolio-api",
    drop: "portfolio",
  },
] as const;

export type ProjectMeta = (typeof PROJECTS)[number];

export const projectsForDrop = (slug: string) => PROJECTS.filter((project) => project.drop === slug);

export const projectName = (p: ProjectMeta, lang: Locale): string => (typeof p.name === "string" ? p.name : p.name[lang]);

export const AREAS = ["code", "tests", "docs", "styles", "config"] as const;
export type AreaKey = (typeof AREAS)[number];

/** Share of added lines per area, in whole percents; null when nothing is counted yet. */
export function areaShares(areas: ProjectStats["areas"]): Record<AreaKey, number> | null {
  const total = AREAS.reduce((s, a) => s + areas[a], 0);
  if (total === 0) return null;
  return Object.fromEntries(AREAS.map((a) => [a, Math.round((areas[a] / total) * 100)])) as Record<AreaKey, number>;
}

/** The first `n` languages with their share of the lines in all languages. */
export function topLanguages(languages: ProjectStats["languages"], n = 4): { ext: string; pct: number }[] {
  const total = languages.reduce((s, l) => s + l.lines, 0);
  if (total === 0) return [];
  return languages.slice(0, n).map((l) => ({ ext: l.ext, pct: Math.round((l.lines / total) * 100) }));
}

/** Lines of tests per line of code, two decimals; null without code. */
export function testsRatio(areas: ProjectStats["areas"]): string | null {
  return areas.code > 0 ? (areas.tests / areas.code).toFixed(2) : null;
}

const ACTIVE_MS = 3 * 86_400_000;

export function isActive(lastCommitAt: string | null, now: Date): boolean {
  return lastCommitAt !== null && now.getTime() - Date.parse(lastCommitAt) < ACTIVE_MS;
}

/** "3 h ago", "yesterday", "7 days ago" in the page's language. */
export function timeAgo(iso: string, now: Date, lang: Locale): string {
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: "auto" });
  const hours = (now.getTime() - Date.parse(iso)) / 3_600_000;
  if (hours < 24) return rtf.format(-Math.max(1, Math.round(hours)), "hour");
  return rtf.format(-Math.round(hours / 24), "day");
}

/** 950, 1.2k, 106.9k */
export function compactLines(n: number): string {
  return n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n);
}
