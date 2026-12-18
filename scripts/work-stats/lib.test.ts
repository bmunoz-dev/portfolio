import { describe, expect, it } from "vitest";
import {
  aggregateGroup,
  bogotaDate,
  classifyFile,
  collectGroup,
  fileLanguage,
  findDenied,
  gitLogCommits,
  nextLink,
  ownPullRequests,
  parseConfig,
  periodBounds,
  snapshotProblem,
} from "./lib.mjs";

describe("classifyFile", () => {
  it.each([
    ["backend/src/sales/sales.service.ts", "code"],
    ["frontend/src/App.tsx", "code"],
    ["backend/prisma/migrations/1/migration.sql", "code"],
    ["addons/x/models/order.py", "code"],
    ["apps/api/src/x.spec.ts", "tests"],
    ["src/lib/api.test.ts", "tests"],
    ["e2e/hero.spec.ts", "tests"],
    ["apps/api/test/orgs.ts", "tests"],
    ["addons/x/tests/test_order.py", "tests"],
    ["docs/specs/069.md", "docs"],
    ["README.md", "docs"],
    ["content/drops/es/anderp.mdx", "docs"],
    ["src/styles/tokens.css", "styles"],
    ["package.json", "config"],
    [".github/workflows/ci.yml", "config"],
  ])("%s → %s", (path, area) => {
    expect(classifyFile(path)).toBe(area);
  });

  it.each([
    ".agents/skills/x/SKILL.md",
    ".claude/skills/y/run.py",
    ".specify/memory/c.md",
    "apps/api/drizzle/meta/0001_snapshot.json",
    "pnpm-lock.yaml",
    "web/package-lock.json",
    "dist/main.js",
    "frontend/build/app.js",
    ".next/server/page.js",
  ])("ignores %s", (path) => {
    expect(classifyFile(path)).toBeNull();
  });

  it("counts Odoo views as code", () => {
    expect(classifyFile("addons/x/views/form.xml")).toBe("code");
    expect(fileLanguage("addons/x/views/form.xml")).toBe("xml");
  });
});

describe("fileLanguage", () => {
  it.each([
    ["a/b.tsx", "tsx"],
    ["a/b.mjs", "js"],
    ["a/b.jsx", "js"],
    ["a/b.mdx", "md"],
    ["a/b.yaml", "yml"],
    ["a/b.py", "py"],
    ["Dockerfile", null],
    ["a/b.lock", null],
  ])("%s → %s", (path, lang) => {
    expect(fileLanguage(path)).toBe(lang);
  });
});

describe("bogotaDate", () => {
  it("dates a commit in Bogota", () => {
    expect(bogotaDate("2026-10-01T03:00:00Z")).toBe("2026-09-30");
    expect(bogotaDate("2026-10-01T15:00:00Z")).toBe("2026-10-01");
  });
});

describe("aggregateGroup", () => {
  it("aggregates a group", () => {
    const g = aggregateGroup("identity", {
      repos: 3,
      prs: 2,
      commits: [
        {
          sha: "a",
          at: "2026-10-01T15:00:00Z",
          files: [
            { path: "src/a.ts", additions: 10, deletions: 2 },
            { path: "src/a.spec.ts", additions: 5, deletions: 0 },
            { path: "pnpm-lock.yaml", additions: 900, deletions: 900 },
          ],
        },
        { sha: "b", at: "2026-10-01T16:00:00Z", files: [{ path: "README.md", additions: 3, deletions: 1 }] },
      ],
    });
    expect(g).toEqual({
      id: "identity",
      repos: 3,
      prs: 2,
      commits: 2,
      additions: 18,
      deletions: 3,
      days: [{ date: "2026-10-01", count: 2 }],
      areas: { code: 10, tests: 5, docs: 3, styles: 0, config: 0 },
      languages: [
        { ext: "ts", lines: 15 },
        { ext: "md", lines: 3 },
      ],
    });
  });

  it("sorts days by date and keeps at most six languages", () => {
    const exts = ["ts", "py", "md", "css", "json", "yml", "html"];
    const g = aggregateGroup("erp", {
      repos: 1,
      prs: 1,
      commits: [
        { sha: "x", at: "2026-10-05T15:00:00Z", files: exts.map((e, i) => ({ path: `f.${e}`, additions: 10 - i, deletions: 0 })) },
        { sha: "y", at: "2026-10-02T15:00:00Z", files: [] },
      ],
    });
    expect(g.days).toEqual([
      { date: "2026-10-02", count: 1 },
      { date: "2026-10-05", count: 1 },
    ]);
    expect(g.languages.map((l: { ext: string }) => l.ext)).toEqual(["ts", "py", "md", "css", "json", "yml"]);
  });

  it("output has only the allowed keys", () => {
    const g = aggregateGroup("erp", { repos: 1, prs: 0, commits: [] });
    expect(Object.keys(g).sort()).toEqual([
      "additions",
      "areas",
      "commits",
      "days",
      "deletions",
      "id",
      "languages",
      "prs",
      "repos",
    ]);
    expect(g.days).toEqual([]);
  });
});

