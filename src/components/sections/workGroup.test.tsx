import { describe, expect, it } from "vitest";
import type { WorkView } from "@/content/work";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";
import { workGroupView } from "./workGroup";

const stats = (id: string, repos: number) => ({
  id,
  repos,
  prs: 19,
  commits: 53,
  additions: 12_400,
  deletions: 3_100,
  days: [{ date: "2026-10-02", count: 5 }],
  areas: { code: 600, tests: 300, docs: 50, styles: 0, config: 50 },
  languages: [{ ext: "ts", lines: 900 }],
});

const work: WorkView = {
  company: "Home Power Colombia",
  start: "2026-07",
  end: null,
  summary: "Backends and Odoo modules.",
  generatedAt: "2026-12-08T15:00:00.000Z",
  groups: [
    { id: "identity", name: "Identidad y accesos", description: "Identity.", stats: stats("identity", 3) },
    { id: "erp", name: "ERP sobre Odoo", description: "ERP.", stats: stats("erp", 1) },
  ],
};

describe("workGroupView", () => {
  it("gives the row and the page the same numbers and words", () => {
    const v = workGroupView(work, work.groups[0], es, "es");
    expect(v.repos).toBe("Privado · 3 repos");
    expect(v.spoken).toBe("53 commits en 19 pull requests, en 3 repositorios privados. Datos al 8 dic 2026.");
    expect(v.weeks.length).toBeGreaterThan(0);
    expect(v.asOf).toBe("Datos al 8 dic 2026");
  });

  it("gives the page its figures, the ratio of test lines to code included", () => {
    expect(workGroupView(work, work.groups[0], es, "es").figures).toEqual([
      { value: "53", label: "commits" },
      { value: "19", label: "pull requests" },
      { value: "3", label: "repositorios" },
      { value: "0,50", label: "líneas de test por línea de código" },
    ]);
    expect(workGroupView(work, work.groups[0], en, "en").figures[3].value).toBe("0.50");
    expect(workGroupView(work, work.groups[1], en, "en").figures[2]).toEqual({ value: "1", label: "repository" });
  });

  it("leaves the ratio out while an area has no code lines", () => {
    const group = { ...work.groups[0], stats: { ...stats("identity", 3), areas: { code: 0, tests: 5, docs: 0, styles: 0, config: 0 } } };
    expect(workGroupView(work, group, en, "en").figures.map((f) => f.label)).toEqual(["commits", "pull requests", "repositories"]);
  });

  it("speaks of one repo in the singular", () => {
    expect(workGroupView(work, work.groups[1], es, "es").repos).toBe("Privado · 1 repo");
    expect(workGroupView(work, work.groups[1], en, "en").repos).toBe("Private · 1 repo");
  });
});
