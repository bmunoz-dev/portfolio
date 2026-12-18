// Pure logic of the work snapshot (`pnpm work-stats`). Nothing here reads files or the network.
// The file rules copy portfolio-api/src/activity/projects/classify.ts, plus `.xml` as code (Odoo views).

export const AREAS = ["code", "tests", "docs", "styles", "config"];

/** Agent tooling, generated snapshots, lockfiles and build output say nothing about the work. */
const IGNORED = [
  /^\.(agents|claude|specify|cursor)\//,
  /(^|\/)drizzle\/meta\//,
  /(^|\/)(pnpm-lock\.yaml|package-lock\.json|yarn\.lock)$/,
  /(^|\/)(dist|dist-fixtures|build|\.astro|\.next|out)\//,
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
 * With a `range`, only the commits whose Bogota day falls in it count, so the totals match the calendar.
 * @param {string} id
 * @param {{ repos: number, prs: number, commits: { sha: string, at: string, files: { path: string, additions: number, deletions: number }[] }[] }} input
 * @param {{ from?: string | null, to?: string | null }} [range] days as YYYY-MM-DD, both ends included
 */
export function aggregateGroup(id, { repos, prs, commits: all }, range) {
  const from = range?.from ?? null;
  const to = range?.to ?? null;
  const inRange = (day) => (!from || day >= from) && (!to || day <= to);
  const commits = all.filter((c) => inRange(bogotaDate(c.at)));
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

/** A numstat path as it ends up: "a => b" and "x/{a => b}/y" are renames, counted under the new path. */
const renamedTo = (path) =>
  path.includes(" => ") ? path.replace(/\{[^{}]* => ([^{}]*)\}/g, "$1").replace(/^.* => /, "").replace(/\/{2,}/g, "/") : path;

/**
 * My commits in a local clone, for an area whose work went straight to its branch rather than through pull requests.
 * `text` is the output of `git log --no-merges --format=%x1e%H%x09%aI%x09%ae --numstat`; only the commits written
 * with one of `emails` (any case) are kept, in aggregateGroup's shape. A binary file counts no lines.
 * @param {string} text
 * @param {string[]} emails
 */
export function gitLogCommits(text, emails) {
  const mine = new Set(emails.map((e) => e.toLowerCase()));
  const commits = [];
  for (const block of text.split("\x1e").slice(1)) {
    const [head, ...lines] = block.split("\n");
    const [sha, at, email] = head.split("\t");
    if (!mine.has(email?.trim().toLowerCase())) continue;
    const files = [];
    for (const line of lines) {
      const m = /^(\d+|-)\t(\d+|-)\t(.+)$/.exec(line);
      if (!m) continue;
      files.push({ path: renamedTo(m[3]), additions: m[1] === "-" ? 0 : Number(m[1]), deletions: m[2] === "-" ? 0 : Number(m[2]) });
    }
    commits.push({ sha, at, files });
  }
  return commits;
}

/**
 * How many of a clone's merges are my pull requests: a "Merge pull request #" merge that brings in at least one commit
 * written with my emails, whoever merged it. Each merge comes with its subject and the emails of the commits it brings.
 */
export function ownPullRequests(merges, emails) {
  const mine = new Set(emails.map((e) => e.toLowerCase()));
  return merges.filter(
    ({ subject, authors }) => subject.startsWith("Merge pull request #") && authors.some((a) => mine.has(a.trim().toLowerCase())),
  ).length;
}

/** The terms that appear in `text`, ignoring case; empty terms are skipped. */
export function findDenied(text, terms) {
  const hay = text.toLowerCase();
  return terms.filter((t) => t.trim() !== "" && hay.includes(t.trim().toLowerCase()));
}

/** The `rel="next"` URL of a GitHub `Link` header, or null on the last page. */
export function nextLink(header) {
  if (!header) return null;
  for (const part of header.split(",")) {
    const m = /<([^>]+)>;\s*rel="next"/.exec(part);
    if (m) return m[1];
  }
  return null;
}

/** Runs `fn` over `items`, at most `limit` at a time, keeping their order. */
async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
}

const HIDDEN = new Set([401, 403, 404]);
/** GitHub lists at most this many commits of one PR, even across pages. */
const PR_COMMITS_CAP = 250;
const FILES_PAGE = 100;

/**
 * My commits in one area: every PR I opened in `repos` (any state), the commits in them that GitHub links to my
 * login and that are not merges, each sha once, with its files.
 * `gh(path)` returns a listing with all its pages joined, or one object; it throws an Error with `status` (and
 * `rateLimited` when GitHub said so) on failure. With `until`, PRs opened after that Bogota day are left out.
 * Errors and warnings never carry the repo name, so it cannot reach a log.
 */
export async function collectGroup(gh, owner, repos, author, options) {
  const until = options?.until ?? null;
  const me = author.toLowerCase();
  const mine = (login) => typeof login === "string" && login.toLowerCase() === me;
  const call = async (path) => {
    try {
      return await gh(path);
    } catch (e) {
      if (e?.rateLimited) throw new Error("GitHub rate limit reached; wait a few minutes and run it again");
      if (HIDDEN.has(e?.status)) throw new Error(`a repo is not visible with this token (${e.status}); use the company account's token`);
      throw new Error(`GitHub request failed (${e?.status ?? "network"})`);
    }
  };

  let prs = 0;
  let withPrs = 0;
  const commits = [];
  const warnings = [];
  for (const repo of repos) {
    const pulls = (await call(`repos/${owner}/${repo}/pulls?state=all&per_page=100`)).filter(
      (p) => mine(p.user?.login) && (!until || !p.created_at || bogotaDate(p.created_at) <= until),
    );
    if (pulls.length === 0) continue;
    withPrs++;
    prs += pulls.length;
    const seen = new Map();
    for (const pr of pulls) {
      const listed = await call(`repos/${owner}/${repo}/pulls/${pr.number}/commits?per_page=100`);
      if (listed.length >= PR_COMMITS_CAP) warnings.push(`a PR lists ${PR_COMMITS_CAP} commits, GitHub's cap: later ones are not counted`);
      for (const c of listed) {
        if (mine(c.author?.login) && c.parents.length === 1 && !seen.has(c.sha)) seen.set(c.sha, c.commit.author.date);
      }
    }
    const detailed = await pool([...seen], 4, async ([sha, at]) => {
      // A commit's files come in pages too; a full page means there may be another.
      const files = [];
      for (let page = 1; ; page++) {
        const { files: part = [] } = await call(`repos/${owner}/${repo}/commits/${sha}?per_page=${FILES_PAGE}&page=${page}`);
        files.push(...part);
        if (part.length < FILES_PAGE) break;
      }
      return { sha, at, files: files.map((f) => ({ path: f.filename, additions: f.additions, deletions: f.deletions })) };
    });
    commits.push(...detailed);
  }
  return { repos: withPrs, prs, commits, warnings };
}

/** The local config; a syntax error is reported without the file's text, which holds the real names. */
export function parseConfig(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error("work-stats.local.json is not valid JSON");
  }
}

/**
 * Why a new snapshot must not be written, or null. An area with no commits means a wrong author or token; fewer
 * commits or PRs than the saved snapshot means the run lost something, since history only grows.
 * @param {{ id: string, commits: number, prs: number }[]} groups
 * @param {{ groups: { id: string, commits: number, prs: number }[] } | null} previous
 */
export function snapshotProblem(groups, previous) {
  for (const g of groups) {
    if (g.commits === 0) return `${g.id} has no commits: check the author login and the token`;
    const before = previous?.groups.find((p) => p.id === g.id);
    if (before && (g.commits < before.commits || g.prs < before.prs)) {
      return `${g.id} has fewer commits or PRs than the saved snapshot (${g.commits}/${g.prs} < ${before.commits}/${before.prs})`;
    }
  }
  return null;
}

/** The days a snapshot counts, from work.json's months: its first day, and the end month's last day or none. */
export function periodBounds({ start, end }) {
  const from = `${start}-01`;
  if (!end) return { from, to: null };
  const [y, m] = end.split("-").map(Number);
  return { from, to: new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10) };
}
