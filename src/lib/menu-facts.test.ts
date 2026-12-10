import { describe, expect, it } from "vitest";
import type { ChangelogEntry, DropMeta, Profile } from "@/content/schemas";
import { menuFacts } from "./menu-facts";

const profile: Profile = {
  fullName: "Bayrol Muñoz",
  displayName: "B. Muñoz",
  tagline: "Tagline.",
  availability: "AVAILABLE",
  spec: { model: "B. MUÑOZ", role: "DEV BACKEND", collection: "EDICIÓN 2026", material: "NODE · TS · SQL" },
  cvUrl: "/cv.pdf",
  email: "a@b.co",
  links: { github: "https://github.com/x", linkedin: "https://linkedin.com/in/x" },
};

const drop = (order: number, title: string): DropMeta => ({
  slug: title.toLowerCase(),
  order,
  status: "published",
  kind: "side-project",
  title,
  summary: "Summary.",
});

const entry = (version: string, period: string): ChangelogEntry => ({
  version,
  company: "Company",
  period,
  summary: "Summary.",
});

const dropForms = { one: "1 drop", other: "{n} drops" };
const facts = (drops: DropMeta[], changelog: ChangelogEntry[] = []) =>
  menuFacts({ drops, changelog, profile, dropForms, lang: "es" });

describe("menuFacts", () => {
  it("counts the drops in the page's language", () => {
    const f = facts([drop(1, "andERP"), drop(2, "Nexus Soft"), drop(3, "Portafolio")]);
    expect(f.drops).toBe("3 drops");
    expect(f.dropTitles).toEqual(["andERP", "Nexus Soft", "Portafolio"]);
  });

  it("uses the singular for one drop", () => {
    expect(facts([drop(1, "andERP")]).drops).toBe("1 drop");
  });

  it("takes the first changelog entry as the latest", () => {
    const f = facts([], [entry("v1.0", "Jul 2026–hoy"), entry("v0.9", "En curso")]);
    expect(f.latest).toBe("v1.0 · Jul 2026–hoy");
  });

  it("has no latest without a changelog", () => {
    expect(facts([], []).latest).toBeNull();
  });

  it("passes email, display name and collection through", () => {
    const f = facts([]);
    expect(f.email).toBe("a@b.co");
    expect(f.displayName).toBe("B. Muñoz");
    expect(f.collection).toBe("EDICIÓN 2026");
  });
});
