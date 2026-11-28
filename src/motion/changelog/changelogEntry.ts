import { gsap, SplitText } from "@/motion/gsap";

/*
 * Changelog entries arrive like notifications: each <li data-changelog-entry> waits off to the right and
 * transparent, slides in when it reaches the viewport, and its [data-changelog-summary] types out.
 * The text is in the DOM the whole time; the typing only animates the opacity of the chars.
 */

/** Longest the typing may take for one entry, in ms. */
export const TYPE_CAP = 900;
const PER_CHAR = 0.012;
const SHIFT = 72;

/** Per-char stagger in seconds: 12 ms a char, shortened so the whole summary types within 900 ms. */
export function typeStagger(chars: number): number {
  return chars > 0 ? Math.min(PER_CHAR, TYPE_CAP / 1000 / chars) : PER_CHAR;
}

/** Parks the entry, waiting below the fold. Opacity only (never visibility), so readers still reach it. */
export function hideEntry(entry: HTMLElement): void {
  gsap.set(entry, { x: SHIFT, opacity: 0 });
}

/**
 * The arrival: slide in from the right, then type the summary. Call inside a gsap.context.
 * The split exists only while typing; when the timeline completes the summary is plain text again,
 * so selection and screen readers get the original text node.
 */
export function buildEntryReveal(entry: HTMLElement): gsap.core.Timeline {
  const summary = entry.querySelector<HTMLElement>("[data-changelog-summary]");
  const tl = gsap.timeline();
  tl.to(entry, { x: 0, opacity: 1, duration: 0.55, ease: "power3.out" }, 0);
  if (!summary) return tl;

  // Words keep the chars of a word on one line; aria "none" leaves the plain text spans readable as they are.
  const split = SplitText.create(summary, { type: "words,chars", charsClass: "char", aria: "none" });
  const chars = split.chars as HTMLElement[];
  const each = typeStagger(chars.length);
  gsap.set(chars, { opacity: 0 });
  // Each char fades over one step, so the last one lands at chars × each ≤ 900 ms.
  tl.to(chars, { id: "type", opacity: 1, duration: each, stagger: each, ease: "none" }, 0.12);
  tl.eventCallback("onComplete", () => split.revert());
  return tl;
}