describe("findDenied", () => {
  it("finds denied terms case-insensitively", () => {
    expect(findDenied("Hello ACME world", ["acme", "", "zeta"])).toEqual(["acme"]);
  });
});

describe("nextLink", () => {
  it("parses the next page", () => {
    expect(
      nextLink('<https://api.github.com/x?page=2>; rel="next", <https://api.github.com/x?page=5>; rel="last"'),
    ).toBe("https://api.github.com/x?page=2");
    expect(nextLink('<https://api.github.com/x?page=1>; rel="prev"')).toBeNull();
    expect(nextLink(null)).toBeNull();
  });
});

type Commit = { sha: string; author: { login: string } | null; parents: { sha: string }[]; commit: { author: { date: string } } };
const pc = (sha: string, login: string | null, parents = 1): Commit => ({
  sha,
  author: login ? { login } : null,
  parents: Array.from({ length: parents }, (_, i) => ({ sha: `${sha}p${i}` })),
  commit: { author: { date: "2026-10-01T15:00:00Z" } },
});

const routes: Record<string, unknown> = {
  "repos/org/r1/pulls?state=all&per_page=100": [
    { number: 1, user: { login: "me" } },
    { number: 2, user: { login: "me" } },
    { number: 3, user: { login: "other" } },
  ],
  "repos/org/r1/pulls/1/commits?per_page=100": [pc("a", "me"), pc("m", "me", 2), pc("x", "other"), pc("n", null)],
  "repos/org/r1/pulls/2/commits?per_page=100": [pc("a", "me"), pc("b", "me")],
  "repos/org/r1/pulls/3/commits?per_page=100": [pc("z", "other")],
  "repos/org/r2/pulls?state=all&per_page=100": [{ number: 9, user: { login: "other" } }],
};
const fakeGh = async (path: string) => {
  const files = /^repos\/org\/r1\/commits\/(\w+)\?per_page=100&page=(\d+)$/.exec(path);
  if (files) return { files: files[2] === "1" ? [{ filename: `src/${files[1]}.ts`, additions: 3, deletions: 1 }] : [] };
  if (path in routes) return routes[path];
  throw Object.assign(new Error(`unexpected ${path}`), { status: 500 });
};

describe("collectGroup", () => {
  it("collects authored, non-merge commits once", async () => {
    const out = await collectGroup(fakeGh, "org", ["r1", "r2"], "me");
    expect(out.prs).toBe(2);
    expect(out.repos).toBe(1);
    expect(out.commits.map((c: { sha: string }) => c.sha).sort()).toEqual(["a", "b"]);
    expect(out.commits[0]).toEqual({
      sha: expect.any(String),
      at: "2026-10-01T15:00:00Z",
      files: [{ path: expect.stringMatching(/^src\/\w\.ts$/), additions: 3, deletions: 1 }],
    });
  });

  it("matches the author login ignoring case", async () => {
    const out = await collectGroup(fakeGh, "org", ["r1"], "ME");
    expect(out.prs).toBe(2);
  });

  it.each([401, 403, 404])("fails loudly, without the repo name, when the token cannot see a repo (%s)", async (status) => {
    const gh = async () => {
      throw Object.assign(new Error("Not Found"), { status });
    };
    const err = await collectGroup(gh, "org", ["secret-repo"], "me").catch((e: Error) => e);
    expect(err).toBeInstanceOf(Error);
    expect((err as Error).message).toMatch(/not visible with this token/);
    expect((err as Error).message).not.toContain("secret-repo");
  });
});

