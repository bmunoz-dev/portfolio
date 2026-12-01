"use client";

import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { gsap } from "../gsap";
import { useMotion } from "../MotionProvider";
import s from "./Cursor.module.css";
import { isFormField, isScrollZone, isWandZone, resolveCursorLabel } from "./resolveCursorLabel";

const LERP = 0.18;
const OFFSET = 14;
const PAD_X = 10;
const PAD_Y = 6;
const BORDER = 1.5;
const IDLE = 10;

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

  // Re-resolves the label under a still pointer (wheel scroll, route change); set by the effect below.
  const refreshRef = useRef<() => void>(() => {});
  const pathname = usePathname();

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

    // The native pointer always stays visible; the label only trails it, and hides over form fields and the wand.
    const show = (v: boolean) => {
      if (v !== shown) {
        shown = v;
        setVisible(v);
      }
    };
    const apply = (el: Element | null) => {
      show(!isFormField(el) && !isWandZone(el));
      const next = resolveCursorLabel(el, dict, isScrollZone(el));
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
      apply(e.target instanceof Element ? e.target : null);
    };
    // Content moves under a still pointer on wheel scroll (Lenis still fires window scroll) and on navigation.
    const refresh = () => {
      if (frame || !seen || !inside) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (seen && inside) apply(document.elementFromPoint(pointer.x, pointer.y));
      });
    };
    refreshRef.current = refresh;
    const onLeave = () => {
      inside = false;
      show(false);
    };
    const onEnter = (e: MouseEvent) => {
      inside = true;
      const el = e.target instanceof Element ? e.target : null;
      if (seen && !isFormField(el) && !isWandZone(el)) show(true);
    };

    const tick = () => {
      const k = reducedRef.current ? 1 : LERP;
      pos.x += (target.x - pos.x) * k;
      pos.y += (target.y - pos.y) * k;
      root.style.transform = `translate3d(${pos.x.toFixed(2)}px, ${pos.y.toFixed(2)}px, 0)`;
    };

    document.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", refresh, { passive: true });
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    gsap.ticker.add(tick);
    return () => {
      document.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", refresh);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
      gsap.ticker.remove(tick);
      cancelAnimationFrame(frame);
      refreshRef.current = () => {};
    };
  }, [finePointer, dict]);

  // After a client-side navigation the page under the pointer is new: resolve again without waiting for a move.
  useEffect(() => {
    refreshRef.current();
  }, [pathname]);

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
