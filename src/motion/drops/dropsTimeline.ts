import { gsap } from "@/motion/gsap";

/*
 * Story-stack choreography for the pinned drops (`full` motion mode). Targets the DOM DropsStack renders:
 * [data-drop] cards stacked in one grid cell, one [data-progress] bar (with a [data-progress-fill]) per card, and one
 * [data-drop-info] panel per card in the left column.
 *
 * One timeline, one unit per card, scrubbed by the pin. Unit i is card i's "story":
 *   bar i fills linearly across the whole unit;
 *   for i ≥ 1, card i slides up over the stack during the first SLIDE of the unit, while every card under it
 *   steps one level back: the one just covered scales to 0.94 and dims to 60%, deeper ones keep receding,
 *   each lifted so its top edge peeks out above the card in front of it.
 * Only transform and opacity are animated, so the compositor moves the cards without repainting them: a covered card
 * is dimmed by a black shade laid over it ([data-drop-shade], added here) at 40% opacity, which looks the same as
 * brightness(0.6). The bars are painted from the playhead (data-progress + scaleX). The info panel of the card on top
 * is marked data-active, and Drops.module.css crossfades the panels in a fixed time.
 */

/** How a card looks once it's covered (depth 1); deeper cards repeat the step. */
export const COVERED = { scale: 0.94, brightness: 0.6, lift: 14 } as const;
const SLIDE = 0.45;

/** Fill of bar `i` (0–1) when the playhead is at `t` units. */
export function barProgress(t: number, i: number): number {
  return Math.min(1, Math.max(0, t - i));
}

/** Index of the card on top at `t` units: card i takes over halfway through its slide. */
export function activeCard(t: number, n: number): number {
  let a = 0;
  for (let i = 1; i < n; i++) if (t >= i + SLIDE / 2) a = i;
  return a;
}

const depthState = (d: number) => ({
  scale: 1 - (1 - COVERED.scale) * d,
  y: -COVERED.lift * d,
});

/** The shade's opacity over a card at depth d: black at 1 - brightness darkens it like brightness() would. */
const shadeState = (d: number) => ({ opacity: d > 0 ? 1 - COVERED.brightness : 0 });

const SHADE = "data-drop-shade";

/** Undo what the timeline writes outside GSAP's own records: call it after reverting the timeline's context. */
export function clearDropsState(root: HTMLElement): void {
  for (const c of root.querySelectorAll<HTMLElement>("[data-drop]")) {
    c.removeAttribute("data-covered");
    c.style.removeProperty("--open");
    c.querySelector(`:scope > [${SHADE}]`)?.remove();
  }
  for (const el of root.querySelectorAll<HTMLElement>("[data-drop-info]")) el.removeAttribute("data-active");
}

export function buildDropsTimeline(root: HTMLElement, onActive?: (index: number) => void): gsap.core.Timeline {
  const cards = [...root.querySelectorAll<HTMLElement>("[data-drop]")];
  const infos = [...root.querySelectorAll<HTMLElement>("[data-drop-info]")];
  const bars = [...root.querySelectorAll<HTMLElement>("[data-progress]")].map((bar) => ({
    bar,
    fill: bar.querySelector<HTMLElement>("[data-progress-fill]"),
  }));
  const n = cards.length;
  const shades = cards.map((c) => {
    const el = c.querySelector<HTMLElement>(`:scope > [${SHADE}]`) ?? document.createElement("span");
    el.setAttribute(SHADE, "");
    el.setAttribute("aria-hidden", "true");
    c.append(el);
    return el;
  });

  const paint = (t: number) =>
    bars.forEach(({ bar, fill }, i) => {
      const p = barProgress(t, i);
      bar.setAttribute("data-progress", String(Math.round(p * 1000) / 1000));
      if (fill) fill.style.transform = `scaleX(${p})`;
    });

  let active = -1;
  const report = (t: number) => {
    const a = activeCard(t, n);
    if (a !== active) {
      active = a;
      // Every card under the one on top is drawn in outline.
      cards.forEach((c, i) => c.toggleAttribute("data-covered", i < a));
      // The left column shows the info of the card on top.
      infos.forEach((el, i) => el.toggleAttribute("data-active", i === a));
      onActive?.(a);
    }
  };

  const tl = gsap.timeline({
    defaults: { ease: "none" },
    onUpdate: () => {
      paint(tl.time());
      report(tl.time());
    },
  });

  // Cards shrink towards their top edge, so a covered card's border stays visible above the next one.
  gsap.set(cards, { transformOrigin: "50% 0%", force3D: true, ...depthState(0) });
  gsap.set(shades, shadeState(0));
  // Waiting cards sit a full viewport below their slot, out of the (clipped) pinned section.
  const below = () => window.innerHeight;
  if (n > 1) gsap.set(cards.slice(1), { y: below });

  // The name of a card opens (--open 0 → 1, read by Drops.module.css) as the card slides in; the first is open.
  gsap.set(cards, { "--open": (i: number) => (i === 0 ? 1 : 0) });

  for (let i = 1; i < n; i++) {
    tl.fromTo(cards[i], { y: below }, { y: 0, duration: SLIDE, ease: "power2.out", immediateRender: false }, i);
    tl.fromTo(cards[i], { "--open": 0 }, { "--open": 1, duration: SLIDE, ease: "power2.inOut", immediateRender: false }, i);
    for (let j = 0; j < i; j++) {
      tl.fromTo(cards[j], depthState(i - 1 - j), { ...depthState(i - j), duration: SLIDE, ease: "power2.out", immediateRender: false }, i);
      tl.fromTo(shades[j], shadeState(i - 1 - j), { ...shadeState(i - j), duration: SLIDE, ease: "power2.out", immediateRender: false }, i);
    }
  }
  // Pad to one unit per card: the last story needs its own stretch of scroll for its bar.
  tl.to({}, { duration: n }, 0);

  paint(0);
  report(0);
  return tl;
}
