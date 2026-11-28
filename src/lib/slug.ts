import type { ReactNode } from "react";

/** Lowercase, accent-free, hyphen-separated id fragment for a heading. */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function textOf(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (typeof node === "object" && "props" in node) return textOf((node.props as { children?: ReactNode }).children);
  return "";
}

/** Anchor id for a heading's children, or undefined when they hold no text. */
export function headingId(children: ReactNode): string | undefined {
  return slugify(textOf(children)) || undefined;
}
