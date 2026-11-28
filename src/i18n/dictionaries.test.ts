import { describe, expect, it } from "vitest";
import en from "./dictionaries/en.json";
import es from "./dictionaries/es.json";
import { getDictionary } from "./get-dictionary";

const keys = (o: object, p = ""): string[] =>
  Object.entries(o).flatMap(([k, v]) =>
    typeof v === "object" && v !== null ? keys(v, `${p}${k}.`) : [`${p}${k}`],
  );

describe("dictionaries", () => {
  it("es and en have identical keys", () => {
    expect(keys(es).sort()).toEqual(keys(en).sort());
  });
  it("has no empty strings", () => {
    expect(JSON.stringify([es, en])).not.toContain('""');
  });
  it("getDictionary returns the locale's strings", () => {
    expect(getDictionary("en").statusFoot.online).toBe("ALL SYSTEMS NOMINAL");
    expect(getDictionary("es").statusFoot.online).toBe("TODOS LOS SISTEMAS OPERATIVOS");
  });
});
