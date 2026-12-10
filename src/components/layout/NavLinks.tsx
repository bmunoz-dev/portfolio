"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./Nav.module.css";

const SECTIONS = ["work", "changelog", "about", "contact"] as const;
type Section = (typeof SECTIONS)[number];

type Labels = Pick<Dictionary["nav"], "work" | "experience" | "about" | "contact">;
type Props = {
  lang: Locale;
  labels: Labels;
  /** The menu poster's note beside each word: numbered 01–04 in link order, outside the link. */
  notes?: Partial<Record<Section, React.ReactNode>>;
};

/**
 * The section links. On the home page they are in-page anchors (Lenis scrolls them) and the link of the
 * section crossing a line at 40% of the viewport gets aria-current="location"; over the hero (or a section
 * without a link, like Material) none does. Anywhere else they go back to the locale's home and none is current.
 */
export function NavLinks({ lang, labels, notes }: Props) {
  const pathname = usePathname();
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
    { id: "changelog", label: labels.experience },
    { id: "about", label: labels.about },
    { id: "contact", label: labels.contact },
  ];

  return (
    <ul className={s.links}>
      {links.map((l, i) => (
        <li key={l.id} style={{ "--i": i } as React.CSSProperties}>
          <a href={`${base}#${l.id}`} aria-current={current === l.id ? "location" : undefined} data-cursor="open">
            {l.label}
          </a>
          {notes?.[l.id] != null && (
            <span className={s.note}>
              <b>{String(i + 1).padStart(2, "0")}</b> {notes[l.id]}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
