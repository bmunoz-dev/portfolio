"use client";

import { type ReactNode, useEffect, useRef } from "react";
import s from "./Material.module.css";
import { wrapOffset } from "./wrapOffset";

type Props = { direction: "left" | "right"; children: ReactNode };

/** Lists in a track: the real one and its three hidden copies (see Material.tsx). */
const LISTS = 4;

/**
 * One MATERIAL tape. It runs on its own (a CSS animation on the track inside) and can be dragged sideways with the
 * mouse or a finger; the drag moves a wrapper around the track, so the loop carries on from wherever it is left.
 * Hover already pauses the animation; data-dragging keeps it paused for touch, and data-offscreen while the tape is
 * out of view, so the compositor does not keep moving a strip no one sees. With reduced motion there is nothing
 * to drag: the tiles sit still in a grid.
 */
export function Tape({ direction, children }: Props) {
  const tape = useRef<HTMLDivElement>(null);
  const drag = useRef<HTMLDivElement>(null);
  const offset = useRef(0);
  const start = useRef<{ x: number; offset: number } | null>(null);

  useEffect(() => {
    const el = tape.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const move = (x: number) => {
    const el = drag.current;
    if (!el || !start.current) return;
    offset.current = wrapOffset(start.current.offset + x - start.current.x, el.scrollWidth / LISTS);
    el.style.transform = `translateX(${offset.current}px)`;
  };

  const end = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!start.current) return;
    start.current = null;
    tape.current?.removeAttribute("data-dragging");
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div
      ref={tape}
      className={s.tape}
      data-material-tape
      data-offscreen=""
      data-direction={direction}
      data-cursor="drag"
      onPointerDown={(e) => {
        if (e.button !== 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        start.current = { x: e.clientX, offset: offset.current };
        e.currentTarget.setPointerCapture(e.pointerId);
        tape.current?.setAttribute("data-dragging", "true");
      }}
      onPointerMove={(e) => move(e.clientX)}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <div ref={drag} className={s.drag}>
        {children}
      </div>
    </div>
  );
}
