import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { getDictionary } from "@/i18n/get-dictionary";
import { buildHeroFallback } from "./hero-fallback";
import { getDrops, getHeroContent } from "./read";

const dict = getDictionary("es");
const fb = buildHeroFallback("es", dict);

describe("buildHeroFallback", () => {
  it("uses the full name in whoami", () => {
    expect(fb.whoami.headline).toEqual(["Bayrol Muñoz", "Backend."]);
  });
  it("takes the whoami, stack and availability sections from hero.json as they are", () => {
    const hero = getHeroContent("es");
    expect(fb.whoami).toEqual(hero.whoami);
    expect(fb.stack).toEqual(hero.stack);
    expect(fb.availability).toEqual(hero.availability);
  });
  it("leads drops with the published drop with the highest order and counts the rest", () => {
    const published = getDrops("es").filter((d) => d.status === "published");
    const leader = published.reduce((a, b) => (b.order > a.order ? b : a));
    expect(fb.drops.headline).toEqual([leader.title, `+${published.length - 1} drops.`]);
  });
  it("takes the drops data from hero.json, with the API's short keys", () => {
    expect(fb.drops.data).toEqual(getHeroContent("es").drops.data);
    expect(fb.drops.data.items).toEqual(
      expect.arrayContaining([{ title: "Nexus Soft", key: "multiempresa con RLS", metric: "66 specs entregadas" }]),
    );
  });
  it("has the same data shape as the API (spec §7)", () => {
    expect(Object.keys(fb.whoami.data)).toEqual(["name", "role", "city", "startsWith", "experience"]);
    expect(Object.keys(fb.stack.data)).toEqual(["languages", "frameworks", "data", "testing"]);
    expect(Object.keys(fb.availability.data)).toEqual(["available", "modes", "city", "contact"]);
    expect(Object.keys(fb.drops.data)).toEqual(["items"]);
  });
});
