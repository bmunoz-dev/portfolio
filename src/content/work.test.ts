import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { workSchema, workStatsSchema } from "./schemas";
import { getWork } from "./work";

const fixtures = path.join(process.cwd(), "e2e/fixtures/content");
const original = process.env.CONTENT_DIR;
afterEach(() => {
  if (original === undefined) delete process.env.CONTENT_DIR;
  else process.env.CONTENT_DIR = original;
});

const stats = () => JSON.parse(fs.readFileSync(path.join(fixtures, "work-stats.json"), "utf8"));

describe("getWork", () => {
  it("joins text and stats by id, in work.json order", () => {
    process.env.CONTENT_DIR = fixtures;
    for (const lang of ["es", "en"] as const) {
      const w = getWork(lang);
      expect(w.groups.map((g) => g.id)).toEqual(["identity", "erp"]);
      expect(w.groups[0].stats.commits).toBe(40);
      expect(w.groups[1].stats.languages[0]).toEqual({ ext: "py", lines: 1800 });
      expect(w.generatedAt).toBe("2026-12-08T15:00:00.000Z");
      expect(w.company).toBe("Home Power Colombia");
      expect(w.end).toBeNull();
    }
  });

  it("fails when an id has no pair", () => {
    process.env.CONTENT_DIR = path.join(__dirname, "__fixtures__/work-mismatch");
    expect(() => getWork("es")).toThrow(/billing|erp/);
  });

  it("reads the real content's text in both languages", () => {
    for (const lang of ["es", "en"]) {
      const raw = JSON.parse(fs.readFileSync(path.join(process.cwd(), "content", lang, "work.json"), "utf8"));
      expect(workSchema.safeParse(raw).success).toBe(true);
      expect(raw.groups.map((g: { id: string }) => g.id)).toEqual(["identity", "erp"]);
    }
  });
});

describe("workStatsSchema", () => {
  it("accepts the fixture", () => {
    expect(workStatsSchema.safeParse(stats()).success).toBe(true);
  });

  it("rejects a group with an extra key, like a repo name", () => {
    const s = stats();
    s.groups[0].repo = "x";
    expect(workStatsSchema.safeParse(s).success).toBe(false);
  });

  it("rejects an extra key at the top level", () => {
    expect(workStatsSchema.safeParse({ ...stats(), owner: "x" }).success).toBe(false);
  });
});

describe("workSchema", () => {
  it("takes months as YYYY-MM and end as null or a month", () => {
    const base = JSON.parse(fs.readFileSync(path.join(fixtures, "es/work.json"), "utf8"));
    expect(workSchema.safeParse({ ...base, end: "2028-03" }).success).toBe(true);
    expect(workSchema.safeParse({ ...base, start: "julio 2026" }).success).toBe(false);
    expect(workSchema.safeParse({ ...base, end: "2028-3" }).success).toBe(false);
  });
});
