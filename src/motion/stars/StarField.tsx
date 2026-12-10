"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "../MotionProvider";
import { makeStars, MENU_OPEN_ATTR, STRIDE, starFrame, type StarFrameKind } from "./stars";

/**
 * The hero's background: tiny warm particles across the frame with a glow in the centre, after a Blender particle
 * study. It keeps its shape; a slow noise flow only lets it breathe while the view sways. About 30 fps, paused off
 * screen and in a hidden tab; with reduced motion it draws one still frame. The menu poster mounts a second one with
 * frame="menu" (a larger cloud centred in its box); while the menu is open the hero's own field stops animating.
 */
export function StarField({ className, frame = "hero" }: { className?: string; frame?: StarFrameKind }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { reduced } = useMotion();

  useEffect(() => {
    const cv = ref.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    const P = makeStars();
    let CW = 0;
    let CH = 0;
    let img: ImageData;
    let buf: Uint32Array;
    let acc: Float32Array;
    let clock = 2;
    let last = 0;
    let raf = 0;
    let onScreen = true;

    const size = () => {
      const s = Math.min(devicePixelRatio || 1, 1.25);
      CW = Math.max(1, Math.round(cv.clientWidth * s));
      CH = Math.max(1, Math.round(cv.clientHeight * s));
      cv.width = CW;
      cv.height = CH;
      img = ctx.createImageData(CW, CH);
      buf = new Uint32Array(img.data.buffer);
      acc = new Float32Array(CW * CH);
    };

    const render = () => {
      acc.fill(0);
      const T = clock;
      const ang = 0.42 * Math.sin(T * 0.085);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tilt = 0.22 + 0.08 * Math.sin(T * 0.11);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const small = innerWidth < 768;
      const { f, ox, oy } = starFrame(frame, CW, CH, small);
      const camZ = 4.4;
      const dim = Math.max(0.32, Math.min(1, (f / 1035) ** 2)) * 44; // fewer pixels, same count: keep the glow soft
      for (let i = 0; i < P.length; i += STRIDE) {
        let x = P[i];
        let y = P[i + 1];
        let z = P[i + 2];
        const ph = P[i + 4];
        const x0 = x;
        x += Math.sin(y * 2.3 + T * 0.55 + ph) * Math.cos(z * 1.7 - T * 0.31) * 0.05;
        y += Math.sin(z * 2.0 + T * 0.43 + ph * 1.3) * 0.03;
        z += Math.cos(x0 * 2.1 - T * 0.5 + ph) * Math.sin(y * 1.5 + T * 0.36) * 0.05;
        const x1 = x * ca - z * sa;
        const z1 = x * sa + z * ca;
        const y2 = y * ct - z1 * st;
        const z2 = y * st + z1 * ct + camZ;
        if (z2 < 1) continue;
        const sx = (ox + (x1 * f) / z2) | 0;
        const sy = (oy - (y2 * f) / z2) | 0;
        if (sx < 1 || sy < 1 || sx >= CW - 1 || sy >= CH - 1) continue;
        const v = P[i + 3] * Math.min(1.5, 3.8 / z2) * dim;
        const o = sy * CW + sx;
        acc[o] += v;
        if (P[i + 5] === 2) {
          acc[o + 1] += v;
          acc[o + CW] += v;
          acc[o + CW + 1] += v;
        }
      }
      for (let i = 0; i < acc.length; i++) {
        const a = acc[i];
        const l = a === 0 ? 0 : 238 * (1 - Math.exp(-a / 60)); // a soft glow where particles pile up
        buf[i] = (255 << 24) | (((11 + l * 0.885) | 0) << 16) | (((10 + l * 0.955) | 0) << 8) | ((10 + l) | 0);
      }
      ctx.putImageData(img, 0, 0);
    };

    const loop = (now: number) => {
      const covered = frame === "hero" && document.documentElement.hasAttribute(MENU_OPEN_ATTR);
      const idle = !onScreen || document.hidden || covered;
      if (!idle && now - last > 33) {
        clock += Math.min(0.05, (now - (last || now)) / 1000);
        render();
        last = now;
      } else if (idle) last = now;
      raf = requestAnimationFrame(loop);
    };

    size();
    render();
    cv.setAttribute("data-ready", "");
    const io = new IntersectionObserver(([e]) => (onScreen = e.isIntersecting));
    io.observe(cv);
    const ro = new ResizeObserver(() => {
      size();
      render();
    });
    ro.observe(cv);
    if (!reduced) raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [reduced, frame]);

  return <canvas ref={ref} className={className} aria-hidden="true" data-stars />;
}
