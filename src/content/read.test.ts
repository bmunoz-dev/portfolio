import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  getAbout,
  getChangelog,
  getDrop,
  getDrops,
  getHeroContent,
  getXraySnippets,
  getProfile,
  getStack,
} from "./read";
import { heroContentSchema, stackSchema } from "./schemas";

const original = process.env.CONTENT_DIR;
afterEach(() => {
  if (original === undefined) delete process.env.CONTENT_DIR;
  else process.env.CONTENT_DIR = original;
});

describe("content loaders", () => {
  it("loads the three published drops in order", () => {
    for (const lang of ["es", "en"] as const) {
      const d = getDrops(lang);
      expect(d.map((x) => x.slug)).toEqual(["portfolio", "anderp", "nexus-soft"]);
      expect(d.map((x) => x.order)).toEqual([1, 2, 3]);
      expect(d.map((x) => x.status)).toEqual(["published", "published", "published"]);
      expect(d.map((x) => x.kind)).toEqual(["case-study", "side-project", "case-study"]);
    }
  });

  it("returns a drop with its body, and null for an unknown slug", () => {
    const drop = getDrop("en", "anderp");
    expect(drop?.meta.title).toBe("andERP");
    expect(drop?.meta.links?.repo).toBe("https://github.com/bmunoz-dev/andERP");
    expect(drop?.body).toMatch(/^## Problem$/m);
    expect(getDrop("en", "nexus-soft")?.meta.links?.repo).toBe("https://github.com/dbnexus69/nexus_soft");
    expect(getDrop("en", "drop-03")).toBeNull();
    expect(getDrop("en", "drop-01")).toBeNull();
    expect(getDrop("en", "nope")).toBeNull();
  });

  it("gives every published drop the template's six sections, in order, in both languages", () => {
    const headings = {
      es: ["Problema", "Arquitectura", "Decisiones y trade-offs", "Resultados", "Stack", "Links"],
      en: ["Problem", "Architecture", "Decisions & trade-offs", "Results", "Stack", "Links"],
    };
    for (const lang of ["es", "en"] as const) {
      for (const d of getDrops(lang).filter((x) => x.status === "published")) {
        const body = getDrop(lang, d.slug)!.body;
        expect([...body.matchAll(/^## (.+)$/gm)].map((m) => m[1])).toEqual(headings[lang]);
      }
    }
  });

  it("loads profile, changelog, stack and about for both locales", () => {
    for (const lang of ["es", "en"] as const) {
      expect(getProfile(lang).displayName).toBe("B. Muñoz");
      expect(getChangelog(lang)).toHaveLength(2);
      expect(getStack(lang).map((g) => g.category)).toEqual([
        "languages",
        "frameworks",
        "data",
        "infra",
      ]);
      expect(getAbout(lang).paragraphs.length).toBeGreaterThan(0);
    }
  });

  it("says where each stack item was used, never for how long", () => {
    for (const lang of ["es", "en"] as const) {
      const groups = getStack(lang);
      // The cards show a "03" count: three items per group.
      expect(groups.map((g) => g.items.length)).toEqual([3, 3, 3, 3]);
      for (const item of groups.flatMap((g) => g.items)) {
        expect(item.usedIn.length).toBeGreaterThan(0);
        expect(item).not.toHaveProperty("years");
        expect(item.context).not.toMatch(/\d+\s*(years?|años?|meses|months?)/i);
      }
    }
    expect(getStack("en")[0].items[0]).toMatchObject({ name: "TypeScript", usedIn: ["work", "projects"] });
  });

  it("rejects a stack item without a usage or with years", () => {
    const item = { name: "X", context: "Y" };
    expect(stackSchema.safeParse([{ category: "data", items: [{ ...item, usedIn: [] }] }]).success).toBe(false);
    expect(stackSchema.safeParse([{ category: "data", items: [{ ...item, years: 3 }] }]).success).toBe(false);
    expect(stackSchema.safeParse([{ category: "data", items: [{ ...item, usedIn: ["work", "work"] }] }]).success).toBe(false);
    expect(stackSchema.safeParse([{ category: "data", items: [{ ...item, usedIn: ["studies"] }] }]).success).toBe(true);
  });

  it("points cvUrl at the per-locale CV", () => {
    expect(getProfile("es").cvUrl).toBe("/cv/BM_CV_ES.pdf");
    expect(getProfile("en").cvUrl).toBe("/cv/BM_CV_EN.pdf");
  });

  it("reads CONTENT_DIR at call time", () => {
    process.env.CONTENT_DIR = path.join(__dirname, "__fixtures__/broken");
    expect(() => getProfile("en")).toThrow();
    delete process.env.CONTENT_DIR;
    expect(getProfile("en").displayName).toBe("B. Muñoz");
  });

  it("takes the slug from the file name even when the frontmatter declares one", () => {
    process.env.CONTENT_DIR = path.join(__dirname, "__fixtures__/slug-frontmatter");
    expect(getDrops("en").map((d) => d.slug)).toEqual(["real-name"]);
    expect(getDrop("en", "real-name")?.meta.slug).toBe("real-name");
  });

  it("throws naming the file and the issue path when a schema is violated", () => {
    process.env.CONTENT_DIR = path.join(__dirname, "__fixtures__/broken");
    expect(() => getProfile("en")).toThrow(/en\/profile\.json/);
    expect(() => getProfile("en")).toThrow(/tagline/);
  });

  it("loads the hero headlines and data", () => {
    expect(getHeroContent("es").whoami.headline).toEqual(["Bayrol Muñoz", "Backend."]);
    expect(getHeroContent("en").availability.headline).toEqual(["Medellín", "Hybrid."]);
    expect(getHeroContent("en").availability.data).toMatchObject({ available: true, modes: ["on-site", "hybrid"] });
    expect(getHeroContent("es").drops.data.items).toHaveLength(3);
  });

  it("rejects hero drops without items, or an item without a key", () => {
    const section = { headline: ["a", "b"], data: {} };
    const base = { whoami: section, stack: section, availability: section };
    expect(heroContentSchema.safeParse({ ...base, drops: { data: { items: [] } } }).success).toBe(false);
    expect(heroContentSchema.safeParse({ ...base, drops: { data: { items: [{ title: "x" }] } } }).success).toBe(false);
    expect(heroContentSchema.safeParse({ ...base, drops: { data: { items: [{ title: "x", key: "y" }] } } }).success).toBe(
      true,
    );
  });

  it("rejects a hero line longer than 14 characters", () => {
    process.env.CONTENT_DIR = path.join(__dirname, "__fixtures__/broken");
    expect(() => getHeroContent("es")).toThrow(/Invalid content in content\/es\/hero\.json/);
  });

  it("loads the four revealed-code snippets, each starting with a path comment", () => {
    const x = getXraySnippets();
    expect(Object.keys(x).sort()).toEqual(["availability", "drops", "stack", "whoami"]);
    for (const text of Object.values(x)) expect(text.startsWith("// ")).toBe(true);
  });

  it("names the missing snippet file", () => {
    process.env.CONTENT_DIR = path.join(__dirname, "__fixtures__/broken");
    expect(() => getXraySnippets()).toThrow(/xray[\\/]whoami\.txt/);
  });
});
