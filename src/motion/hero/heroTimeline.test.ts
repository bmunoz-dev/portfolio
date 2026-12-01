// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { gsap } from "@/motion/gsap";
import { buildHeroEntrance, buildHeroTimeline, getHeroGlyphs, scatterFor } from "./heroTimeline";

const glyph = (c: string) =>
  c === " " ? '<span aria-hidden="true">\u00a0</span>' : `<span class="char">${c}</span>`;
const line = (text: string, attr = "") =>
  `<span data-kinetic="${attr}">${[...text].map(glyph).join("")}</span>`;

// Mirrors the DOM HeroHeadline renders: one .char span per letter, spaces without the class, the final dot flagged.
function heroFixture(l1 = "BAYROL MUÑOZ", l2 = "BACKEND"): HTMLElement {
  const root = document.createElement("section");
  root.setAttribute("data-hero", "");
  const dotted = `${[...l2].map(glyph).join("")}<span class="char" data-kinetic-dot>.</span>`;
  root.innerHTML = `
    <h1><span class="visually-hidden">${l1} ${l2}</span><span aria-hidden="true">
      ${line(l1, "L1")}<br />
      <span data-kinetic="L2">${dotted}</span>
    </span></h1>
    <div data-hero-cta><span>AVAILABLE</span></div>
    <div data-hero-foot>SYS.TIME</div>`;
  document.body.appendChild(root);
  return root;
}

let ctx: gsap.Context | undefined;
afterEach(() => {
  ctx?.revert();
  ctx = undefined;
  document.body.innerHTML = "";
});

describe("buildHeroTimeline", () => {
  it("collects every glyph and has a positive duration", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      expect(getHeroGlyphs(root).length).toBe(19);
      tl = buildHeroTimeline(root);
    }, root);
    expect(tl.duration()).toBeGreaterThan(0);
  });

  it.each([
    ["BAYROL MUÑOZ", "BACKEND"],
    ["A B", "CDEF"],
    ["SENIOR SOFTWARE ENGINEER", "SYSTEMS."],
  ])("keeps rotation within ±90° and scale within 0.6–1.8 at every scrub point (%s / %s)", (l1, l2) => {
    const root = heroFixture(l1, l2);
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    const chars = getHeroGlyphs(root);
    expect(chars.length).toBeGreaterThan(0);
    for (let p = 0; p <= 1.0001; p += 0.05) {
      tl.progress(Math.min(p, 1));
      for (const c of chars) {
        const rot = Number(gsap.getProperty(c, "rotation"));
        const scale = Number(gsap.getProperty(c, "scale"));
        expect(Math.abs(rot)).toBeLessThanOrEqual(90);
        expect(scale).toBeGreaterThanOrEqual(0.6);
        expect(scale).toBeLessThanOrEqual(1.8);
      }
    }
  });

  it("scatterFor is deterministic and stays on stage", () => {
    for (let i = 0; i < 26; i++) {
      const p = scatterFor(i, 26);
      expect(scatterFor(i, 26)).toEqual(p);
      expect(p.x).toBeGreaterThanOrEqual(0.12);
      expect(p.x).toBeLessThanOrEqual(0.88);
      expect(p.y).toBeGreaterThanOrEqual(0.3);
      expect(p.y).toBeLessThanOrEqual(0.8);
    }
  });

  it("resolves with the letters exiting up-left and the foot untouched", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    tl.progress(1);
    for (const c of getHeroGlyphs(root)) {
      expect(Number(gsap.getProperty(c, "x"))).toBeLessThan(0);
      expect(Number(gsap.getProperty(c, "y"))).toBeLessThan(0);
    }
    const foot = root.querySelector<HTMLElement>("[data-hero-foot]")!;
    expect(foot.style.transform).toBe("");
    expect(foot.style.opacity).toBe("");
  });

  it("counter-moves the pill against the letters", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    tl.progress(0.45);
    const cta = root.querySelector<HTMLElement>("[data-hero-cta]")!;
    expect(Number(gsap.getProperty(cta, "x"))).toBeGreaterThan(0);
  });

  it("sends the availability pill and CV link out with the letters, hidden from focus at the end", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    const cta = root.querySelector<HTMLElement>("[data-hero-cta]")!;
    tl.progress(0.5);
    expect(Number(gsap.getProperty(cta, "opacity"))).toBe(1);
    tl.progress(1);
    expect(Number(gsap.getProperty(cta, "x"))).toBeLessThan(0);
    expect(Number(gsap.getProperty(cta, "y"))).toBeLessThan(0);
    expect(Number(gsap.getProperty(cta, "opacity"))).toBe(0);
    // autoAlpha: an invisible CV link must not stay in the tab order.
    expect(cta.style.visibility).toBe("hidden");
    tl.progress(0);
    expect(cta.style.visibility).not.toBe("hidden");
  });

  it("restores the glyphs when the context reverts", () => {
    const root = heroFixture();
    ctx = gsap.context(() => {
      buildHeroTimeline(root).progress(0.6);
    }, root);
    ctx.revert();
    ctx = undefined;
    for (const g of getHeroGlyphs(root)) expect(g.style.transform).toBe("");
    expect(getHeroGlyphs(root).length).toBe(19);
  });
});

describe("buildHeroEntrance", () => {
  it("never hides the server-painted letters: no opacity, only small offsets", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroEntrance(root);
    }, root);
    const glyphs = getHeroGlyphs(root);
    for (let p = 0; p <= 1.0001; p += 0.1) {
      tl.progress(Math.min(p, 1));
      for (const g of glyphs) {
        expect(Number(gsap.getProperty(g, "opacity"))).toBe(1);
        expect(Math.abs(Number(gsap.getProperty(g, "yPercent")))).toBeLessThanOrEqual(25);
        expect(Math.abs(Number(gsap.getProperty(g, "rotation")))).toBeLessThanOrEqual(8);
      }
    }
  });

  it("staggers the letters in within 800 ms", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroEntrance(root);
    }, root);
    expect(getHeroGlyphs(root).length).toBe(19);
    expect(tl.duration()).toBeGreaterThan(0);
    expect(tl.duration()).toBeLessThanOrEqual(0.8);
  });
});
