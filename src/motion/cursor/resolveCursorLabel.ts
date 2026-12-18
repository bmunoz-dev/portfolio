import type { Dictionary } from "@/i18n/get-dictionary";

type CursorDict = Dictionary["cursor"];

const FIELDS = "input, textarea, select, [contenteditable='true']";

/**
 * Where the cursor may hint that scrolling moves the page on: the hero, the first screen. Cursor.tsx shows the hint
 * only once the pointer rests there, and never again after the first scroll. Elsewhere the cursor idles as a small
 * square.
 */
const SCROLL_ZONES = "[data-hero]";

export function isScrollZone(target: Element | null): boolean {
  return !!target?.closest(SCROLL_ZONES);
}

/**
 * The labels of whole zones (a section, a page's text), not of something to click. Like the scroll hint, they are
 * quiet: Cursor.tsx shows each only once the pointer rests in its zone, and once per visit, except the RESTING_KEYS.
 */
export const QUIET_KEYS: ReadonlySet<string> = new Set(["explore", "meet", "write", "read"]);

/**
 * The quiet labels that are never spent: READ shows every time the pointer rests on a page's text, since reading is
 * what the visitor keeps doing there.
 */
export const RESTING_KEYS: ReadonlySet<string> = new Set(["read"]);

/** The key of the closest `data-cursor`, when the dictionary has it. */
export function cursorKey(target: Element | null, dict: CursorDict): keyof CursorDict | null {
  const key = target?.closest("[data-cursor]")?.getAttribute("data-cursor");
  return key && Object.prototype.hasOwnProperty.call(dict, key) ? (key as keyof CursorDict) : null;
}

/**
 * The label under the pointer: the closest `data-cursor` key, or the scroll hint in its zone. `allowQuiet` says
 * whether a quiet key may show now; when it may not, its zone shows no label.
 */
export function resolveCursorLabel(
  target: Element | null,
  dict: CursorDict,
  inScrollZone: boolean,
  allowQuiet: (key: string) => boolean = () => true,
): string | null {
  if (!target) return null;
  if (target.closest(FIELDS)) return null;
  const key = cursorKey(target, dict);
  if (key) return QUIET_KEYS.has(key) && !allowQuiet(key) ? null : dict[key];
  return inScrollZone ? dict.scroll : null;
}

export function isFormField(target: Element | null): boolean {
  return !!target?.closest(FIELDS);
}
