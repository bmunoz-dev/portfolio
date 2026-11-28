"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { gsap } from "../gsap";
import { useMotion } from "../MotionProvider";
import s from "./Cursor.module.css";
import { isFormField, resolveCursorLabel } from "./resolveCursorLabel";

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

  useEffect(() => {
    if (!finePointer) return;
    const root = rootRef.current;
    if (!root) return;
    const target = { x: -100, y: -100 };
    const pos = { x: -100, y: -100 };
    let seen = false;
    let current: string | null = null;
    let shown = false;

    const show = (v: boolean) => {
      if (v !== shown) {
        shown = v;
        setVisible(v);
        document.documentElement.toggleAttribute("data-cursor-on", v);
      }
    };

    const onMove = (e: MouseEvent) => {
      target.x = e.clientX + OFFSET;
      target.y = e.clientY + OFFSET;
      if (!seen) {
        seen = true;
        pos.x = target.x;
        pos.y = target.y;
      }
      const el = e.target instanceof Element ? e.target : null;
      show(!isFormField(el));
      const next = resolveCursorLabel(el, dict, !!el?.closest("[data-hero]"));
      if (next !== current) {
        current = next;
        setLabel(next);
      }
    };
    const onLeave = () => show(false);
    const onEnter = (e: MouseEvent) => {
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
    document.documentElement.addEventListener("mouseleave", onLeave);
    document.documentElement.addEventListener("mouseenter", onEnter);
    gsap.ticker.add(tick);
    return () => {
      document.removeEventListener("mousemove", onMove);
      document.documentElement.removeEventListener("mouseleave", onLeave);
      document.documentElement.removeEventListener("mouseenter", onEnter);
      gsap.ticker.remove(tick);
      document.documentElement.removeAttribute("data-cursor-on");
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
