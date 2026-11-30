import { gsap, SplitText } from "@/motion/gsap";

/*
 * Kinetic hero choreography. Targets the DOM hooks Hero.tsx renders:
 * [data-kinetic="BACK"|"END"] (split into .char), [data-kinetic-dot], [data-spec-label], [data-hero-cta].
 * Only transforms and opacity are animated. [data-hero-foot] is never touched so the live status stays readable.
 *
 * One timeline, 1 unit long, scrubbed by the pin (HeroKinetic):
 *   0.00–0.48  scatter: the letters drift apart, rotate and change scale; label + pill counter-move.
 *   0.48–0.52  hold: the scattered composition reads for a beat.
 *   0.52–1.00  resolve: the letters and then the pill + CV link stream out up-left (left-most first), the label
 *              lifts out up-right, and all of them fade at the end.
 */

// Scattered composition for B A C K E N D and the dot: where each glyph's centre lands on the stage
// (fractions of the viewport, which the pinned hero fills), its rotation (±90° max) and scale (0.6–1.8).
// Hand-placed, not random, so every scrub is identical: the letters fill the empty centre of the hero,
// clear of the SPEC label (top right) and the foot (bottom), with the dot closing the phrase bottom right.
const SCATTER: ReadonlyArray<{ x: number; y: number; r: number; s: number }> = [
  { x: 0.17, y: 0.3, r: -24, s: 1.4 }, // B
  { x: 0.34, y: 0.15, r: 32, s: 0.75 }, // A
  { x: 0.49, y: 0.4, r: -64, s: 1.8 }, // C
  { x: 0.69, y: 0.2, r: 84, s: 0.9 }, // K
  { x: 0.31, y: 0.77, r: 16, s: 1.5 }, // E
  { x: 0.55, y: 0.74, r: -40, s: 0.65 }, // N
  { x: 0.76, y: 0.62, r: 58, s: 1.25 }, // D
  { x: 0.9, y: 0.8, r: 0, s: 1.2 }, // .
];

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

/** Splits BACK and END into `.char` spans. Call inside a gsap.context so revert() restores the server DOM. */
export function splitHeroChars(root: HTMLElement): HTMLElement[] {
  const words = root.querySelectorAll<HTMLElement>("[data-kinetic]");
  // The letters sit inside an aria-hidden wrapper; the h1 name comes from its visually hidden label.
  const split = SplitText.create(words, { type: "chars", charsClass: "char", tag: "span", aria: "none" });
  return split.chars as HTMLElement[];
}

/** The scroll-scrubbed timeline for the pinned hero (`full` motion mode). */
export function buildHeroTimeline(root: HTMLElement): gsap.core.Timeline {
  const chars = splitHeroChars(root);
  const dot = root.querySelector<HTMLElement>("[data-kinetic-dot]");
  const glyphs = dot ? [...chars, dot] : chars;
  const label = root.querySelector<HTMLElement>("[data-spec-label]");
  const cta = root.querySelector<HTMLElement>("[data-hero-cta]");

  const tl = gsap.timeline({ defaults: { ease: "none" } });

  // Glyphs pivot on their own centre and never fade until the very end of the exit.
  gsap.set(glyphs, { transformOrigin: "50% 55%", force3D: true });

  const home = (i: number) => homeCenter(glyphs[i], root);

  tl.to(
    glyphs,
    {
      x: (i: number) => SCATTER[i].x * vw() - home(i).x,
      y: (i: number) => SCATTER[i].y * vh() - home(i).y,
      rotation: (i: number) => SCATTER[i].r,
      scale: (i: number) => SCATTER[i].s,
      duration: 0.44,
      ease: "sine.inOut",
      stagger: 0.006,
    },
    0,
  );

  tl.to(
    glyphs,
    {
      x: (i: number) => (EXIT.x - i * 0.02) * vw() - home(i).x,
      y: (i: number) => (EXIT.y - (i % 3) * 0.06) * vh() - home(i).y,
      rotation: EXIT.r,
      scale: EXIT.s,
      duration: 0.4,
      ease: "power1.in",
      stagger: 0.012,
    },
    0.52,
  ).to(glyphs, { opacity: 0, duration: 0.1, stagger: 0.012 }, 0.84);

  // Counter-movement: the tag sways down like a hanging label while the letters scatter, then leaves with them:
  // it lifts out through the top right (its own corner) and fades on the letters' beat. The resolved hero keeps
  // only the tagline and the foot.
  if (label) {
    tl.to(label, { x: () => 0.025 * vw(), y: () => 0.14 * vh(), rotation: 5, duration: 0.46, ease: "sine.inOut" }, 0)
      .to(label, { x: () => 0.1 * vw(), y: () => -0.6 * vh(), rotation: 14, duration: 0.4, ease: "power1.in" }, 0.52)
      .to(label, { opacity: 0, duration: 0.1 }, 0.84);
  }
  // The pill and the CV link slide right while the letters scatter, then follow them out up-left. autoAlpha (not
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
  const chars = splitHeroChars(root);
  const dot = root.querySelector<HTMLElement>("[data-kinetic-dot]");
  const glyphs = dot ? [...chars, dot] : chars;
  return gsap.timeline().from(glyphs, {
    yPercent: 18,
    rotation: (i: number) => (i % 2 ? 6 : -6),
    duration: 0.5,
    stagger: 0.04,
    ease: "power3.out",
    clearProps: "transform",
  });
}
