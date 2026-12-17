"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./Nav.module.css";

const SECTIONS = ["work", "about", "contact"] as const;
type Section = (typeof SECTIONS)[number];

/** Where a section word leads: spread on the word's link, and on a note that goes to the same place. */
export type LinkTarget = { href: string; "data-astro-reload": "" | undefined };

type Labels = Pick<Dictionary["nav"], "work" | "about" | "contact">;
type Props = {
  lang: Locale; pathname: string;
  labels: Labels;
  /**
   * The menu poster's note beside each word: numbered 01–03 in link order, outside the link. A function gets the
   * word's own link attributes, for a note that leads to the same section.
   */
  notes?: Partial<Record<Section, React.ReactNode | ((target: LinkTarget) => React.ReactNode)>>;
};

/**
 * The section links. On the home page they are in-page anchors (Lenis scrolls them) and the link of the
 * section crossing a line at 40% of the viewport gets aria-current="location"; over the hero (or a section
 * without a link, like Material) none does. Anywhere else they go back to the locale's home and none is current.
 */
export function NavLinks({ lang, pathname, labels, notes }: Props) {
  const home = pathname === `/${lang}` || pathname === `/${lang}/`;
  const base = home ? "" : `/${lang}`;
  const [active, setActive] = useState<Section | null>(null);

  useEffect(() => {
    if (!home || typeof IntersectionObserver === "undefined") return;
    const inBand = new Set<Section>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = e.target.id as Section;
          if (e.isIntersecting) inBand.add(id);
          else inBand.delete(id);
        }
        setActive(SECTIONS.find((id) => inBand.has(id)) ?? null);
      },
      // A thin band 40% down the viewport: one section at a time crosses it.
      { rootMargin: "-40% 0px -59% 0px" },
    );
    for (const id of SECTIONS) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [home]);

  const current = home ? active : null;
  const links: { id: Section; label: string }[] = [
    { id: "work", label: labels.work },
    { id: "about", label: labels.about },
    { id: "contact", label: labels.contact },
  ];

  return (
    <ul className={s.links}>
      {links.map((l, i) => {
        const target: LinkTarget = { href: `${base}#${l.id}`, "data-astro-reload": home ? "" : undefined };
        const note = notes?.[l.id];
        return (
          <li key={l.id} style={{ "--i": i } as React.CSSProperties}>
            <a
              className={s.word}
              {...target}
              aria-current={current === l.id ? "location" : undefined}
              data-cursor="open"
            >
              {l.label}
            </a>
            {note != null && (
              <span className={s.note}>
                <b>{String(i + 1).padStart(2, "0")}</b> {typeof note === "function" ? note(target) : note}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
