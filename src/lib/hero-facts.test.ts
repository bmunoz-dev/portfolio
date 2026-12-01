import { describe, expect, it } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { toHeroFacts } from "./hero-facts";

const labels = en.hero.facts;

describe("toHeroFacts", () => {
  it("reads whoami's role, city and current job", () => {
    const data = { name: "Bayrol Muñoz", role: "Backend developer", city: "Medellín, CO", experience: "Home Power, since Jul 2026" };
    expect(toHeroFacts("whoami", data, labels)).toEqual([
      ["Role", "Backend developer"],
      ["Based in", "Medellín, CO"],
      ["Currently", "Home Power, since Jul 2026"],
    ]);
  });

  it("joins the stack lists", () => {
    const data = { languages: ["TypeScript", "SQL"], data: ["PostgreSQL", "Prisma"], testing: ["Vitest", "Playwright"] };
    expect(toHeroFacts("stack", data, labels)).toEqual([
      ["Languages", "TypeScript, SQL"],
      ["Data", "PostgreSQL, Prisma"],
      ["Testing", "Vitest, Playwright"],
    ]);
  });

  it("says whether the author is available, and how", () => {
    expect(toHeroFacts("availability", { available: true, modes: ["on-site", "hybrid"], city: "Medellín" }, labels)).toEqual([
      ["Status", "Available"],
      ["Modes", "on-site / hybrid"],
      ["City", "Medellín"],
    ]);
    expect(toHeroFacts("availability", { available: false, modes: [], city: "Medellín" }, labels)[0]).toEqual([
      "Status",
      "Not available",
    ]);
  });

  it("lists up to three drops with their metric, or their key when they have none", () => {
    const items = [
      { title: "Nexus Soft", key: "multi-tenant with RLS", metric: "66 specs delivered" },
      { title: "andERP", key: "expenses and fees" },
      { title: "Portfolio + API", key: "this site", metric: "100 on accessibility" },
      { title: "Fourth", key: "never shown" },
    ];
    expect(toHeroFacts("drops", { items }, labels)).toEqual([
      ["Nexus Soft", "66 specs delivered"],
      ["andERP", "expenses and fees"],
      ["Portfolio + API", "100 on accessibility"],
    ]);
  });

  it("skips what the response does not carry instead of inventing it", () => {
    expect(toHeroFacts("whoami", { role: "Backend developer", city: 42 }, labels)).toEqual([["Role", "Backend developer"]]);
    expect(toHeroFacts("stack", { languages: "TypeScript" }, labels)).toEqual([]);
    expect(toHeroFacts("availability", {}, labels)).toEqual([]);
    expect(toHeroFacts("drops", { items: [{ key: "no title" }, "nope"] }, labels)).toEqual([]);
  });
});
