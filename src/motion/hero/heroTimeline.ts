import { gsap } from "@/motion/gsap";
import { getScatter, setScatter } from "./scatterStore";

/*
 * Hero choreography. Targets [data-kinetic] .char (one span per letter of the headline, the final dot included),
 * [data-hero-title] (the headline's box) and [data-hero-fade] (prompt and status, route tabs, brief). Only
 * transforms and opacity are animated.
 *
 * Desktop (`full`): the pinned hero scatters. One timeline, 1 unit long, no easing (the pin's scrub smooths it):
 *   0.00–1.00  scatter 0 → 1 (the point cloud opens out to the edges and fades, see scatterStore).
 *   0.10–0.45  the prompt, tabs and brief fade out and drift up 24px.
 *   0.30–0.85  the headline rises 80px; from 0.55 it fades out.
 * Over the first 0.6 of it the x-ray lens opens over the whole frame (XrayLens reads the scatter), so the hero ends
 * as its own source: the revealed code drifts up 30vh across the whole timeline, and its wireframe headline rises
 * and fades with the real one.
 */

/** Every letter the headline renders, in reading order. The final dot is one of them (it carries `.char` too). */
export function getHeroGlyphs(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-kinetic] .char")];
}

/**
 * The scroll-scrubbed timeline for the pinned hero (`full` motion mode). Build it inside a gsap.context: reverting
 * the context restores every style and sets the stage's scatter back to 0.
 */
export function buildHeroScatter(root: HTMLElement): gsap.core.Timeline {
  const title = root.querySelector<HTMLElement>("[data-hero-title]");
  const fade = [...root.querySelectorAll<HTMLElement>("[data-hero-fade]")];
  const code = root.querySelector<HTMLElement>("[data-xray-code]");
  const xhead = root.querySelector<HTMLElement>("[data-xray-head]");
  // Written through a setter, not an onUpdate callback: a ScrollTrigger refresh moves the timeline with callbacks
  // suppressed, and the store must follow it all the same.
  const proxy = {
    get scatter() {
      return getScatter(root);
    },
    set scatter(value: number) {
      setScatter(root, value);
    },
  };

  // However the tweens get reverted, the stage ends gathered: a nested context's cleanup runs with the parent's revert.
  gsap.context(() => () => setScatter(root, 0));

  const tl = gsap.timeline({ defaults: { ease: "none" } });
  tl.fromTo(proxy, { scatter: 0 }, { scatter: 1, duration: 1 }, 0);
  if (fade.length) tl.fromTo(fade, { opacity: 1, y: 0 }, { opacity: 0, y: -24, duration: 0.35 }, 0.1);
  for (const head of [title, xhead]) {
    if (head) tl.fromTo(head, { y: 0 }, { y: -80, duration: 0.55 }, 0.3).fromTo(head, { opacity: 1 }, { opacity: 0, duration: 0.3 }, 0.55);
  }
  // A function value, so a refresh (resize) re-measures the viewport.
  if (code) tl.fromTo(code, { y: 0 }, { y: () => -0.3 * window.innerHeight, duration: 1 }, 0);
  return tl;
}

/**
 * The hero's entrance: one short stagger (≤ 800 ms), every screen size.
 * Only a small nudge from below with a slight tilt: no opacity, so the server-painted headline (the mobile LCP)
 * never disappears.
 */
export function buildHeroEntrance(root: HTMLElement): gsap.core.Timeline {
  const glyphs = getHeroGlyphs(root);
  return gsap.timeline().from(glyphs, {
    yPercent: 18,
    rotation: (i: number) => (i % 2 ? 6 : -6),
    duration: 0.5,
    stagger: { amount: 0.3 },
    ease: "power3.out",
    clearProps: "transform",
  });
}
