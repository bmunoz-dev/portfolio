"use client";

import { useEffect, useRef } from "react";
import type { ProfileSection } from "@/lib/profile-sections";
import { useMotion } from "../MotionProvider";
import { onScatter, getScatter } from "../hero/scatterStore";
import { angleAt, arcPoint, buildShape, DEPTH, packetT, projectedExtent, turnOf, type Packets, type Turn } from "./signalShapes";

type Props = { section: ProfileSection; className?: string };

/** Points in the cloud: fewer on narrow screens, where the cloud is smaller and the CPU usually is too. */
const COUNT_WIDE = 3400;
const COUNT_NARROW = 900;
/** Seconds-free spring: velocity keeps 86% each frame and moves 1.8% of the way to the target. */
const DAMP = 0.86;
const PULL = 0.018;
const SPIN = 0.0035;
const TILT = 0.32;
/** Radius (px, squared) around the pointer where points get pushed. */
const PUSH_R2 = 9000;
/** Share of the free box's height (and width) the shape may fill, and the margin kept from the frame's edges. */
const FILL_H = 0.84;
const FILL_W = 0.94;
const EDGE = 24;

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
    /** How the shape turns, and its largest projected half-size over that turn (unit scale). */
    turn: Turn;
    ext: { x: number; y: number };
    /** The handshake's packets, which travel along its arcs; null for the other shapes. */
    packets: Packets | null;
  } | null>(null);
  // Draws one frame now; set by the drawing effect, used to show a snapped route under reduced motion.
  const redraw = useRef<(() => void) | null>(null);

  // Retarget the cloud whenever the route (or the point count) changes.
  useEffect(() => {
    const n = wide ? COUNT_WIDE : COUNT_NARROW;
    const { targets, hot, packets } = buildShape(section, n);
    const turn = turnOf(section);
    const ext = projectedExtent(targets, TILT, turn);
    const c = cloud.current;
    if (!c || c.n !== n) {
      // First shape: drawn in place, still; the spin starts later (see `start` below).
      const spread = new Float32Array(n);
      for (let i = 0; i < n; i++) spread[i] = 1 + Math.random() * 2.5;
      cloud.current = { n, pos: Float32Array.from(targets), vel: new Float32Array(n * 3), target: targets, hot, spread, turn, ext, packets };
    } else {
      c.target = targets;
      c.hot = hot;
      c.turn = turn;
      c.ext = ext;
      c.packets = packets;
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
    let phase = 0;
    // The angle and scale on screen ease towards the ones the shape asks for, so a route change never jumps.
    let shownAngle = NaN;
    let shownScale = NaN;
    // The free box the shape must fit in (canvas px): under the prompt and tabs, inside the frame's edges; on phones
    // it ends above the headline.
    const box = { left: EDGE, top: EDGE, right: 0, bottom: 0 };
    let raf = 0;
    let onScreen = true;
    let started = false;
    const stage = canvas.closest<HTMLElement>("[data-hero]");
    let scatter = stage ? getScatter(stage) : 0;
    let px = new Float32Array(0);
    const pointer = { x: -1e4, y: -1e4 };
    // Where the text sits over the cloud (headline lines and the brief), in canvas pixels: points behind it are dimmed
    // instead of hidden, so the shape stays whole and the text stays readable. Re-measured every few frames.
    let textBoxes: number[] = [];
    let measuredAt = -Infinity;
    const measureText = () => {
      if (!stage) return;
      const origin = canvas.getBoundingClientRect();
      const pad = 10;
      textBoxes = [];
      for (const el of stage.querySelectorAll("[data-kinetic], [data-hero-brief]")) {
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        textBoxes.push(r.left - origin.left - pad, r.top - origin.top - pad, r.right - origin.left + pad, r.bottom - origin.top + pad);
      }
      // The prompt and tabs (faded on scroll, so read their layout box, not a transformed one).
      let top = EDGE;
      for (const el of stage.querySelectorAll<HTMLElement>("[data-hero-fade]:not([data-hero-brief])")) {
        const r = el.getBoundingClientRect();
        if (r.top - origin.top < h / 2) top = Math.max(top, r.bottom - origin.top + 16);
      }
      // Where the headline and the brief start: the shape may dip into their top 40%, never further.
      let textTop = h - EDGE;
      for (const el of stage.querySelectorAll("[data-hero-title], [data-hero-brief]")) {
        const r = el.getBoundingClientRect();
        if (r.height) textTop = Math.min(textTop, r.top - origin.top);
      }
      box.left = EDGE;
      box.right = w - EDGE;
      box.top = top;
      // At least a third of the frame, whatever the text does.
      box.bottom = Math.max(w < 768 ? textTop - 8 : textTop + (h - EDGE - textTop) * 0.4, top + h / 3);
    };
    const behindText = (x: number, y: number) => {
      for (let b = 0; b < textBoxes.length; b += 4) {
        if (x > textBoxes[b] && x < textBoxes[b + 2] && y > textBoxes[b + 1] && y < textBoxes[b + 3]) return true;
      }
      return false;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width;
      h = rect.height;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measuredAt = -Infinity;
      // Setting the canvas size wipes it. With no animation loop running (before the spin starts, or under reduced
      // motion) nothing would paint it again, so draw the frame now.
      if (!raf) draw();
    };

    const draw = () => {
      const c = cloud.current;
      if (!c) return;
      ctx.clearRect(0, 0, w, h);
      const now = performance.now();
      if (now - measuredAt > 400) {
        measureText();
        measuredAt = now;
      }
      // Fit the shape to the free box: centred in its height, between the headline and the brief, and never past its
      // edges at any angle of its turn (see projectedExtent). Where it dips behind the text it is dimmed.
      const cx = Math.min(Math.max(w * (w >= 768 ? 0.53 : 0.5), box.left), box.right);
      const cy = (box.top + box.bottom) / 2;
      const halfW = Math.max(0, Math.min(cx - box.left, box.right - cx)) * FILL_W;
      const halfH = Math.max(0, (box.bottom - box.top) / 2) * FILL_H;
      const fit = Math.min(halfW / c.ext.x, halfH / c.ext.y);
      const angle = angleAt(c.turn, phase);
      // No animation loop yet (or reduced motion): this frame may be the only one for a while, so show it settled.
      if (reduced || !started || Number.isNaN(shownScale)) {
        shownScale = fit;
        shownAngle = angle;
      } else {
        shownScale += (fit - shownScale) * 0.08;
        // Shortest way round, so a spin switching to a sway never unwinds a whole turn.
        const d = Math.atan2(Math.sin(angle - shownAngle), Math.cos(angle - shownAngle));
        shownAngle += d * 0.08;
      }
      const scale = shownScale;
      const cs = Math.cos(shownAngle);
      const sn = Math.sin(shownAngle);
      const ct = Math.cos(TILT);
      const st = Math.sin(TILT);
      const { pos, vel, target, hot, spread, n, packets } = c;
      // The handshake's packets move along their arcs while the cloud animates (still under reduced motion). Once
      // a packet has sprung onto its arc it rides it exactly; until then (a route change) it springs there first.
      if (packets && started && !reduced) {
        const time = now / 1000;
        for (let k = 0; k < packets.arc.length; k++) {
          const o = (packets.first + k) * 3;
          const [ax, ay, az] = arcPoint(packets.arc[k], packetT(packets.offset[k], packets.dir[k] as 1 | -1, time));
          // Riding its arc, or looping from one node back to the other (jump straight there, never fly across).
          const settled =
            Math.abs(pos[o] - target[o]) + Math.abs(pos[o + 1] - target[o + 1]) < 0.02 || Math.abs(ax - target[o]) > 0.5;
          target[o] = ax;
          target[o + 1] = ay;
          target[o + 2] = az;
          if (settled) {
            pos[o] = ax;
            pos[o + 1] = ay;
            pos[o + 2] = az;
            vel[o] = vel[o + 1] = vel[o + 2] = 0;
          }
        }
      }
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
        const f = DEPTH / (DEPTH + z2);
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
        px[p + 3] = Math.max(0.12, Math.min(1, 0.55 - z2 * 0.4)) * fade * (behindText(sx, sy) ? 0.22 : 1);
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
        phase += finePointer ? SPIN : SPIN * 2;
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
