"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { gsap } from "../gsap";
import { useMotion } from "../MotionProvider";
import s from "./Cursor.module.css";
import { cursorKey, isFormField, isScrollZone, QUIET_KEYS, RESTING_KEYS, resolveCursorLabel } from "./resolveCursorLabel";

const LERP = 0.18;
const OFFSET = 14;
const PAD_X = 10;
const PAD_Y = 6;
const BORDER = 1.5;
const IDLE = 10;
/** How long the pointer rests before a quiet label shows: the scroll hint in the hero, or a zone's word. */
const HINT_REST_MS = 1500;
/** Past this scroll the visitor has found the scroll: the hint is spent for the rest of the visit. */
const HINT_SPENT_PX = 40;

/** Module state, so the hints stay spent across client-side navigations (the cursor persists between pages). */
let hintSpent = false;
/** The zone words (QUIET_KEYS) already shown this visit: each shows once, but for the RESTING_KEYS. */
const quietSpent = new Set<string>();
/** For tests: a fresh visit. */
export function resetScrollHint() {
  hintSpent = false;
  quietSpent.clear();
}

export function Cursor({ dict }: { dict: Dictionary["cursor"] }) {
  const { finePointer, reduced } = useMotion();
  const [label, setLabel] = useState<string | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: IDLE, h: IDLE });
  const [visible, setVisible] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);

  useLayoutEffect(() => {
    const el = textRef.current;
    if (!label || !el) {
      setSize({ w: IDLE, h: IDLE });
      return;
    }
    setSize({ w: Math.ceil(el.offsetWidth + PAD_X * 2 + BORDER * 2), h: Math.ceil(el.offsetHeight + PAD_Y * 2 + BORDER * 2) });
  }, [label]);

  useEffect(() => {
    if (!finePointer) return;
    const root = rootRef.current;
    if (!root) return;
    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    const pointer = { x: 0, y: 0 };
    let seen = false;
    let inside = true;
    let current: string | null = null;
    let shown = false;
    let frame = 0;
    // The quiet labels wait for the pointer to rest and go as soon as it moves. The scroll hint is gone for good after
    // the first scroll; a zone's word (EXPLORE, MEET ME, SAY HELLO) after it has shown once. READ comes back on every rest.
    let resting = false;
    let restTimer = 0;
    const spendHint = () => {
      if (window.scrollY > HINT_SPENT_PX) hintSpent = true;
    };
    spendHint();

    // The native pointer always stays visible; the label only trails it, and hides over form fields.
    const show = (v: boolean) => {
      if (v !== shown) {
        shown = v;
        setVisible(v);
      }
    };
    const apply = (el: Element | null) => {
      show(!isFormField(el));
      const next = resolveCursorLabel(
        el,
        dict,
        !hintSpent && resting && isScrollZone(el),
        (key) => resting && !quietSpent.has(key),
      );
      const key = cursorKey(el, dict);
      if (next && key && QUIET_KEYS.has(key) && !RESTING_KEYS.has(key)) quietSpent.add(key);
      if (next !== current) {
        current = next;
        setLabel(next);
      }
    };

    const onMove = (e: MouseEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      target.x = e.clientX + OFFSET;
      target.y = e.clientY + OFFSET;
      if (!seen) {
        seen = true;
        pos.x = target.x;
        pos.y = target.y;
      }
      inside = true;
      resting = false;
      window.clearTimeout(restTimer);
      apply(e.target instanceof Element ? e.target : null);
      restTimer = window.setTimeout(() => {
        resting = true;
        if (inside) apply(document.elementFromPoint(pointer.x, pointer.y));
      }, HINT_REST_MS);
    };
    // Content moves under a still pointer on wheel scroll (Lenis still fires window scroll) and on navigation.
    const refresh = () => {
      spendHint();
      if (frame || !seen || !inside) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (seen && inside) apply(document.elementFromPoint(pointer.x, pointer.y));
      });
    };
    const onLeave = () => {
      inside = false;
      show(false);
    };
    const onEnter = (e: MouseEvent) => {
      inside = true;
      const el = e.target instanceof Element ? e.target : null;
      if (seen && !isFormField(el)) show(true);
    };

    const tick = () => {
      const k = reducedRef.current ? 1 : LERP;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      root.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
    };

    document.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", refresh, { passive: true });
    document.addEventListener("astro:page-load", refresh);
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    gsap.ticker.add(tick);
    return () => {
      document.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", refresh);
      document.removeEventListener("astro:page-load", refresh);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
      gsap.ticker.remove(tick);
      cancelAnimationFrame(frame);
      window.clearTimeout(restTimer);
    };
  }, [finePointer, dict]);

  if (!finePointer) return null;

  return (
    <div ref={rootRef} className={`${s.cursor} ${visible ? s.visible : ""}`} data-testid="cursor" aria-hidden="true">
      <div className={s.box} style={{ width: size.w, height: size.h }}>
        {label && (
          <span ref={textRef} className={s.label}>
            {label}
          </span>
        )}
      </div>
    </div>
  );
}
