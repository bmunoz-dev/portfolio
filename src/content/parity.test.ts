import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getDrops } from "./read";

const root = path.join(process.cwd(), "content");
const read = (lang: string, name: string): unknown =>
  JSON.parse(fs.readFileSync(path.join(root, lang, `${name}.json`), "utf8"));

function shapeOf(v: unknown): unknown {
  if (Array.isArray(v)) return { length: v.length, first: v.length ? shapeOf(v[0]) : null };
  if (v && typeof v === "object")
    return Object.fromEntries(
      Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, shapeOf(x)]),
    );
  return typeof v;
}

describe("es/en content parity", () => {
  it.each(["profile", "stack", "about", "hero", "work"])(
    "%s has the same keys in es and en",
    (name) => {
      expect(shapeOf(read("es", name))).toEqual(shapeOf(read("en", name)));
    },
  );

  it("the e2e fixture hero.json is a copy of the real one", () => {
    for (const lang of ["es", "en"]) {
      const fixture = JSON.parse(
        fs.readFileSync(path.join(process.cwd(), "e2e/fixtures/content", lang, "hero.json"), "utf8"),
      );
      expect(fixture).toEqual(read(lang, "hero"));
    }
  });

  it("hero.json mirrors the API's sections: the same data keys in es and en", () => {
    for (const lang of ["es", "en"]) {
      const hero = read(lang, "hero") as Record<string, { headline?: string[]; data: Record<string, unknown> }>;
      expect(Object.keys(hero)).toEqual(["whoami", "stack", "availability", "drops"]);
      expect(Object.keys(hero.whoami.data)).toEqual(["name", "role", "city", "startsWith", "experience"]);
      expect(Object.keys(hero.stack.data)).toEqual(["languages", "frameworks", "data", "testing"]);
      expect(Object.keys(hero.availability.data)).toEqual(["available", "modes", "city", "contact"]);
      expect(Object.keys(hero.drops.data)).toEqual(["items"]);
      // The drops headline is computed from the published drops, never copied.
      expect(hero.drops.headline).toBeUndefined();
    }
  });

  it("work areas have the same written cases in es and en", () => {
    const cases = (lang: string) => {
      const dir = path.join(root, "work", lang);
      return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".mdx")).sort() : [];
    };
    expect(cases("es")).toEqual(cases("en"));
  });

  it("work walkthroughs have the same shape in es and en: tabs, steps, new steps and branches", () => {
    const shapes = (lang: string) => {
      const dir = path.join(root, "work", lang);
      const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".flows.json")).sort() : [];
      return files.map((file) => {
        const flows = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as {
          steps: { new?: boolean }[];
          branch?: unknown;
        }[];
        return [file, flows.map((f) => ({ steps: f.steps.map((s) => s.new === true), branch: f.branch !== undefined }))];
      });
    };
    expect(shapes("es")).toEqual(shapes("en"));
  });

  it("work screens have the same shape in es and en: tabs, sections, fields, kinds, pins and notes", () => {
    const shapes = (lang: string) => {
      const dir = path.join(root, "work", lang);
      const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".screens.json")).sort() : [];
      return files.map((file) => {
        const screens = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as {
          sections: { fields: { kind: string; pin?: number }[] }[];
          notes: unknown[];
        }[];
        return [
          file,
          screens.map((s) => ({ fields: s.sections.map((x) => x.fields.map((f) => `${f.kind}:${f.pin ?? ""}`)), notes: s.notes.length })),
        ];
      });
    };
    expect(shapes("es")).toEqual(shapes("en"));
  });

  it("drops have the same slugs in es and en", () => {
    expect(getDrops("es").map((d) => d.slug)).toEqual(getDrops("en").map((d) => d.slug));
  });
});
