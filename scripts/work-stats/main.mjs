// Snapshots my commits at work into content/work-stats.json: counts and lines only.
// Usage: GH_TOKEN=$(gh auth token -u <company account>) pnpm work-stats
// The repos come from scripts/work-stats.local.json (git-ignored: the repo is public). Their names, the shas and the
// commit messages never leave this process: not in the JSON, not in the terminal.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { aggregateGroup, collectGroup, findDenied, nextLink, parseConfig, periodBounds, snapshotProblem } from "./lib.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const configFile = join(root, "scripts", "work-stats.local.json");
const denyFile = join(root, "scripts", "work-stats.denylist.local.txt");
const outFile = join(root, "content", "work-stats.json");
const GROUPS = ["identity", "erp"];

function fail(message) {
  console.error(message);
  process.exit(1);
}

const token = process.env.GH_TOKEN;
if (!token) fail("GH_TOKEN is missing. Run: GH_TOKEN=$(gh auth token -u <company account>) pnpm work-stats");

if (!existsSync(configFile)) {
  fail(
    `Missing ${configFile} (git-ignored). Create it with:\n` +
      JSON.stringify({ author: "<login>", owner: "<org>", groups: { identity: ["<repo>", "<repo>"], erp: ["<repo>"] } }, null, 2),
  );
}
let config;
try {
  config = parseConfig(readFileSync(configFile, "utf8"));
} catch (e) {
  fail(e.message);
}
for (const id of GROUPS) {
  if (!Array.isArray(config.groups?.[id]) || config.groups[id].length === 0) fail(`work-stats.local.json: groups.${id} needs at least one repo`);
}
if (!config.author || !config.owner) fail("work-stats.local.json: author and owner are required");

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

// The period comes from the text the page shows, so the totals match its calendar once the period is closed.
const period = periodBounds(JSON.parse(readFileSync(join(root, "content", "es", "work.json"), "utf8")));

const groups = [];
const warnings = [];
try {
  for (const id of GROUPS) {
    const collected = await collectGroup(gh, config.owner, config.groups[id], config.author, { until: period.to });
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
const terms = [config.owner, config.author, ...GROUPS.flatMap((id) => config.groups[id]), ...extra];
if (findDenied(json, terms).length > 0) fail("Nothing written: the snapshot contains a denied name.");

writeFileSync(outFile, json);
for (const g of groups) console.log(`${g.id}: ${g.repos} repos · ${g.prs} PRs · ${g.commits} commits`);
for (const w of warnings) console.warn(`warning: ${w}`);
console.log(`Wrote content/work-stats.json (${out.generatedAt})`);
