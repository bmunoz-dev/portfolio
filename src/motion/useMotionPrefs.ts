"use client";

import { useEffect, useState } from "react";

export type MotionPrefs = { reduced: boolean; finePointer: boolean; wide: boolean; full: boolean };

// Conservative state for the server and the first client render (no hydration mismatch).
export const SERVER_PREFS: MotionPrefs = { reduced: true, finePointer: false, wide: false, full: false };

const Q_REDUCED = "(prefers-reduced-motion: reduce)";
const Q_FINE = "(hover: hover) and (pointer: fine)";
const Q_WIDE = "(min-width: 768px)";

function read(): MotionPrefs {
  const reduced = window.matchMedia(Q_REDUCED).matches;
  const finePointer = window.matchMedia(Q_FINE).matches;
  const wide = window.matchMedia(Q_WIDE).matches;
  return { reduced, finePointer, wide, full: !reduced && finePointer && wide };
}

export function useMotionPrefs(): MotionPrefs {
  const [prefs, setPrefs] = useState<MotionPrefs>(SERVER_PREFS);

  useEffect(() => {
    const update = () =>
      setPrefs((prev) => {
        const next = read();
        return prev.reduced === next.reduced && prev.finePointer === next.finePointer && prev.wide === next.wide ? prev : next;
      });
    const lists = [Q_REDUCED, Q_FINE, Q_WIDE].map((q) => window.matchMedia(q));
    lists.forEach((l) => l.addEventListener("change", update));
    update();
    return () => lists.forEach((l) => l.removeEventListener("change", update));
  }, []);

  return prefs;
}
