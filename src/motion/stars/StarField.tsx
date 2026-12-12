"use client";

import { useEffect, useRef } from "react";
import { useMotion } from "../MotionProvider";
import { createStarRenderer } from "./starRender";
import { dollyProgress, MENU_OPEN_ATTR, type StarFrameKind } from "./stars";
import type { StarWorkerMessage } from "./stars.worker";

/** Backing-store pixels per CSS pixel, at most. */
const MAX_SCALE = 1.25;

/**
 * The hero's background: tiny warm particles across the frame with a glow in the centre, after a Blender particle
 * study. It keeps its shape; a slow noise flow only lets it breathe while the view sways. About 30 fps, stopped off
 * screen, in a hidden tab and (for the hero) while the menu covers it; with reduced motion it draws one still frame.
 * The menu poster mounts a second one with frame="menu" (a larger cloud centred in its box).
 * As the hero scrolls away, its camera flies into the cloud (dollyProgress): the glow grows to fill the frame and the
 * nearest particles stream past the edges. Not with reduced motion, and never in the menu's field.
 *
 * Frames are drawn in a worker on an OffscreenCanvas where the browser allows it, so the main thread stays free
 * for scrolling; otherwise the same renderer runs here.
 */
export function StarField({ className, frame = "hero" }: { className?: string; frame?: StarFrameKind }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { reduced, wide } = useMotion();

  useEffect(() => {
    const host = ref.current;
    if (!host) return;
    // A canvas handed to a worker can never be drawn from here again, so each mount makes its own (React may mount
    // twice in development).
    const cv = document.createElement("canvas");
    cv.setAttribute("aria-hidden", "true");
    cv.setAttribute("data-stars", "");
    cv.style.cssText = "display:block;width:100%;height:100%";
    host.append(cv);
    const ready = () => {
      cv.setAttribute("data-ready", "");
      host.setAttribute("data-ready", "");
    };

    const pixels = () => {
      const s = Math.min(devicePixelRatio || 1, MAX_SCALE);
      return {
        width: Math.max(1, Math.round(cv.clientWidth * s)),
        height: Math.max(1, Math.round(cv.clientHeight * s)),
        small: innerWidth < 768,
      };
    };

    let onScreen = true;
    const shouldRun = () =>
      !reduced &&
      onScreen &&
      !document.hidden &&
      !(frame === "hero" && document.documentElement.hasAttribute(MENU_OPEN_ATTR));

    // ---- the drawing: a worker, or the main thread as a fallback ----
    let setRun: (run: boolean) => void;
    let setSize: () => void;
    let stop: () => void;
    let setDolly: (dolly: number) => void;

    const canWork =
      typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined" && "transferControlToOffscreen" in cv;
    let worker: Worker | null = null;
    if (canWork) {
      try {
        worker = new Worker(new URL("./stars.worker.ts", import.meta.url), { type: "module" });
      } catch {
        worker = null;
      }
    }

    if (worker) {
      const w = worker;
      const post = (m: StarWorkerMessage, transfer: Transferable[] = []) => w.postMessage(m, transfer);
      const offscreen = cv.transferControlToOffscreen();
      w.onmessage = (e: MessageEvent<{ type: string }>) => {
        if (e.data?.type === "ready") ready();
      };
      post({ type: "init", canvas: offscreen, frame, ...pixels(), run: shouldRun() }, [offscreen]);
      setRun = (run) => post({ type: "run", run });
      setSize = () => post({ type: "size", ...pixels() });
      setDolly = (dolly) => post({ type: "dolly", dolly });
      stop = () => w.terminate();
    } else {
      const ctx = cv.getContext("2d");
      if (!ctx) return () => cv.remove();
      const renderer = createStarRenderer(frame, (width, height) => ctx.createImageData(width, height));
      let small = false;
      let clock = 2;
      let last = 0;
      let raf = 0;
      let running = false;
      let dolly = 0;
      let dollyDirty = false;
      const draw = () => {
        ctx.putImageData(renderer.render(clock, small, dolly), 0, 0);
        dollyDirty = false;
      };
      const loop = (now: number) => {
        if (dollyDirty || now - last > 33) {
          clock += last ? Math.min(0.05, (now - last) / 1000) : 0;
          draw();
          last = now;
        }
        raf = requestAnimationFrame(loop);
      };
      setRun = (run) => {
        if (run === running) return;
        running = run;
        cancelAnimationFrame(raf);
        if (run) {
          last = 0;
          raf = requestAnimationFrame(loop);
        }
      };
      setSize = () => {
        const p = pixels();
        small = p.small;
        cv.width = p.width;
        cv.height = p.height;
        renderer.resize(p.width, p.height);
        draw();
      };
      setDolly = (d) => {
        dolly = d;
        dollyDirty = true;
        if (!running) draw();
      };
      stop = () => cancelAnimationFrame(raf);
      setSize();
      ready();
      setRun(shouldRun());
    }

    // ---- when to run ----
    const update = () => setRun(shouldRun());
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      update();
    });
    // The hero's field may be fixed to the viewport while it flies (below), where it always intersects: watch the hero.
    const hero = frame === "hero" ? host.closest<HTMLElement>("[data-hero]") : null;
    io.observe(hero ?? cv);
    document.addEventListener("visibilitychange", update);
    const menu = frame === "hero" ? new MutationObserver(update) : null;
    menu?.observe(document.documentElement, { attributes: true, attributeFilter: [MENU_OPEN_ATTR] });
    let first = true;
    const ro = new ResizeObserver(() => {
      // The first callback reports the size the canvas was set up with.
      if (first) {
        first = false;
        return;
      }
      setSize();
    });
    ro.observe(cv);

    // ---- the flight into the cloud, while the hero scrolls away ----
    // Wide screens only: the field is fixed to the viewport (`data-flying`; the hero's clip-path still cuts it at the
    // hero's bottom edge), so the cloud stays in view while the hero's text scrolls away and the camera flies into
    // it. On a phone the viewport's height changes with the address bar while scrolling, which would resize the
    // canvas mid-flight, so the field there scrolls with the hero as before. One measure per animation frame at most;
    // the drawing side redraws only when the rounded value changes.
    let flightRaf = 0;
    let lastDolly = -1;
    const fly = () => {
      flightRaf = 0;
      if (!hero) return;
      const box = hero.getBoundingClientRect();
      const d = Math.round(dollyProgress(-box.top, box.height) * 1000) / 1000;
      if (d === lastDolly) return;
      lastDolly = d;
      setDolly(d);
    };
    const onScroll = () => {
      if (!flightRaf) flightRaf = requestAnimationFrame(fly);
    };
    const flies = !!hero && !reduced && wide;
    if (flies) {
      host.setAttribute("data-flying", "");
      fly();
      addEventListener("scroll", onScroll, { passive: true });
    }

    return () => {
      cancelAnimationFrame(flightRaf);
      if (flies) {
        removeEventListener("scroll", onScroll);
        host.removeAttribute("data-flying");
      }
      io.disconnect();
      ro.disconnect();
      menu?.disconnect();
      document.removeEventListener("visibilitychange", update);
      stop();
      cv.remove();
      host.removeAttribute("data-ready");
    };
  }, [reduced, wide, frame]);

  return <span ref={ref} className={className} aria-hidden="true" data-stars-host />;
}
