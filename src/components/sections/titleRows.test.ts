import { describe, expect, it } from "vitest";
import { dropMetaSchema } from "@/content/schemas";
import { titleRows } from "./titleRows";

describe("titleRows", () => {
  it("splits the title on spaces", () => {
    expect(titleRows("Nexus Soft")).toEqual(["Nexus", "Soft"]);
  });

  it("glues a word with no letters or digits to the next one", () => {
    expect(titleRows("Portafolio + API")).toEqual(["Portafolio", "+ API"]);
  });

  it("glues a trailing word with no letters or digits to the previous one", () => {
    expect(titleRows("Hola !")).toEqual(["Hola !"]);
  });

  it("keeps a single word in one row", () => {
    expect(titleRows("andERP")).toEqual(["andERP"]);
  });

  it("uses the rows given in the frontmatter", () => {
    expect(titleRows("andERP", ["and", "ERP"])).toEqual(["and", "ERP"]);
  });

  it("ignores repeated and edge spaces", () => {
    expect(titleRows("  Drop   01 ")).toEqual(["Drop", "01"]);
  });
});

describe("dropMetaSchema rows", () => {
  const base = { slug: "anderp", order: 1, status: "published", kind: "side-project", title: "andERP", summary: "x" };

  it("accepts rows that spell the title", () => {
    expect(dropMetaSchema.safeParse({ ...base, rows: ["and", "ERP"] }).success).toBe(true);
  });

  it("rejects rows that do not spell the title", () => {
    expect(dropMetaSchema.safeParse({ ...base, rows: ["and", "ERPX"] }).success).toBe(false);
  });

  it("rejects an empty list of rows", () => {
    expect(dropMetaSchema.safeParse({ ...base, rows: [] }).success).toBe(false);
  });
});
