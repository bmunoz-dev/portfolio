"use client";

import { useEffect, useState } from "react";
import type { TocItem } from "@/lib/toc";
import s from "./CaseStudy.module.css";

type Props = { items: TocItem[]; label: string };

/**
 * The case study's sections. The current one (the last heading that has scrolled up to the top band: where an
 * anchor jump leaves it, or the top fifth of the viewport) gets aria-current="location", the nav's visual
 * language. Links are plain anchors: Lenis (or the browser) scrolls to the heading, whose scroll-margin-top
 * clears the fixed nav.
 */
export function Toc({ items, label }: Props) {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    const headings = items.map((i) => document.getElementById(i.id)).filter((h): h is HTMLElement => !!h);
    let frame = 0;
    const update = () => {
      frame = 0;
      const margin = headings[0] ? parseFloat(getComputedStyle(headings[0]).scrollMarginTop) || 0 : 0;
      const line = Math.max(margin + 8, window.innerHeight * 0.2);
      let current: string | null = null;
      for (const h of headings) if (h.getBoundingClientRect().top <= line) current = h.id;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [items]);

  return (
    <nav className={s.toc} aria-label={label}>
      <p className={s.tocTitle} aria-hidden="true">
        {label}
      </p>
      <ol className={s.tocList}>
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} data-astro-reload="" aria-current={active === i.id ? "location" : undefined} data-cursor="open">
              {i.text}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
