import type { Dictionary } from "@/i18n/get-dictionary";

type CursorDict = Dictionary["cursor"];

const FIELDS = "input, textarea, select, [contenteditable='true']";

export function resolveCursorLabel(target: Element | null, dict: CursorDict, inHero: boolean): string | null {
  if (!target) return null;
  if (target.closest(FIELDS)) return null;
  const key = target.closest("[data-cursor]")?.getAttribute("data-cursor");
  if (key && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key as keyof CursorDict];
  return inHero ? dict.scroll : null;
}

export function isFormField(target: Element | null): boolean {
  return !!target?.closest(FIELDS);
}
