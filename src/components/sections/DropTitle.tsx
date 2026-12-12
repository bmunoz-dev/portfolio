"use client";

import { useEffect, useRef } from "react";
import { fitSize, fitWdth, WDTH_MIN } from "@/motion/drops/fitRows";

type Props = { title: string; rows: string[]; className?: string; rowsClassName?: string };

/**
 * A drop's name as a "Carta": the rows share one font size and each stretches on the wdth axis to fill its box.
 * Measured on the client once the font is in and again on every resize; it writes `--fs` on the heading and
 * `--wd` on each row (in the pinned panel the active card's rows open towards it through `--open`, see Drops.module.css).
 * Screen readers get the title once, from the hidden copy; the rows are presentational.
 */
export function DropTitle({ title, rows, className, rowsClassName }: Props) {
  const ref = useRef<HTMLHeadingElement>(null);
  // The rows' text, not the array: a parent re-render with equal rows must not set the measuring up again.
  const key = rows.join("\u0000");

  useEffect(() => {
    const h = ref.current;
    const box = h?.querySelector<HTMLElement>("[data-rows]");
    if (!h || !box) return;
    const els = [...box.querySelectorAll<HTMLElement>("[data-row]")];
    let cancelled = false;
    let raf = 0;
    let visibility: IntersectionObserver | undefined;

    // Layout width of a row at a given wdth, fully open: offsetWidth ignores the card's scale in the stack.
    const widthAt = (el: HTMLElement, wd: number) => {
      el.style.setProperty("--wd", String(wd));
      return el.offsetWidth;
    };

    const measure = () => {
      // The box is read once: widening one row must not change what the next row fits to.
      const width = box.clientWidth;
      const height = box.clientHeight;
      if (cancelled || !width || !height) return;
      h.setAttribute("data-measuring", "");
      h.style.setProperty("--fs", "100px");
      const widest = Math.max(...els.map((el) => widthAt(el, WDTH_MIN)));
      const size = fitSize({ width, height }, widest, els.length);
      h.style.setProperty("--fs", `${size}px`);
      for (const el of els) el.style.setProperty("--wd", String(fitWdth((wd) => widthAt(el, wd), width)));
      h.removeAttribute("data-measuring");
      h.setAttribute("data-fit", "");
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(measure);
    };

    const ro = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    const start = () => {
      // A face that swaps in later changes the rows, even if the box did not resize.
      document.fonts?.addEventListener("loadingdone", schedule);
      void (document.fonts?.ready ?? Promise.resolve()).catch(() => {}).then(() => {
        if (cancelled) return;
        measure();
        ro?.observe(box);
      });
    };

    const section = h.closest("[data-drops]");
    if (section && typeof IntersectionObserver !== "undefined" && window.matchMedia("(max-width: 767px)").matches) {
      // The plain list is below the first screen on phones. Fit its titles as the reader approaches.
      visibility = new IntersectionObserver(([entry]) => {
        if (cancelled || !entry.isIntersecting) return;
        visibility?.disconnect();
        start();
      }, { rootMargin: "0px 0px -15% 0px" });
      visibility.observe(section);
    } else {
      start();
    }
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      ro?.disconnect();
      visibility?.disconnect();
      document.fonts?.removeEventListener("loadingdone", schedule);
    };
  }, [key]);

  return (
    <h3 ref={ref} className={className}>
      <span className="visually-hidden">{title}</span>
      <span className={rowsClassName} data-rows aria-hidden="true">
        {rows.map((r, i) => (
          <span key={i} data-row>
            {r}
          </span>
        ))}
      </span>
    </h3>
  );
}
