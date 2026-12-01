"use client";

import { useEffect, useRef } from "react";
import type { ProfileSection } from "@/lib/profile-sections";
import { useMotion } from "../MotionProvider";
import { onScatter, getScatter } from "../hero/scatterStore";
import { buildShape } from "./signalShapes";

type Props = { section: ProfileSection; className?: string };

/** Points in the cloud: fewer on narrow screens, where the cloud is smaller and the CPU usually is too. */
const COUNT_WIDE = 2600;
const COUNT_NARROW = 900;
/** Seconds-free spring: velocity keeps 86% each frame and moves 1.8% of the way to the target. */
const DAMP = 0.86;
const PULL = 0.018;
const SPIN = 0.0035;
const TILT = 0.32;
/** Radius (px, squared) around the pointer where points get pushed. */
const PUSH_R2 = 9000;

/**
 * The hero's point cloud: a 2D canvas, a few thousand points springing into the shape of the active route and
 * spinning slowly. Decorative (aria-hidden). It only animates while on screen and the tab is visible; with reduced
 * motion it doesn't spin or react to the pointer, and a new route snaps into place in one still frame.
 */
export function SignalField({ section, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { reduced, finePointer, wide } = useMotion();
  // The mutable state of the cloud, shared by the effects below; created once the canvas exists.
  const cloud = useRef<{
    n: number;
    pos: Float32Array;
    vel: Float32Array;
    target: Float32Array;
    hot: Uint8Array;
    /** How far each point flies out when the pinned hero scatters (1–3.5× its distance from the centre). */
    spread: Float32Array;
  } | null>(null);
  // Draws one frame now; set by the drawing effect, used to show a snapped route under reduced motion.
  const redraw = useRef<(() => void) | null>(null);

  // Retarget the cloud whenever the route (or the point count) changes.
  useEffect(() => {
    const n = wide ? COUNT_WIDE : COUNT_NARROW;
    const { targets, hot } = buildShape(section, n);
    const c = cloud.current;
    if (!c || c.n !== n) {
      // First shape: drawn in place, still; the spin starts later (see `start` below).
      const spread = new Float32Array(n);
      for (let i = 0; i < n; i++) spread[i] = 1 + Math.random() * 2.5;
      cloud.current = { n, pos: Float32Array.from(targets), vel: new Float32Array(n * 3), target: targets, hot, spread };
    } else {
      c.target = targets;
      c.hot = hot;
    }
    if (reduced && cloud.current) {
      cloud.current.pos.set(targets);
      cloud.current.vel.fill(0);
    }
    // Paint the new shape now: before the spin starts (and under reduced motion) no frame would.
    redraw.current?.();
  }, [section, wide, reduced]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let rot = 0.6;
    let raf = 0;
    let onScreen = true;
    let started = false;
    const stage = canvas.closest<HTMLElement>("[data-hero]");
    let scatter = stage ? getScatter(stage) : 0;
    let px = new Float32Array(0);
    const pointer = { x: -1e4, y: -1e4 };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (reduced) draw();
    };

    const draw = () => {
      const c = cloud.current;
      if (!c) return;
      ctx.clearRect(0, 0, w, h);
      // Wide screens leave room for the headline and the brief below the cloud; narrower ones shrink it.
      const cx = w * (w >= 1200 ? 0.56 : 0.5);
      const cy = h * (w >= 1200 ? 0.5 : w >= 768 ? 0.44 : 0.46);
      const scale = Math.min(w, h) * (w >= 1200 || w < 768 ? 0.27 : 0.23);
      const cs = Math.cos(rot);
      const sn = Math.sin(rot);
      const ct = Math.cos(TILT);
      const st = Math.sin(TILT);
      const { pos, vel, target, hot, spread, n } = c;
      // The pinned hero's scroll: points fly out from the centre and fade.
      const fly = scatter;
      const fade = 1 - fly * 0.9;
      if (px.length !== n * 4) px = new Float32Array(n * 4);
      // Pass 1: physics and projection into px (x, y, size, alpha per point).
      for (let i = 0; i < n; i++) {
        const o = i * 3;
        if (!reduced) {
          for (let k = 0; k < 3; k++) {
            vel[o + k] = vel[o + k] * DAMP + (target[o + k] - pos[o + k]) * PULL;
            pos[o + k] += vel[o + k];
          }
        }
        const x = pos[o] * cs - pos[o + 2] * sn;
        const z = pos[o] * sn + pos[o + 2] * cs;
        const y = pos[o + 1] * ct - z * st;
        const z2 = pos[o + 1] * st + z * ct;
        const f = 2.8 / (2.8 + z2);
        const out = 1 + fly * spread[i];
        const sx = cx + x * scale * f * out;
        const sy = cy + y * scale * f * out;
        if (!reduced && finePointer) {
          const dx = sx - pointer.x;
          const dy = sy - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < PUSH_R2) {
            const push = ((1 - d2 / PUSH_R2) * 0.06) / scale;
            vel[o] += dx * push;
            vel[o + 1] += dy * push;
          }
        }
        const p = i * 4;
        px[p] = sx;
        px[p + 1] = sy;
        px[p + 2] = hot[i] ? 2.2 : 1.3 * f;
        px[p + 3] = Math.max(0.12, Math.min(1, 0.55 - z2 * 0.4)) * fade;
      }
      // Pass 2: one colour at a time, so the canvas state changes only by alpha (no colour string per point).
      for (const glow of [0, 1]) {
        ctx.fillStyle = glow ? "rgb(201,178,255)" : "rgb(237,237,240)";
        for (let i = 0; i < n; i++) {
          if (hot[i] !== glow) continue;
          const p = i * 4;
          ctx.globalAlpha = glow ? px[p + 3] : px[p + 3] * 0.85;
          ctx.fillRect(px[p], px[p + 1], px[p + 2], px[p + 2]);
        }
      }
      ctx.globalAlpha = 1;
    };

    // Touch screens (no pointer to push the points) draw every other frame: half the work, the same slow spin.
    let skip = false;
    const frame = () => {
      raf = 0;
      skip = !finePointer && !skip;
      if (!skip) {
        rot += finePointer ? SPIN : SPIN * 2;
        draw();
      }
      schedule();
    };
    const schedule = () => {
      if (started && !reduced && onScreen && !document.hidden && !raf) raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) schedule();
      else stop();
    });
    io.observe(canvas);
    const onVisibility = () => (document.hidden ? stop() : schedule());
    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
    if (finePointer && !reduced) window.addEventListener("pointermove", onMove, { passive: true });

    // Scrolling the pinned hero scrubs the scatter; between animation frames (or under reduced motion, which has no
    // pin anyway) draw it at once.
    const offScatter = stage
      ? onScatter(stage, (v) => {
          scatter = v;
          if (!raf) draw();
        })
      : () => {};
    redraw.current = draw;
    resize();
    draw();

    // The spin starts on the first sign of a reader (pointer, scroll, touch, key) or once the page has been idle a
    // while, so it never competes with loading and hydration.
    const INTERACTIONS = ["pointermove", "scroll", "touchstart", "keydown"] as const;
    let idle = 0;
    const start = () => {
      if (started) return;
      started = true;
      for (const t of INTERACTIONS) window.removeEventListener(t, start);
      schedule();
    };
    for (const t of INTERACTIONS) window.addEventListener(t, start, { passive: true, once: true });
    const whenIdle = () => {
      idle = window.setTimeout(() => {
        if (typeof window.requestIdleCallback === "function") window.requestIdleCallback(start, { timeout: 2000 });
        else start();
      }, 4000);
    };
    if (document.readyState === "complete") whenIdle();
    else window.addEventListener("load", whenIdle, { once: true });

    return () => {
      stop();
      io.disconnect();
      ro.disconnect();
      redraw.current = null;
      offScatter();
      window.removeEventListener("load", whenIdle);
      for (const t of INTERACTIONS) window.removeEventListener(t, start);
      window.clearTimeout(idle);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onMove);
    };
  }, [reduced, finePointer]);

  return <canvas ref={canvasRef} className={className} aria-hidden="true" data-signal />;
}
