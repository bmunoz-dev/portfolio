import fs from "node:fs";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { workFlowsSchema, workSchema, workScreensSchema, workStatsSchema } from "./schemas";
import { getWork, getWorkCase, getWorkFlows, getWorkScreens, workAreas } from "./work";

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
      const { jobs, previous } = getWork(lang);
      expect(jobs).toHaveLength(1);
      expect(previous).toEqual([]);
      const w = jobs[0];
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
      expect(raw.jobs.map((j: { groups: { id: string }[] }) => j.groups.map((g) => g.id))).toEqual([["identity", "erp"], ["itea"]]);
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
    const job = base.jobs[0];
    const withJob = (over: object) => ({ jobs: [{ ...job, ...over }] });
    expect(workSchema.safeParse(withJob({ end: "2028-03" })).success).toBe(true);
    expect(workSchema.safeParse(withJob({ start: "julio 2026" })).success).toBe(false);
    expect(workSchema.safeParse(withJob({ end: "2028-3" })).success).toBe(false);
  });

  it("takes several jobs, each with its own areas, never repeating an area id", () => {
    const base = JSON.parse(fs.readFileSync(path.join(fixtures, "es/work.json"), "utf8"));
    const job = base.jobs[0];
    const other = { company: "Otra", role: "Desarrollador", kind: "Freelance", start: "2026-05", end: null, summary: "S.", groups: [{ id: "itea", name: "iTea", description: "D." }] };
    expect(workSchema.safeParse({ jobs: [job, other] }).success).toBe(true);
    expect(workSchema.safeParse({ jobs: [] }).success).toBe(false);
    expect(workSchema.safeParse({ jobs: [job, { ...other, groups: [job.groups[0]] }] }).success).toBe(false);
  });

  it("takes previous jobs as closed periods, with optional highlights", () => {
    const base = JSON.parse(fs.readFileSync(path.join(fixtures, "es/work.json"), "utf8"));
    const job = { company: "Acme", role: "Backend", start: "2024-02", end: "2026-06", summary: "APIs." };
    const { jobs } = base;
    expect(workSchema.safeParse({ jobs, previous: [job] }).success).toBe(true);
    expect(workSchema.safeParse({ jobs, previous: [{ ...job, highlights: ["Did X."] }] }).success).toBe(true);
    // A previous job has ended, and says what it was.
    expect(workSchema.safeParse({ jobs, previous: [{ ...job, end: null }] }).success).toBe(false);
    expect(workSchema.safeParse({ jobs, previous: [{ ...job, role: "" }] }).success).toBe(false);
    expect(workSchema.safeParse({ jobs, previous: [{ ...job, highlights: [] }] }).success).toBe(false);
  });
});

describe("getWorkCase", () => {
  it("reads the written text of an area that has one", () => {
    process.env.CONTENT_DIR = fixtures;
    expect(getWorkCase("en", "identity")).toContain("## Problem");
    expect(getWorkCase("es", "identity")).toContain("## Problema");
  });

  it("is null for an area with no text yet", () => {
    process.env.CONTENT_DIR = fixtures;
    expect(getWorkCase("en", "erp")).toBeNull();
  });

  it("reads only plain ids, never a path", () => {
    process.env.CONTENT_DIR = fixtures;
    expect(getWorkCase("en", "../es/identity")).toBeNull();
    expect(getWorkCase("en", "unknown")).toBeNull();
  });
});

describe("getWorkFlows", () => {
  it("reads the walkthroughs of an area that has them", () => {
    process.env.CONTENT_DIR = fixtures;
    expect(getWorkFlows("en", "identity")?.map((f) => f.title)).toEqual(["Signing in", "Looking up by email"]);
    expect(getWorkFlows("es", "identity")?.[0].steps[1].new).toBe(true);
  });

  it("is null for an area with none, and for anything not in work.json", () => {
    process.env.CONTENT_DIR = fixtures;
    expect(getWorkFlows("en", "erp")).toBeNull();
    expect(getWorkFlows("en", "../es/identity")).toBeNull();
  });

  it("validates the real walkthroughs of every area", () => {
    for (const lang of ["es", "en"] as const)
      for (const { group: g } of workAreas(getWork(lang))) expect(() => getWorkFlows(lang, g.id)).not.toThrow();
  });
});

describe("getWorkScreens", () => {
  it("reads the annotated screens of an area that has them", () => {
    process.env.CONTENT_DIR = fixtures;
    expect(getWorkScreens("en", "identity")?.map((s) => s.heading)).toEqual(["Sample deal"]);
    expect(getWorkScreens("en", "erp")).toBeNull();
    expect(getWorkScreens("en", "../es/identity")).toBeNull();
  });

  it("validates the real screens of every area", () => {
    for (const lang of ["es", "en"] as const)
      for (const { group: g } of workAreas(getWork(lang))) expect(() => getWorkScreens(lang, g.id)).not.toThrow();
  });

  it("refuses repeated titles and labels, which name tabs and keys", () => {
    const field = (label: string) => ({ label, value: "v", kind: "text", pin: 1 });
    const one = (title: string, labels: string[]) => ({
      title,
      heading: "H",
      sections: [{ label: "S", fields: labels.map(field) }],
      notes: [{ title: "N", text: "t" }],
    });
    expect(workScreensSchema.safeParse([one("A", ["F"]), one("B", ["F"])]).success).toBe(true);
    expect(workScreensSchema.safeParse([one("A", ["F"]), one("A", ["F"])]).success).toBe(false);
    expect(workScreensSchema.safeParse([one("A", ["F", "F"])]).success).toBe(false);
    const step = (title: string) => ({ title, text: "t" });
    expect(workFlowsSchema.safeParse([{ title: "A", steps: [step("x"), step("x")] }]).success).toBe(false);
    expect(workFlowsSchema.safeParse([{ title: "A", steps: [step("x"), step("y")] }, { title: "A", steps: [step("x"), step("y")] }]).success).toBe(false);
  });

  it("refuses a note without a pin, and a pin without a note", () => {
    const screen = (pins: number[], notes: number) => [
      {
        title: "T",
        heading: "H",
        sections: [{ label: "S", fields: pins.map((pin, i) => ({ label: `F${i}`, value: "v", kind: "text", pin })) }],
        notes: Array.from({ length: notes }, (_, i) => ({ title: `N${i}`, text: "t" })),
      },
    ];
    expect(workScreensSchema.safeParse(screen([1, 2], 2)).success).toBe(true);
    expect(workScreensSchema.safeParse(screen([1], 2)).success).toBe(false);
    expect(workScreensSchema.safeParse(screen([1, 3], 2)).success).toBe(false);
  });
});

describe("content/work", () => {
  it("holds only the pages of work.json's areas: <id>.mdx, <id>.flows.json or <id>.screens.json", () => {
    for (const lang of ["es", "en"] as const) {
      const ids = new Set(workAreas(getWork(lang)).map((a) => a.group.id));
      const dir = path.join(process.cwd(), "content", "work", lang);
      const files = fs.existsSync(dir) ? fs.readdirSync(dir) : [];
      for (const file of files) {
        const m = /^(.+?)\.(mdx|flows\.json|screens\.json)$/.exec(file);
        expect(m, `${lang}/${file} is not an area page`).not.toBeNull();
        expect(ids.has(m![1]), `${lang}/${file} names no area of work.json`).toBe(true);
      }
    }
  });
});

