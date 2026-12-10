"use client";

import { useEffect, useMemo, useRef } from "react";
import { useMotion } from "@/motion/MotionProvider";
import s from "./Hero.module.css";
import { hoverCurve, letterShare, nameRows, restCurve } from "./nameRows";

type Cell = { el: HTMLElement; glyph: HTMLElement; row: 0 | 1; x: number; w: number; size: number; cap: number; share: number };

/**
 * The name, after gehry.getty.edu: two rows in one block, every letter keeping its own width and stretching in
 * height to a soft boundary between the rows. Only while the pointer hovers does the boundary rise under it and
 * follow it; when it leaves, the letters settle back. Decorative: the h1 carries the name as text.
 */
export function HeroName({ name }: { name: string }) {
  const letters = useMemo(() => nameRows(name), [name]);
  const markRef = useRef<HTMLSpanElement>(null);
  const { reduced } = useMotion();

  useEffect(() => {
    const mark = markRef.current;
    if (!mark) return;
    const els = [...mark.querySelectorAll<HTMLElement>("[data-cell]")];
    let cells: Cell[] = [];
    let W = 0;
    let HB = 0;
    let metric: (ch: string) => { cap: number; inkTop: number } = () => ({ cap: 0.7, inkTop: 0.2 });
    let cancelled = false;

    // Each letter's ink height (an accent counts, so the tilde of Ñ stays in its slot) and where the ink starts in a
    // line-height:1 box, per 1px of font size.
    const measure = () => {
      const c = document.createElement("canvas").getContext("2d");
      if (!c) return;
      c.font = `900 100px ${getComputedStyle(mark).fontFamily}`;
      const h = c.measureText("H");
      const asc = h.fontBoundingBoxAscent || 90;
      const desc = h.fontBoundingBoxDescent || 25;
      const half = (100 - (asc + desc)) / 2;
      metric = (ch) => {
        const a = c.measureText(ch).actualBoundingBoxAscent || 70;
        return { cap: a / 100, inkTop: (half + asc - a) / 100 };
      };
    };

    const place = () => {
      const gapY = Math.max(4, HB * 0.03);
      for (const c of cells) {
        const split = c.share * HB;
        const top = c.row ? split + gapY / 2 : 0;
        const h = c.row ? HB - top : split - gapY / 2;
        c.el.style.transform = `translate(${c.x.toFixed(2)}px, ${top.toFixed(2)}px) scaleY(${(h / (c.cap * c.size)).toFixed(4)})`;
      }
    };

    const layout = () => {
      W = mark.clientWidth;
      if (!W) return;
      const narrow = innerWidth < 768;
      HB = Math.round(narrow ? Math.max(150, innerHeight * 0.2) : Math.min(innerHeight * 0.36, W * 0.26));
      mark.style.setProperty("--mh", `${HB}px`);
      const gapX = Math.max(3, W * 0.005);
      cells = els.map((el, i) => ({
        el,
        glyph: el.firstElementChild as HTMLElement,
        row: letters[i].row,
        x: 0,
        w: 0,
        size: 0,
        cap: 0.7,
        share: 0.5,
      }));
      for (const r of [0, 1] as const) {
        const row = cells.filter((c) => c.row === r);
        row.forEach((c) => (c.glyph.style.fontSize = "100px"));
        const w100 = row.map((c) => c.glyph.getBoundingClientRect().width);
        const size = ((W - gapX * (row.length - 1)) / w100.reduce((a, b) => a + b, 0)) * 100;
        let x = 0;
        row.forEach((c, i) => {
          const m = metric(c.glyph.textContent ?? "");
          c.size = size;
          c.cap = m.cap;
          c.w = (w100[i] * size) / 100;
          c.x = x;
          x += c.w + gapX;
          c.glyph.style.fontSize = `${size}px`;
          c.glyph.style.top = `${-m.inkTop * size}px`;
          c.el.style.width = `${c.w}px`;
          c.el.style.height = `${m.cap * size}px`;
        });
      }
      for (const c of cells) c.share = letterShare(c.row, c.x / W, (c.x + c.w) / W, restCurve);
      place();
    };

    // ---- the wave, only while the pointer hovers ----
    let px = 0.5;
    let hover = 0;
    let target = 0;
    let t = 0;
    let running = false;
    let last = 0;
    let raf = 0;
    let touchTimer = 0;
    const frame = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      t += dt;
      hover += (target - hover) * (1 - Math.pow(0.001, dt)); // eases in about a second
      let moving = Math.abs(target - hover) > 0.002;
      const k = 1 - Math.pow(0.02, dt); // each letter follows its target softly
      const curve = (x: number) => hoverCurve(x, px, hover, t);
      for (const c of cells) {
        const d = letterShare(c.row, c.x / W, (c.x + c.w) / W, curve) - c.share;
        if (Math.abs(d) > 0.0004) moving = true;
        c.share += d * k;
      }
      place();
      if (target === 0 && !moving) {
        running = false;
        last = 0;
        for (const c of cells) c.share = letterShare(c.row, c.x / W, (c.x + c.w) / W, restCurve);
        place();
        return;
      }
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (running) return;
      running = true;
      last = 0;
      raf = requestAnimationFrame(frame);
    };
    const at = (clientX: number) => {
      const m = mark.getBoundingClientRect();
      px = (clientX - m.left) / m.width;
    };
    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      at(e.clientX);
      target = 1;
      wake();
    };
    const onMove = (e: PointerEvent) => at(e.clientX);
    const onLeave = () => {
      target = 0;
      wake();
    };
    const onTouch = (e: TouchEvent) => {
      at(e.touches[0].clientX);
      target = 1;
      wake();
      clearTimeout(touchTimer);
      touchTimer = window.setTimeout(() => (target = 0), 1200);
    };

    const onResize = () => layout();
    const faces = document.fonts
      ? Promise.all([document.fonts.load(`900 100px ${getComputedStyle(mark).fontFamily}`, name), document.fonts.ready])
      : Promise.resolve();
    faces
      .catch(() => {})
      .then(() => {
        if (cancelled) return;
        measure();
        layout();
        requestAnimationFrame(() => mark.setAttribute("data-ready", ""));
        addEventListener("resize", onResize);
        if (!reduced) {
          mark.addEventListener("pointerenter", onEnter);
          mark.addEventListener("pointermove", onMove);
          mark.addEventListener("pointerleave", onLeave);
          mark.addEventListener("touchstart", onTouch, { passive: true });
        }
      });

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      clearTimeout(touchTimer);
      removeEventListener("resize", onResize);
      mark.removeEventListener("pointerenter", onEnter);
      mark.removeEventListener("pointermove", onMove);
      mark.removeEventListener("pointerleave", onLeave);
      mark.removeEventListener("touchstart", onTouch);
    };
  }, [letters, name, reduced]);

  return (
    <span ref={markRef} className={s.mark} aria-hidden="true" data-hero-name>
      {letters.map((l, i) => (
        <span key={i} className={s.cell} data-cell>
          <span className={s.glyph} style={{ "--w": l.wdth } as React.CSSProperties}>
            {l.ch}
          </span>
        </span>
      ))}
    </span>
  );
}
