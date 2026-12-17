import { describe, expect, it } from "vitest";
import type { DropMeta, Profile } from "@/content/schemas";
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

const facts = (drops: DropMeta[]) => menuFacts({ drops, profile, lang: "es" });

describe("menuFacts", () => {
  it("lists the drops in order, each published one linked to its page", () => {
    const f = facts([drop(1, "andERP"), drop(2, "Nexus Soft")]);
    expect(f.drops).toEqual([
      { title: "andERP", href: "/es/drops/anderp" },
      { title: "Nexus Soft", href: "/es/drops/nexus soft" },
    ]);
  });

  it("gives a coming-soon drop no link", () => {
    const f = facts([{ ...drop(1, "andERP"), status: "coming-soon" }]);
    expect(f.drops).toEqual([{ title: "andERP", href: null }]);
  });

  it("passes email and collection through", () => {
    const f = facts([]);
    expect(f.email).toBe("a@b.co");
    expect(f.collection).toBe("EDICIÓN 2026");
  });
});
