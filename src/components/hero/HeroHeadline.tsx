"use client";

import { useLayoutEffect, useRef } from "react";
import { useMotion } from "@/motion/MotionProvider";
import { scrambleChars } from "@/motion/hero/scramble";
import s from "./Hero.module.css";

type Props = {
  lines: [string, string];
  accessibleName: string;
  /** Announce the lines: only once the user has picked a route, so nothing is read out on page load. */
  announce: boolean;
};

/** One headline line, one span per letter; the closing "." of line 2 is the accent dot. */
function Line({ text, kinetic, withDot }: { text: string; kinetic: "L1" | "L2"; withDot: boolean }) {
  const letters = [...text];
  return (
    <span data-kinetic={kinetic} className={kinetic === "L2" ? `${s.line} ${s.outline}` : s.line}>
      {letters.map((c, i) => {
        if (c === " ") return <span key={i}>{"\u00a0"}</span>;
        const isDot = withDot && c === "." && i === letters.length - 1;
        return isDot ? (
          <span key={i} className={`char ${s.dot}`} data-kinetic-dot>
            .
          </span>
        ) : (
          <span key={i} className="char">
            {c}
          </span>
        );
      })}
    </span>
  );
}

/**
 * The two-line headline. The h1's name stays the same on every route; what each route says is announced in a
 * separate live region, which stays empty until the user picks a route. When the lines change the letters flap into place (never on the first render, never with
 * reduced motion).
 */
export function HeroHeadline({ lines, accessibleName, announce }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  const key = lines.join("|");
  const shown = useRef(key);
  const { reduced } = useMotion();

  useLayoutEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    const h1 = ref.current;
    if (reduced || !h1) return;
    return scrambleChars([...h1.querySelectorAll<HTMLElement>("[data-kinetic] .char")]);
  }, [key, reduced]);

  return (
    <>
      <h1 id="hero-title" ref={ref} className={s.headline}>
        <span className="visually-hidden">{accessibleName}</span>
        {/* Keyed by text: a new line gets new nodes, so a cancelled flap only ever writes into the old ones. */}
        <span aria-hidden="true">
          <Line key={`1:${lines[0]}`} text={lines[0]} kinetic="L1" withDot={false} />
          <Line key={`2:${lines[1]}`} text={lines[1]} kinetic="L2" withDot />
        </span>
      </h1>
      <p className="visually-hidden" aria-live="polite" data-hero-headline-live>
        {announce ? lines.join(" ") : ""}
      </p>
    </>
  );
}
