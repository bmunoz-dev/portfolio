// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { gsap } from "@/motion/gsap";
import { buildHeroEntrance, buildHeroScatter, getHeroGlyphs } from "./heroTimeline";
import { getScatter } from "./scatterStore";

const glyph = (c: string) =>
  c === " " ? '<span aria-hidden="true">\u00a0</span>' : `<span class="char">${c}</span>`;
const line = (text: string, attr = "") =>
  `<span data-kinetic="${attr}">${[...text].map(glyph).join("")}</span>`;

// Mirrors the DOM the hero renders: the surface (bar, status, headline with one .char span per letter, tagline + CTA),
// the foot, and the revealed layer's code and outlined headline.
function heroFixture(l1 = "BAYROL MUÑOZ", l2 = "BACKEND"): HTMLElement {
  const root = document.createElement("section");
  root.setAttribute("data-hero", "");
  const dotted = `${[...l2].map(glyph).join("")}<span class="char" data-kinetic-dot>.</span>`;
  root.innerHTML = `
    <div data-hero-surface>GET /whoami</div>
    <p data-hero-surface>200 OK</p>
    <div data-hero-surface>
      <h1><span class="visually-hidden">${l1} ${l2}</span><span aria-hidden="true">
        ${line(l1, "L1")}<br />
        <span data-kinetic="L2">${dotted}</span>
      </span></h1>
    </div>
    <div data-hero-surface><p>tagline</p><div data-hero-cta><span>AVAILABLE</span></div></div>
    <div data-hero-foot>SYS.TIME</div>
    <div>
      <pre data-xray-code>const profile = await api.get("/whoami");</pre>
      <div data-xray-head><span>BAYROL MUÑOZ</span><span>BACKEND.</span></div>
    </div>`;
  document.body.appendChild(root);
  return root;
}

let ctx: gsap.Context | undefined;
afterEach(() => {
  ctx?.revert();
  ctx = undefined;
  document.body.innerHTML = "";
});

describe("buildHeroScatter", () => {
  function stage(): HTMLElement {
    const root = document.createElement("section");
    root.innerHTML = `
      <div data-hero-fade>prompt</div>
      <div data-hero-fade>tabs</div>
      <div data-hero-title><h1>BAYROL MUÑOZ</h1></div>
      <div data-hero-fade>brief</div>`;
    document.body.appendChild(root);
    return root;
  }
  function build(root: HTMLElement): gsap.core.Timeline {
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroScatter(root);
    }, root);
    return tl;
  }
  const opacity = (el: Element | null) => Number(gsap.getProperty(el, "opacity"));

  it("publishes the scatter from 0 to 1 across the whole timeline, even when moved without callbacks", () => {
    const root = stage();
    const tl = build(root);
    tl.progress(0.5, true);
    expect(getScatter(root)).toBeCloseTo(0.5, 2);
    tl.progress(1, true);
    expect(getScatter(root)).toBe(1);
  });

  it("at the end the headline has risen and faded, and the rest is gone", () => {
    const root = stage();
    build(root).progress(1);
    const title = root.querySelector("[data-hero-title]");
    expect(opacity(title)).toBe(0);
    expect(Number(gsap.getProperty(title, "y"))).toBe(-80);
    for (const el of root.querySelectorAll("[data-hero-fade]")) expect(opacity(el)).toBe(0);
  });

  it("keeps the headline readable while the rest fades", () => {
    const root = stage();
    build(root).progress(0.45);
    expect(opacity(root.querySelector("[data-hero-title]"))).toBe(1);
    for (const el of root.querySelectorAll("[data-hero-fade]")) expect(opacity(el)).toBe(0);
  });

  it("gathers the cloud and clears the styles when the context reverts", () => {
    const root = stage();
    build(root).progress(0.8);
    ctx!.revert();
    ctx = undefined;
    expect(getScatter(root)).toBe(0);
    expect(root.querySelector<HTMLElement>("[data-hero-title]")!.style.opacity).toBe("");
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
