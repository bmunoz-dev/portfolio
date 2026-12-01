import { gsap } from "@/motion/gsap";
import { getDive, setDive } from "./diveStore";

/*
 * Hero choreography. Targets the DOM hooks the hero renders: [data-kinetic] .char (one span per letter, the final dot
 * included), [data-hero-surface] (request bar, status line, headline, tagline + CTA), and in the revealed layer
 * [data-xray-code] and [data-xray-head]. Only transforms and opacity are animated. [data-hero-foot] is never touched
 * so the live status stays readable.
 *
 * Desktop (`full`): the pinned hero descends under the wand's light. One timeline, 1 unit long, no easing (the pin's
 * scrub smooths it), scrubbed by the pin (HeroKinetic):
 *   0.00–1.00  dive 0 → 1 (the Lumos wand opens its light from it, see diveStore) and the revealed code drifts up 38vh.
 *   0.20–1.00  the outlined headline grows 5%; from 0.55 it rises 36px, and from 0.72 it fades out.
 *   0.40–0.62  the surface dims to 10%.
 */

/** Every letter the headline renders, in reading order. The final dot is one of them (it carries `.char` too). */
export function getHeroGlyphs(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-kinetic] .char")];
}

/**
 * The scroll-scrubbed timeline for the pinned hero (`full` motion mode). Build it inside a gsap.context: reverting
 * the context restores every style and sets the stage's dive back to 0.
 */
export function buildHeroDive(root: HTMLElement): gsap.core.Timeline {
  const code = root.querySelector<HTMLElement>("[data-xray-code]");
  const head = root.querySelector<HTMLElement>("[data-xray-head]");
  const surface = [...root.querySelectorAll<HTMLElement>("[data-hero-surface]")];
  // The dive is written through a setter, not an onUpdate callback: a ScrollTrigger refresh (fonts, resize, a reload
  // half way down) moves the timeline with callbacks suppressed, and the store must follow it all the same.
  const proxy = {
    get dive() {
      return getDive(root);
    },
    set dive(value: number) {
      setDive(root, value);
    },
  };

  // However the tweens get reverted, the stage ends at the top: a nested context's cleanup runs with the parent's revert.
  gsap.context(() => () => setDive(root, 0));

  const tl = gsap.timeline({ defaults: { ease: "none" } });
  tl.fromTo(proxy, { dive: 0 }, { dive: 1, duration: 1 }, 0);

  // fromTo everywhere: explicit start values, so re-measuring on a refresh (invalidateOnRefresh) mid-pin is harmless.
  if (code) tl.fromTo(code, { y: 0 }, { y: () => -0.38 * window.innerHeight, duration: 1 }, 0);

  if (head) {
    gsap.set(head, { transformOrigin: "42% 50%" });
    tl.fromTo(head, { scale: 1 }, { scale: 1.05, duration: 0.8 }, 0.2)
      .fromTo(head, { y: 0 }, { y: -36, duration: 0.45 }, 0.55)
      .fromTo(head, { opacity: 1 }, { opacity: 0, duration: 0.28 }, 0.72);
  }

  if (surface.length) tl.fromTo(surface, { opacity: 1 }, { opacity: 0.1, duration: 0.22 }, 0.4);

  return tl;
}

/**
 * Simplified mode (touch or narrow viewports): no pin, one short entrance stagger (≤ 800 ms).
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
