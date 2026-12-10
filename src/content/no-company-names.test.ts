import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { findDenied } from "../../scripts/work-stats/lib.mjs";

// The repo is public. The names that must never appear in it (the company's org, repos, clients, products and the
// work login) live in a git-ignored file, one per line. Without that file this guard is skipped: it runs only on
// the machine that has the list, so the list itself is never published.
const root = process.cwd();
const listFile = path.join(root, "scripts", "work-stats.denylist.local.txt");
const terms = fs.existsSync(listFile)
  ? fs
      .readFileSync(listFile, "utf8")
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean)
  : [];

const TEXT = /\.(json|mdx?|txt|tsx?|astro|mjs|cjs|js|css|html|ya?ml)$/i;
const SKIP_DIRS = new Set(["node_modules", ".git"]);

function files(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) return SKIP_DIRS.has(e.name) ? [] : files(full);
    return TEXT.test(e.name) && !e.name.includes(".local.") ? [full] : [];
  });
}

const roots = ["content", "docs", "scripts", "src", "e2e", "public", "dist/client", "dist-fixtures/client"].map((d) => path.join(root, d));

describe.skipIf(terms.length === 0)("no company names in the public repo", () => {
  it("finds none of the denied names in content, docs, code or the built HTML", () => {
    const hits = roots
      .flatMap(files)
      .flatMap((f) => findDenied(fs.readFileSync(f, "utf8"), terms).map((t: string) => `${path.relative(root, f)}: ${t}`));
    expect(hits).toEqual([]);
  });
});
