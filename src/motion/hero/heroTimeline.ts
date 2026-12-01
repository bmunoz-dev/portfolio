import { gsap } from "@/motion/gsap";

/*
 * Kinetic hero choreography. Targets the DOM hooks Hero.tsx renders:
 * [data-kinetic] .char (one span per letter, the final dot included), [data-hero-cta].
 * Only transforms and opacity are animated. [data-hero-foot] is never touched so the live status stays readable.
 *
 * One timeline, 1 unit long, scrubbed by the pin (HeroKinetic):
 *   0.00–0.48  scatter: the letters drift apart, rotate and change scale; the pill counter-moves.
 *   0.48–0.52  hold: the scattered composition reads for a beat.
 *   0.52–1.00  resolve: the letters and then the pill + CV link stream out up-left (left-most first), and all of them fade at the end.
 */

const frac = (v: number) => v - Math.floor(v);

/**
 * Scattered composition for glyph `i` of `n`: where its centre lands on the stage (fractions of the viewport, which
 * the pinned hero fills), its rotation (±80°) and scale (0.65–1.75). A golden-ratio sequence, not random, so every
 * scrub is identical and any headline length gets a spread-out, in-bounds layout.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- `n` is part of the contract; the sequence needs only `i`.
export function scatterFor(i: number, n: number): { x: number; y: number; r: number; s: number } {
  return {
    x: 0.12 + 0.76 * frac(i * 0.618034),
    y: 0.3 + 0.5 * frac(i * 0.414214 + 0.37),
    r: ((i * 47) % 161) - 80,
    s: 0.65 + 1.1 * frac(i * 0.381966),
  };
}

// Resolve: every glyph streams out through the top-left corner, nearly upright, left-most first.
const EXIT = { x: -0.18, y: -0.3, r: -12, s: 0.8 };

const vw = () => window.innerWidth;
const vh = () => window.innerHeight;

/** Untransformed centre of `el` relative to `root` (offset* ignore transforms, so this is the glyph's home). */
function homeCenter(el: HTMLElement, root: HTMLElement) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let n: Element | null = el; n instanceof HTMLElement && n !== root; n = n.offsetParent) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y };
}

/** Every letter the headline renders, in reading order. The final dot is one of them (it carries `.char` too). */
export function getHeroGlyphs(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>("[data-kinetic] .char")];
}

/** The scroll-scrubbed timeline for the pinned hero (`full` motion mode). */
export function buildHeroTimeline(root: HTMLElement): gsap.core.Timeline {
  const glyphs = getHeroGlyphs(root);
  const n = glyphs.length;
  const cta = root.querySelector<HTMLElement>("[data-hero-cta]");

  const tl = gsap.timeline({ defaults: { ease: "none" } });

  // Glyphs pivot on their own centre and never fade until the very end of the exit.
  gsap.set(glyphs, { transformOrigin: "50% 55%", force3D: true });

  const home = (i: number) => homeCenter(glyphs[i], root);

  tl.to(
    glyphs,
    {
      x: (i: number) => scatterFor(i, n).x * vw() - home(i).x,
      y: (i: number) => scatterFor(i, n).y * vh() - home(i).y,
      rotation: (i: number) => scatterFor(i, n).r,
      scale: (i: number) => scatterFor(i, n).s,
      duration: 0.44,
      ease: "sine.inOut",
      stagger: { amount: 0.05 },
    },
    0,
  );

  tl.to(
    glyphs,
    {
      x: (i: number) => (EXIT.x - (i / n) * 0.16) * vw() - home(i).x,
      y: (i: number) => (EXIT.y - (i % 3) * 0.06) * vh() - home(i).y,
      rotation: EXIT.r,
      scale: EXIT.s,
      duration: 0.4,
      ease: "power1.in",
      stagger: { amount: 0.08 },
    },
    0.52,
  ).to(glyphs, { opacity: 0, duration: 0.1, stagger: { amount: 0.08 } }, 0.82);

  // Counter-movement: the pill and the CV link slide right while the letters scatter, then follow them out up-left. autoAlpha (not
  // opacity) so the faded CV link also leaves the tab order; scrolling back brings both in again.
  if (cta) {
    tl.to(cta, { x: () => 0.06 * vw(), duration: 0.46, ease: "sine.inOut" }, 0)
      .to(cta, { x: () => -0.45 * vw(), y: () => -0.35 * vh(), rotation: -8, duration: 0.4, ease: "power1.in" }, 0.56)
      .to(cta, { autoAlpha: 0, duration: 0.1 }, 0.86);
  }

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
