import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  getAbout,
  getChangelog,
  getDrop,
  getDrops,
  getProfile,
  getStack,
} from "./read";

const original = process.env.CONTENT_DIR;
afterEach(() => {
  if (original === undefined) delete process.env.CONTENT_DIR;
  else process.env.CONTENT_DIR = original;
});

describe("content loaders", () => {
  it("loads three coming-soon drops in order", () => {
    const d = getDrops("es");
    expect(d.map((x) => x.order)).toEqual([1, 2, 3]);
    expect(d.every((x) => x.status === "coming-soon")).toBe(true);
  });

  it("returns a drop with its body, and null for an unknown slug", () => {
    const drop = getDrop("en", "drop-01");
    expect(drop?.meta.title).toBe("Drop 01");
    expect(typeof drop?.body).toBe("string");
    expect(getDrop("en", "nope")).toBeNull();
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

  it("gives every stack item its years as a number, kept out of the context text", () => {
    for (const lang of ["es", "en"] as const) {
      for (const item of getStack(lang).flatMap((g) => g.items)) {
        expect(Number.isInteger(item.years)).toBe(true);
        expect(item.context).not.toMatch(/\d+\s*(years?|años?)/i);
      }
    }
    expect(getStack("en")[0].items[0]).toMatchObject({ name: "TypeScript", context: "REST APIs and queues", years: 3 });
  });

  it("points cvUrl at the per-locale CV", () => {
    expect(getProfile("es").cvUrl).toBe("/cv/es.pdf");
    expect(getProfile("en").cvUrl).toBe("/cv/en.pdf");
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
});
