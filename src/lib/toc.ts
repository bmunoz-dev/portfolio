import { slugify } from "./slug";

export type TocItem = { id: string; text: string };

/** Plain text of a markdown heading, as it reads once rendered (links, emphasis and code marks removed). */
function plain(md: string): string {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/(\*|_)(.+?)\1/g, "$2")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * The `## ` sections of a drop's MDX body, in order, for the case study's table of contents. Each id is the
 * one the MDX h2 component gives that heading: the same slugify over the same text (see headingId).
 */
export function tocFromMdx(source: string): TocItem[] {
  const items: TocItem[] = [];
  let fence: string | null = null;
  for (const line of source.split(/\r?\n/)) {
    const marker = /^\s{0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (marker) {
      if (!fence) fence = marker[0];
      else if (marker[0] === fence) fence = null;
      continue;
    }
    if (fence) continue;
    const m = /^\s{0,3}##\s+(.+?)(?:\s+#+)?\s*$/.exec(line);
    if (!m) continue;
    const text = plain(m[1]);
    const id = slugify(text);
    if (id) items.push({ id, text });
  }
  return items;
}
