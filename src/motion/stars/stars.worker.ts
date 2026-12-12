/// <reference lib="webworker" />
import { createStarRenderer } from "./starRender";
import type { StarFrameKind } from "./stars";

/** Messages from StarField. */
export type StarWorkerMessage =
  | { type: "init"; canvas: OffscreenCanvas; frame: StarFrameKind; width: number; height: number; small: boolean; run: boolean }
  | { type: "size"; width: number; height: number; small: boolean }
  | { type: "run"; run: boolean }
  | { type: "dolly"; dolly: number };

/*
 * The particle field, drawn off the main thread: the canvas was handed over with transferControlToOffscreen, so
 * scrolling, GSAP and Lenis never wait for a frame of particles. About 30 fps while `run` is on; StarField turns it
 * off when the field is off screen, the tab is hidden or the menu covers the hero. While the page scrolls, `dolly`
 * moves the camera into the cloud; a frame with a new dolly is drawn on the next animation frame instead of waiting
 * for the 30 fps tick, so the flight follows the scroll smoothly.
 */
const scope = self as unknown as DedicatedWorkerGlobalScope;
const nextFrame: (cb: (now: number) => void) => number =
  typeof scope.requestAnimationFrame === "function"
    ? (cb) => scope.requestAnimationFrame(cb)
    : (cb) => scope.setTimeout(() => cb(performance.now()), 16) as unknown as number;
const cancelFrame = (id: number) =>
  typeof scope.cancelAnimationFrame === "function" ? scope.cancelAnimationFrame(id) : scope.clearTimeout(id);

let ctx: OffscreenCanvasRenderingContext2D | null = null;
let canvas: OffscreenCanvas | null = null;
let renderer: ReturnType<typeof createStarRenderer> | null = null;
let small = false;
let clock = 2;
let last = 0;
let running = false;
let raf = 0;
let dolly = 0;
let dollyDirty = false;

const draw = () => {
  if (ctx && renderer) ctx.putImageData(renderer.render(clock, small, dolly), 0, 0);
  dollyDirty = false;
};

const loop = (now: number) => {
  if (!running) return;
  if (dollyDirty || now - last > 33) {
    clock += last ? Math.min(0.05, (now - last) / 1000) : 0;
    draw();
    last = now;
  }
  raf = nextFrame(loop);
};

const setRunning = (run: boolean) => {
  if (run === running) return;
  running = run;
  cancelFrame(raf);
  if (run) {
    last = 0;
    raf = nextFrame(loop);
  }
};

scope.onmessage = (e: MessageEvent<StarWorkerMessage>) => {
  const m = e.data;
  if (m.type === "init") {
    canvas = m.canvas;
    ctx = canvas.getContext("2d");
    if (!ctx) return;
    const c = ctx;
    renderer = createStarRenderer(m.frame, (w, h) => c.createImageData(w, h));
    small = m.small;
    canvas.width = m.width;
    canvas.height = m.height;
    renderer.resize(m.width, m.height);
    draw();
    scope.postMessage({ type: "ready" });
    setRunning(m.run);
  } else if (m.type === "size" && canvas && renderer) {
    small = m.small;
    canvas.width = m.width;
    canvas.height = m.height;
    renderer.resize(m.width, m.height);
    draw();
  } else if (m.type === "run") {
    setRunning(m.run);
  } else if (m.type === "dolly") {
    dolly = m.dolly;
    dollyDirty = true;
    // Not running (off screen, hidden): draw the new view at once, so it is right when the field shows again.
    if (!running) draw();
  }
};
