// Pure logic of the work snapshot (`pnpm work-stats`). Nothing here reads files or the network.
// The file rules copy portfolio-api/src/activity/projects/classify.ts, plus `.xml` as code (Odoo views).

export const AREAS = ["code", "tests", "docs", "styles", "config"];

/** Agent tooling, generated snapshots, lockfiles and build output say nothing about the work. */
const IGNORED = [
  /^\.(agents|claude|specify|cursor)\//,
  /(^|\/)drizzle\/meta\//,
  /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/,
  /(^|\/)(dist|build|\.next|out)\//,
];

/** @returns {"code"|"tests"|"docs"|"styles"|"config"|null} */
export function classifyFile(path) {
  if (IGNORED.some((re) => re.test(path))) return null;
  if (/\.(spec|test|e2e)\.[cm]?[jt]sx?$/.test(path) || /(^|\/)(tests?|e2e|__tests__)\//.test(path)) return "tests";
  if (/\.(mdx?|txt)$/i.test(path) || /(^|\/)docs\//.test(path)) return "docs";
  if (/\.(css|scss)$/.test(path)) return "styles";
  if (/\.([cm]?[jt]sx?|sql|py|prisma|xml)$/.test(path)) return "code";
  return "config";
}

const LANG_ALIASES = { mjs: "js", cjs: "js", jsx: "js", mts: "ts", cts: "ts", mdx: "md", yaml: "yml", scss: "css" };
const LANGS = new Set(["ts", "tsx", "js", "sql", "py", "prisma", "css", "md", "json", "yml", "html", "xml"]);

/** @returns {string|null} */
export function fileLanguage(path) {
  const ext = /\.([a-z0-9]+)$/i.exec(path)?.[1]?.toLowerCase();
  if (!ext) return null;
  const lang = LANG_ALIASES[ext] ?? ext;
  return LANGS.has(lang) ? lang : null;
}

const bogota = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" });

/** The day of an ISO instant in Bogota, as YYYY-MM-DD. */
export const bogotaDate = (iso) => bogota.format(new Date(iso));

/**
 * One area's numbers for content/work-stats.json: counts and lines only, never a sha, message, path or repo name.
 * @param {string} id
 * @param {{ repos: number, prs: number, commits: { sha: string, at: string, files: { path: string, additions: number, deletions: number }[] }[] }} input
 */
export function aggregateGroup(id, { repos, prs, commits }) {
  const areas = Object.fromEntries(AREAS.map((a) => [a, 0]));
  const langs = new Map();
  const days = new Map();
  let additions = 0;
  let deletions = 0;
  for (const c of commits) {
    const day = bogotaDate(c.at);
    days.set(day, (days.get(day) ?? 0) + 1);
    for (const f of c.files) {
      const area = classifyFile(f.path);
      if (area === null) continue;
      additions += f.additions;
      deletions += f.deletions;
      areas[area] += f.additions;
      const lang = fileLanguage(f.path);
      if (lang) langs.set(lang, (langs.get(lang) ?? 0) + f.additions);
    }
  }
  return {
    id,
    repos,
    prs,
    commits: commits.length,
    additions,
    deletions,
    days: [...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count })),
    areas,
    languages: [...langs]
      .filter(([, lines]) => lines > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([ext, lines]) => ({ ext, lines })),
  };
}

/** The terms that appear in `text`, ignoring case; empty terms are skipped. */
export function findDenied(text, terms) {
  const hay = text.toLowerCase();
  return terms.filter((t) => t.trim() !== "" && hay.includes(t.trim().toLowerCase()));
}
