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
  it("takes stack and availability headlines from hero.json", () => {
    expect(fb.stack.headline).toEqual(getHeroContent("es").stack);
    expect(fb.availability.headline).toEqual(getHeroContent("es").availability);
  });
  it("leads drops with the published drop with the highest order and counts the rest", () => {
    const published = getDrops("es").filter((d) => d.status === "published");
    const leader = published.reduce((a, b) => (b.order > a.order ? b : a));
    expect(fb.drops.headline).toEqual([leader.title, `+${published.length - 1} drops.`]);
  });
  it("lists the drops in data", () => {
    expect(fb.drops.data.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ title: "Nexus Soft" })]),
    );
  });
  it("builds whoami, stack and availability data from the existing content", () => {
    expect(fb.whoami.data).toMatchObject({ name: "Bayrol Muñoz", role: dict.hero.role });
    expect(fb.stack.data).toHaveProperty("languages");
    expect(fb.availability.data).toMatchObject({ contact: "/contact" });
  });
});
