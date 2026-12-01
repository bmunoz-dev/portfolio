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
  it.each(["profile", "changelog", "stack", "about", "hero"])(
    "%s has the same keys in es and en",
    (name) => {
      expect(shapeOf(read("es", name))).toEqual(shapeOf(read("en", name)));
    },
  );

  it("drops have the same slugs in es and en", () => {
    expect(getDrops("es").map((d) => d.slug)).toEqual(getDrops("en").map((d) => d.slug));
  });
});
