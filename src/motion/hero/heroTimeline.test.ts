// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { gsap } from "@/motion/gsap";
import { buildHeroEntrance, buildHeroTimeline } from "./heroTimeline";

// Mirrors the DOM hooks Hero.tsx renders (Task 3).
function heroFixture(): HTMLElement {
  const root = document.createElement("section");
  root.setAttribute("data-hero", "");
  root.innerHTML = `
    <h1><span class="visually-hidden">Backend</span><span aria-hidden="true">
      <span data-kinetic="BACK">Back</span><br />
      <span data-kinetic="END">End</span><span data-kinetic-dot>.</span>
    </span></h1>
    <div data-spec-label>SPEC</div>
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
  it("splits both words into chars and has a positive duration", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    expect(root.querySelectorAll("[data-kinetic] .char").length).toBe(7); // B A C K E N D
    expect(tl.duration()).toBeGreaterThan(0);
  });

  it("keeps rotation within ±90° and scale within 0.6–1.8 at every point of the scrub", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    const chars = [...root.querySelectorAll<HTMLElement>("[data-kinetic] .char")];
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

  it("resolves with the letters exiting up-left and the foot untouched", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    tl.progress(1);
    for (const c of root.querySelectorAll<HTMLElement>("[data-kinetic] .char")) {
      expect(Number(gsap.getProperty(c, "x"))).toBeLessThan(0);
      expect(Number(gsap.getProperty(c, "y"))).toBeLessThan(0);
    }
    const foot = root.querySelector<HTMLElement>("[data-hero-foot]")!;
    expect(foot.style.transform).toBe("");
    expect(foot.style.opacity).toBe("");
  });

  it("counter-moves the SPEC label and the pill against the letters", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    tl.progress(0.45);
    const label = root.querySelector<HTMLElement>("[data-spec-label]")!;
    const cta = root.querySelector<HTMLElement>("[data-hero-cta]")!;
    expect(Number(gsap.getProperty(label, "y"))).toBeGreaterThan(0);
    expect(Number(gsap.getProperty(cta, "x"))).toBeGreaterThan(0);
  });

  it("sends the SPEC label out with the letters: up and faded by the end of the scrub", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroTimeline(root);
    }, root);
    const label = root.querySelector<HTMLElement>("[data-spec-label]")!;
    tl.progress(0.5);
    expect(Number(gsap.getProperty(label, "opacity"))).toBe(1);
    tl.progress(1);
    expect(Number(gsap.getProperty(label, "y"))).toBeLessThan(0);
    expect(Number(gsap.getProperty(label, "opacity"))).toBe(0);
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

  it("restores the server DOM when the context reverts", () => {
    const root = heroFixture();
    const before = root.querySelector("[data-kinetic='END']")!.innerHTML;
    ctx = gsap.context(() => {
      buildHeroTimeline(root).progress(0.6);
    }, root);
    ctx.revert();
    ctx = undefined;
    expect(root.querySelectorAll(".char").length).toBe(0);
    expect(root.querySelector("[data-kinetic='END']")!.innerHTML).toBe(before);
    expect(root.querySelector<HTMLElement>("[data-spec-label]")!.style.transform).toBe("");
  });
});

describe("buildHeroEntrance", () => {
  it("never hides the server-painted letters: no opacity, only small offsets", () => {
    const root = heroFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildHeroEntrance(root);
    }, root);
    const glyphs = [...root.querySelectorAll<HTMLElement>("[data-kinetic] .char, [data-kinetic-dot]")];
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
    expect(root.querySelectorAll("[data-kinetic] .char").length).toBe(7);
    expect(tl.duration()).toBeGreaterThan(0);
    expect(tl.duration()).toBeLessThanOrEqual(0.8);
  });
});
