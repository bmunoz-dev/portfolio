// Snapshots my commits at work into content/work-stats.json: counts and lines only.
// Usage: GH_TOKEN=$(gh auth token -u <company account>) pnpm work-stats
// The repos come from scripts/work-stats.local.json (git-ignored: the repo is public). Their names, the shas and the
// commit messages never leave this process: not in the JSON, not in the terminal.
// An area is counted one of two ways, as its entry in the config says:
//   - a list of repos: the commits of my pull requests there, through the GitHub API (needs GH_TOKEN);
//   - { "git": "<local clone>", "emails": ["<email>", ...] }: the commits written with those emails in a clone, for
//     work pushed straight to its branch. Its pull requests are the "Merge pull request" merges that bring in commits
//     written with them, whoever merged them.
// Each area counts the period of its job in content/es/work.json.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  aggregateGroup,
  collectGroup,
  findDenied,
  gitLogCommits,
  nextLink,
  ownPullRequests,
  parseConfig,
  periodBounds,
  snapshotProblem,
} from "./lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const configFile = join(root, "scripts", "work-stats.local.json");
const denyFile = join(root, "scripts", "work-stats.denylist.local.txt");
const outFile = join(root, "content", "work-stats.json");

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!existsSync(configFile)) {
  fail(
    `Missing ${configFile} (git-ignored). Create it with:\n` +
      JSON.stringify(
        {
          author: "<login>",
          owner: "<org>",
          groups: { identity: ["<repo>", "<repo>"], erp: ["<repo>"], itea: { git: "<local clone>", emails: ["<email>"] } },
        },
        null,
        2,
      ),
  );
}
let config;
try {
  config = parseConfig(readFileSync(configFile, "utf8"));
} catch (e) {
  fail(e.message);
}
// The areas, each with the period of its job: the text the page shows, so the totals match its calendar once closed.
const work = JSON.parse(readFileSync(join(root, "content", "es", "work.json"), "utf8"));
const areas = work.jobs.flatMap((job) => job.groups.map((g) => ({ id: g.id, period: periodBounds(job) })));
const isLocal = (source) => source !== null && typeof source === "object" && !Array.isArray(source);
for (const { id } of areas) {
  const source = config.groups?.[id];
  if (isLocal(source)) {
    if (typeof source.git !== "string" || !existsSync(source.git)) fail(`work-stats.local.json: groups.${id}.git is not a local clone`);
    if (!Array.isArray(source.emails) || source.emails.length === 0) fail(`work-stats.local.json: groups.${id}.emails needs at least one email`);
  } else if (!Array.isArray(source) || source.length === 0) {
    fail(`work-stats.local.json: groups.${id} needs at least one repo, or a local clone`);
  }
}
const remote = areas.filter(({ id }) => !isLocal(config.groups[id]));
if (remote.length > 0 && (!config.author || !config.owner)) fail("work-stats.local.json: author and owner are required");
const token = process.env.GH_TOKEN;
if (remote.length > 0 && !token) fail("GH_TOKEN is missing. Run: GH_TOKEN=$(gh auth token -u <company account>) pnpm work-stats");

/** An area counted in a local clone: its commits with my emails, and the pull requests that bring them in. */
function collectLocal({ git, emails }) {
  const run = (args) => execFileSync("git", ["-C", git, ...args], { encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
  const commits = gitLogCommits(run(["log", "--no-merges", "--format=%x1e%H%x09%aI%x09%ae", "--numstat"]), emails);
  const merges = run(["log", "--merges", "--format=%H%x09%s"])
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      const [sha, subject = ""] = line.split("\t");
      // The emails of the commits the merge brings in: on its second parent and not yet on its first.
      const authors = subject.startsWith("Merge pull request #") ? run(["log", "--format=%ae", `${sha}^1..${sha}^2`]).split("\n").filter(Boolean) : [];
      return { subject, authors };
    });
  const prs = ownPullRequests(merges, emails);
  return { repos: 1, prs, commits, warnings: [] };
}

/** GET on the GitHub REST API; a listing comes back with all its pages joined. */
async function gh(path) {
  let url = `https://api.github.com/${path}`;
  let all = null;
  while (url) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    });
    if (!res.ok) {
      const rateLimited =
        (res.status === 403 || res.status === 429) &&
        (res.headers.get("x-ratelimit-remaining") === "0" || res.headers.has("retry-after"));
      throw Object.assign(new Error(res.statusText), { status: res.status, rateLimited });
    }
    const body = await res.json();
    if (!Array.isArray(body)) return body;
    all = (all ?? []).concat(body);
    url = nextLink(res.headers.get("link"));
  }
  return all;
}

const groups = [];
const warnings = [];
try {
  for (const { id, period } of areas) {
    const source = config.groups[id];
    const collected = isLocal(source)
      ? collectLocal(source)
      : await collectGroup(gh, config.owner, source, config.author, { until: period.to });
    warnings.push(...collected.warnings.map((w) => `${id}: ${w}`));
    groups.push(aggregateGroup(id, collected, period));
  }
} catch (e) {
  fail(`Nothing written: ${e.message}`);
}

const previous = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : null;
const problem = snapshotProblem(groups, previous);
if (problem) fail(`Nothing written: ${problem}`);

const out = { generatedAt: new Date().toISOString(), groups };
const json = `${JSON.stringify(out, null, 2)}\n`;
const extra = existsSync(denyFile) ? readFileSync(denyFile, "utf8").split("\n") : [];
const terms = [
  config.owner ?? "",
  config.author ?? "",
  ...areas.flatMap(({ id }) => (isLocal(config.groups[id]) ? config.groups[id].emails : config.groups[id])),
  ...extra,
];
if (findDenied(json, terms).length > 0) fail("Nothing written: the snapshot contains a denied name.");

writeFileSync(outFile, json);
for (const g of groups) console.log(`${g.id}: ${g.repos} repos · ${g.prs} PRs · ${g.commits} commits`);
for (const w of warnings) console.warn(`warning: ${w}`);
console.log(`Wrote content/work-stats.json (${out.generatedAt})`);
