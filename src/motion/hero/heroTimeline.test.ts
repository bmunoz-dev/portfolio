// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { gsap } from "@/motion/gsap";
import { getDive } from "./diveStore";
import { buildHeroDive, buildHeroEntrance, getHeroGlyphs } from "./heroTimeline";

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

describe("buildHeroDive", () => {
  const parts = (root: HTMLElement) => ({
    code: root.querySelector<HTMLElement>("[data-xray-code]")!,
    head: root.querySelector<HTMLElement>("[data-xray-head]")!,
    surface: [...root.querySelectorAll<HTMLElement>("[data-hero-surface]")],
    foot: root.querySelector<HTMLElement>("[data-hero-foot]")!,
  });

  function build(root: HTMLElement): gsap.core.Timeline {
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroDive(root);
    }, root);
    return tl;
  }

  it("publishes the dive from 0 to 1 across the whole timeline", () => {
    const root = heroFixture();
    const tl = build(root);
    expect(tl.duration()).toBe(1);
    tl.progress(0);
    expect(getDive(root)).toBe(0);
    tl.progress(0.5);
    expect(getDive(root)).toBeCloseTo(0.5);
    tl.progress(1);
    expect(getDive(root)).toBe(1);
    tl.progress(0);
    expect(getDive(root)).toBe(0);
  });

  it("publishes the dive even when the timeline is moved without callbacks (a ScrollTrigger refresh)", () => {
    const root = heroFixture();
    const tl = build(root);
    tl.progress(0.5, true);
    expect(getDive(root)).toBeCloseTo(0.5);
    tl.progress(0, true);
    expect(getDive(root)).toBe(0);
  });

  it("at the end the code has drifted up 38vh, the outlined headline is gone and the surface is dimmed", () => {
    const root = heroFixture();
    const tl = build(root);
    const { code, head, surface } = parts(root);
    expect(surface.length).toBe(4);
    tl.progress(1);
    expect(Number(gsap.getProperty(code, "y"))).toBeCloseTo(-0.38 * window.innerHeight);
    expect(Number(gsap.getProperty(head, "scale"))).toBeCloseTo(1.05);
    expect(Number(gsap.getProperty(head, "y"))).toBeCloseTo(-36);
    expect(Number(gsap.getProperty(head, "opacity"))).toBe(0);
    for (const el of surface) expect(Number(gsap.getProperty(el, "opacity"))).toBeCloseTo(0.1);
  });

  it("keeps each piece in its own stretch of the timeline", () => {
    const root = heroFixture();
    const tl = build(root);
    const { head, surface } = parts(root);
    tl.progress(0.2);
    expect(Number(gsap.getProperty(head, "scale"))).toBe(1);
    tl.progress(0.4);
    expect(Number(gsap.getProperty(surface[0], "opacity"))).toBe(1);
    tl.progress(0.55);
    expect(Number(gsap.getProperty(head, "y"))).toBe(0);
    tl.progress(0.72);
    expect(Number(gsap.getProperty(head, "opacity"))).toBe(1);
    expect(Number(gsap.getProperty(surface[0], "opacity"))).toBeCloseTo(0.1);
  });

  it("never touches the foot, whatever the scrub point", () => {
    const root = heroFixture();
    const tl = build(root);
    const { foot } = parts(root);
    for (let p = 0; p <= 1.0001; p += 0.05) {
      tl.progress(Math.min(p, 1));
      expect(foot.style.transform).toBe("");
      expect(foot.style.opacity).toBe("");
    }
  });

  it("leaves the dive at 0 and the styles clean when the context reverts", () => {
    const root = heroFixture();
    build(root).progress(0.6);
    expect(getDive(root)).toBeGreaterThan(0);
    ctx!.revert();
    ctx = undefined;
    expect(getDive(root)).toBe(0);
    const { code, head, surface } = parts(root);
    for (const el of [code, head, ...surface]) {
      expect(el.style.transform).toBe("");
      expect(el.style.opacity).toBe("");
    }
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
