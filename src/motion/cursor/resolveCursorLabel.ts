import type { Dictionary } from "@/i18n/get-dictionary";

type CursorDict = Dictionary["cursor"];

const FIELDS = "input, textarea, select, [contenteditable='true']";

/**
 * Where scrolling is what moves the page on: the pinned hero, and the drops section while it is a pinned story
 * stack (`data-stack` is only set in full motion mode). Outside these the cursor idles as a small square.
 */
const SCROLL_ZONES = "[data-hero], [data-stack]";

export function isScrollZone(target: Element | null): boolean {
  return !!target?.closest(SCROLL_ZONES);
}

/**
 * Inside the Lumos stage the wand is the cursor, so the label hides; over the request bar (`data-wand-skip`),
 * controls and anything with its own cursor label it comes back, and so it does while the wand is hidden
 * (`data-wand-hidden`: the page has scrolled, or the pinned hero is descending under the light).
 */
export function isWandZone(target: Element | null): boolean {
  return (
    !!target?.closest("[data-wand]:not([data-wand-hidden])") &&
    !target.closest("[data-wand-skip], [data-cursor], a, button")
  );
}

export function resolveCursorLabel(target: Element | null, dict: CursorDict, inScrollZone: boolean): string | null {
  if (!target) return null;
  if (target.closest(FIELDS)) return null;
  const key = target.closest("[data-cursor]")?.getAttribute("data-cursor");
  if (key && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key as keyof CursorDict];
  return inScrollZone ? dict.scroll : null;
}

export function isFormField(target: Element | null): boolean {
  return !!target?.closest(FIELDS);
}
