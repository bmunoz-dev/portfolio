"use client";

import { useSyncExternalStore } from "react";

type Part = "date" | "year";

const pad = (n: number) => String(n).padStart(2, "0");
const format = (d: Date, part: Part) =>
  part === "year" ? String(d.getUTCFullYear()) : `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`;

const subscribe = () => () => {};

/**
 * Today's date in UTC. The static HTML (and hydration) use `built`, the server render time; right after
 * hydration React swaps in the visitor's current UTC date. suppressHydrationWarning covers only this text node.
 */
export function UtcDate({ part, built }: { part: Part; built: string }) {
  const text = useSyncExternalStore(
    subscribe,
    () => format(new Date(), part),
    () => format(new Date(built), part),
  );
  return <span suppressHydrationWarning>{text}</span>;
}