describe("parseConfig", () => {
  it("reads a valid config", () => {
    expect(parseConfig('{"author":"me","owner":"org","groups":{"identity":["a"],"erp":["b"]}}')).toEqual({
      author: "me",
      owner: "org",
      groups: { identity: ["a"], erp: ["b"] },
    });
  });

  it("never echoes the file when it is not valid JSON", () => {
    const err = (() => {
      try {
        parseConfig('{"owner":"secret-org","groups":{"erp":["secret-repo",]}}');
      } catch (e) {
        return e as Error;
      }
    })();
    expect(err?.message).toBe("work-stats.local.json is not valid JSON");
    expect(String(err?.stack)).not.toContain("secret");
  });
});

describe("snapshotProblem", () => {
  const g = (id: string, commits: number, prs = 5) => ({ id, commits, prs });

  it("accepts a first snapshot with commits in every area", () => {
    expect(snapshotProblem([g("identity", 53), g("erp", 22)], null)).toBeNull();
  });

  it("refuses an area with no commits (a wrong author or token)", () => {
    expect(snapshotProblem([g("identity", 53), g("erp", 0, 0)], null)).toMatch(/erp.*no commits/);
  });

  it("refuses fewer commits or PRs than the snapshot already saved", () => {
    const previous = { groups: [g("identity", 53, 19), g("erp", 22, 10)] };
    expect(snapshotProblem([g("identity", 53, 19), g("erp", 21, 10)], previous)).toMatch(/erp.*fewer/);
    expect(snapshotProblem([g("identity", 53, 18), g("erp", 22, 10)], previous)).toMatch(/identity.*fewer/);
    expect(snapshotProblem([g("identity", 60, 20), g("erp", 22, 10)], previous)).toBeNull();
  });
});

describe("collectGroup, past GitHub's page sizes", () => {
  const big = (n: number, from = 0) =>
    Array.from({ length: n }, (_, i) => ({ filename: `src/f${from + i}.ts`, additions: 1, deletions: 0 }));

  it("follows the pages of a commit's files", async () => {
    const gh = async (path: string) => {
      if (path.endsWith("pulls?state=all&per_page=100")) return [{ number: 1, user: { login: "me" }, created_at: "2026-10-01T00:00:00Z" }];
      if (path.endsWith("pulls/1/commits?per_page=100")) return [pc("a", "me")];
      if (path.endsWith("commits/a?per_page=100&page=1")) return { files: big(100) };
      if (path.endsWith("commits/a?per_page=100&page=2")) return { files: big(100, 100) };
      if (path.endsWith("commits/a?per_page=100&page=3")) return { files: big(30, 200) };
      throw Object.assign(new Error(`unexpected ${path}`), { status: 500 });
    };
    const out = await collectGroup(gh, "org", ["r1"], "me");
    expect(out.commits[0].files).toHaveLength(230);
  });

  it("warns, without the repo name, when a PR hits the 250 commits GitHub lists", async () => {
    const gh = async (path: string) => {
      if (path.endsWith("pulls?state=all&per_page=100")) return [{ number: 1, user: { login: "me" }, created_at: "2026-10-01T00:00:00Z" }];
      if (path.endsWith("pulls/1/commits?per_page=100")) return Array.from({ length: 250 }, (_, i) => pc(`c${i}`, "me"));
      if (path.includes("/commits/c")) return { files: [] };
      throw Object.assign(new Error(`unexpected ${path}`), { status: 500 });
    };
    const out = await collectGroup(gh, "org", ["secret-repo"], "me");
    expect(out.warnings).toHaveLength(1);
    expect(out.warnings[0]).toMatch(/250/);
    expect(out.warnings[0]).not.toContain("secret-repo");
  });

  it("names a rate limit as a rate limit, not as a hidden repo", async () => {
    const gh = async () => {
      throw Object.assign(new Error("Forbidden"), { status: 403, rateLimited: true });
    };
    await expect(collectGroup(gh, "org", ["r1"], "me")).rejects.toThrow(/rate limit/);
  });

  it("leaves out PRs opened after the period's end", async () => {
    const gh = async (path: string) => {
      if (path.endsWith("pulls?state=all&per_page=100"))
        return [
          { number: 1, user: { login: "me" }, created_at: "2028-03-31T23:00:00Z" },
          { number: 2, user: { login: "me" }, created_at: "2028-04-02T15:00:00Z" },
        ];
      if (path.endsWith("pulls/1/commits?per_page=100")) return [pc("a", "me")];
      if (path.includes("commits/a?")) return { files: [] };
      throw Object.assign(new Error(`unexpected ${path}`), { status: 500 });
    };
    // 2028-03-31T23:00Z is still March 31 in Bogota; April 2 is past the end.
    const out = await collectGroup(gh, "org", ["r1"], "me", { until: "2028-03-31" });
    expect(out.prs).toBe(1);
  });
});

