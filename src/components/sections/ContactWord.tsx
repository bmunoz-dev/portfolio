"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { fitSize, fitWdth, WDTH_MIN } from "@/motion/drops/fitRows";
import s from "./Contact.module.css";

type Props = { id: string; num: string; word: string };

/** Desktop: the word may take at most this share of the window's height, so the section stays one screen. */
const HEIGHT_SHARE = 0.39;

/**
 * The section title as one row of outlined Anybody that runs edge to edge (the drops' fit, with one row).
 * Measured on the client once the font is in and again on every resize of the heading or the window; it writes
 * `--fs` (on the heading and its section, for the form's overlap) and `--wd`.
 * Each letter carries its index in `--i` and the heading the count in `--n`: Contact.module.css fills them
 * one by one while the form is sending. Screen readers get the number and the word once.
 */
export function ContactWord({ id, num, word }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  const letters = [...word.toUpperCase()];

  useEffect(() => {
    const h = ref.current;
    const row = h?.querySelector<HTMLElement>("[data-letters]");
    if (!h || !row) return;
    let cancelled = false;
    let raf = 0;

    const widthAt = (wd: number) => {
      row.style.setProperty("--wd", String(wd));
      return row.offsetWidth;
    };
    const measure = () => {
      const width = h.clientWidth;
      if (cancelled || !width) return;
      const cap = window.matchMedia("(min-width: 1024px)").matches ? window.innerHeight * HEIGHT_SHARE : Infinity;
      h.style.setProperty("--fs", "100px");
      const size = Math.min(cap, fitSize({ width, height: Infinity }, widthAt(WDTH_MIN), 1));
      h.style.setProperty("--fs", `${size}px`);
      // The section needs the size too: the form block rises a share of it over the word.
      h.closest("section")?.style.setProperty("--fs", `${size}px`);
      row.style.setProperty("--wd", String(fitWdth(widthAt, width)));
      h.setAttribute("data-fit", "");
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    // A face that swaps in later changes the letters, even if the box did not resize; the height cap
    // follows the window, whose height can change without resizing the heading.
    document.fonts?.addEventListener("loadingdone", schedule);
    window.addEventListener("resize", schedule);
    void (document.fonts?.ready ?? Promise.resolve()).catch(() => {}).then(() => {
      if (cancelled) return;
      measure();
      ro?.observe(h);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      document.fonts?.removeEventListener("loadingdone", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [word]);

  return (
    <h2 ref={ref} id={id} className={s.word} data-contact-word style={{ "--n": letters.length } as CSSProperties}>
      <span className={s.num}>{num}</span> <span className="visually-hidden">{word}</span>
      <span className={s.letters} data-letters aria-hidden="true">
        {letters.map((c, i) => (
          <span key={i} className={s.letter} data-letter style={{ "--i": i } as CSSProperties}>
            {c}
          </span>
        ))}
      </span>
    </h2>
  );
}