describe("aggregateGroup within a period", () => {
  it("counts only the commits whose Bogota day falls in the period", () => {
    const c = (sha: string, at: string) => ({ sha, at, files: [{ path: "a.ts", additions: 1, deletions: 0 }] });
    const g = aggregateGroup(
      "erp",
      { repos: 1, prs: 1, commits: [c("a", "2028-03-31T23:00:00Z"), c("b", "2028-04-01T15:00:00Z"), c("z", "2026-06-30T15:00:00Z")] },
      { from: "2026-07-01", to: "2028-03-31" },
    );
    expect(g.commits).toBe(1);
    expect(g.additions).toBe(1);
    expect(g.days).toEqual([{ date: "2028-03-31", count: 1 }]);
  });
});

describe("periodBounds", () => {
  it("turns work.json's months into the days the snapshot counts", () => {
    expect(periodBounds({ start: "2026-07", end: null })).toEqual({ from: "2026-07-01", to: null });
    expect(periodBounds({ start: "2026-07", end: "2028-02" })).toEqual({ from: "2026-07-01", to: "2028-02-29" });
  });
});

describe("ownPullRequests", () => {
  const emails = ["Me@Example.com"];

  it("counts a pull request that brings in my commits, whoever merged it", () => {
    const merges = [{ subject: "Merge pull request #1 from org/my-branch", authors: ["me@example.com", "me@example.com"] }];
    expect(ownPullRequests(merges, emails)).toBe(1);
  });

  it("skips pull requests with none of my commits, and merges that are not pull requests", () => {
    const merges = [
      { subject: "Merge pull request #2 from org/their-branch", authors: ["someone@else.com"] },
      { subject: "Merge branch 'my-branch'", authors: ["me@example.com"] },
      { subject: "Merge pull request #3 from org/empty", authors: [] },
    ];
    expect(ownPullRequests(merges, emails)).toBe(0);
  });
});

describe("gitLogCommits", () => {
  // The output of `git log --no-merges --format=%x1e%H%x09%aI%x09%ae --numstat`.
  const log = [
    "\x1eaaa\t2026-05-21T16:38:35-05:00\tMe@Example.com",
    "",
    "12\t3\tbackend/src/index.js",
    "-\t-\tfrontend/public/logo.png",
    "4\t4\tfrontend/src/{old => new}/Sales.tsx",
    "\x1ebbb\t2026-05-22T09:00:00-05:00\tsomeone@else.com",
    "",
    "50\t0\tbackend/src/x.js",
    "\x1eccc\t2026-05-23T09:00:00-05:00\tother@me.dev",
    "",
    "1\t0\tdocs/a.md => docs/b.md",
    "",
  ].join("\n");

  it("keeps the commits of the given emails, ignoring case, with their files' lines", () => {
    const commits = gitLogCommits(log, ["me@example.com", "other@me.dev"]);
    expect(commits.map((c) => c.sha)).toEqual(["aaa", "ccc"]);
    expect(commits[0].at).toBe("2026-05-21T16:38:35-05:00");
    expect(commits[0].files).toEqual([
      { path: "backend/src/index.js", additions: 12, deletions: 3 },
      { path: "frontend/public/logo.png", additions: 0, deletions: 0 },
      { path: "frontend/src/new/Sales.tsx", additions: 4, deletions: 4 },
    ]);
    // A rename counts under its new path.
    expect(commits[1].files).toEqual([{ path: "docs/b.md", additions: 1, deletions: 0 }]);
  });

  it("feeds aggregateGroup like the commits of pull requests", () => {
    const g = aggregateGroup("x", { repos: 1, prs: 0, commits: gitLogCommits(log, ["me@example.com"]) });
    expect(g.commits).toBe(1);
    expect(g.additions).toBe(16);
    expect(g.days).toEqual([{ date: "2026-05-21", count: 1 }]);
  });
});
