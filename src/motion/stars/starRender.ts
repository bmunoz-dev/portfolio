import { makeStars, STRIDE, starFrame, type StarFrameKind } from "./stars";

/** Accumulated brightness per LUT step: the glow curve is read from a table instead of an exp() per pixel. */
const LUT_STEP = 4;
const LUT_SIZE = 4096;

/** The packed RGBA (little-endian ABGR) of a pixel with accumulated brightness `a`: a soft glow where particles pile up. */
export function glowColor(a: number): number {
  // From --bg (p950, #11010C) at no light to --ink (#F1EBF5) at full: each channel is p950 + l × (ink − p950) / 238.
  const l = a === 0 ? 0 : 238 * (1 - Math.exp(-a / 60));
  return ((255 << 24) | (((12 + l * 0.979) | 0) << 16) | (((1 + l * 0.983) | 0) << 8) | ((17 + l * 0.941) | 0)) >>> 0;
}

/** The background: a pixel no particle reached. */
export const BACKGROUND = glowColor(0);

let lut: Uint32Array | null = null;
function glowTable(): Uint32Array {
  if (!lut) {
    lut = new Uint32Array(LUT_SIZE);
    for (let i = 0; i < LUT_SIZE; i++) lut[i] = glowColor((i + 0.5) / LUT_STEP);
  }
  return lut;
}

export type StarRenderer = {
  /** Sets the pixel size of the frame (the canvas' backing store). */
  resize(width: number, height: number): void;
  /**
   * Draws the field at time `clock` (seconds) into the pixel buffer and returns it. `dolly` (0..1) flies the camera
   * into the cloud: 0 is the resting view, 1 is inside its core with the nearest particles streaming past the edges.
   */
  render(clock: number, small: boolean, dolly?: number): ImageData;
};

/**
 * The particle field's software renderer, shared by the worker and the main-thread fallback. Only the pixels a
 * particle lands on are worked out (a few tens of thousands); the rest of the frame is filled with the background
 * in one native call, so the cost no longer grows with the size of the canvas.
 */
export function createStarRenderer(frame: StarFrameKind, makeImage: (w: number, h: number) => ImageData): StarRenderer {
  const P = makeStars();
  const count = P.length / STRIDE;
  // The flow's waves are sin/cos of (a fixed angle per particle) ± (a multiple of the time). The fixed half is worked
  // out once here, so each frame only combines it with the time's sin/cos (sin(a+b) = sin a·cos b + cos a·sin b):
  // four of the five trig calls per particle become multiply-adds, with the same motion.
  const W = new Float32Array(count * 8);
  for (let n = 0, i = 0; n < count; n++, i += STRIDE) {
    const ph = P[i + 4];
    const a1 = P[i + 1] * 2.3 + ph; // sin(y·2.3 + T·0.55 + ph)
    const a2 = P[i + 2] * 1.7; // cos(z·1.7 − T·0.31)
    const a3 = P[i + 2] * 2.0 + ph * 1.3; // sin(z·2.0 + T·0.43 + ph·1.3)
    const a4 = P[i] * 2.1 + ph; // cos(x·2.1 − T·0.5 + ph)
    const o = n * 8;
    W[o] = Math.sin(a1);
    W[o + 1] = Math.cos(a1);
    W[o + 2] = Math.sin(a2);
    W[o + 3] = Math.cos(a2);
    W[o + 4] = Math.sin(a3);
    W[o + 5] = Math.cos(a3);
    W[o + 6] = Math.sin(a4);
    W[o + 7] = Math.cos(a4);
  }
  // Each particle lights one pixel, or four when it is drawn as a 2×2 cube.
  const touched = new Int32Array(count * 4);
  const table = glowTable();
  let CW = 1;
  let CH = 1;
  let img = makeImage(1, 1);
  let buf = new Uint32Array(img.data.buffer);
  let acc = new Float32Array(1);

  const add = (o: number, v: number, n: number) => {
    if (acc[o] === 0) touched[n++] = o;
    acc[o] += v;
    return n;
  };

  return {
    resize(width, height) {
      CW = Math.max(1, width);
      CH = Math.max(1, height);
      img = makeImage(CW, CH);
      buf = new Uint32Array(img.data.buffer);
      acc = new Float32Array(CW * CH);
    },
    render(T, small, dolly = 0) {
      const ang = 0.42 * Math.sin(T * 0.085);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tilt = 0.22 + 0.08 * Math.sin(T * 0.11);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const view = starFrame(frame, CW, CH, small);
      const { f, ox } = view;
      // Flying in, the camera also tilts up a little: the cloud's centre rises from 42 % to 30 % of the frame, clear of
      // the name rising over the lower half.
      const oy = view.oy - 0.12 * CH * dolly;
      // The camera flies from 4.4 units out to just inside the cloud's core, and the near plane moves in with it, so
      // the particles it passes are drawn up to the last moment instead of vanishing a unit away.
      const camZ = 4.4 - 4 * dolly;
      const near = 1 - 0.7 * dolly;
      const dim = Math.max(0.32, Math.min(1, (f / 1035) ** 2)) * 44; // fewer pixels, same count: keep the glow soft
      const s1 = Math.sin(T * 0.55);
      const c1 = Math.cos(T * 0.55);
      const s2 = Math.sin(T * 0.31);
      const c2 = Math.cos(T * 0.31);
      const s3 = Math.sin(T * 0.43);
      const c3 = Math.cos(T * 0.43);
      const s4 = Math.sin(T * 0.5);
      const c4 = Math.cos(T * 0.5);
      const t5 = T * 0.36;
      let n = 0;
      for (let i = 0, w = 0; i < P.length; i += STRIDE, w += 8) {
        let x = P[i];
        let y = P[i + 1];
        let z = P[i + 2];
        // sin(a1 + T·0.55) · cos(a2 − T·0.31), then sin(a3 + T·0.43), then cos(a4 − T·0.5) · sin(y·1.5 + T·0.36):
        // the last one reads the y just moved, so it stays a live sin.
        x += (W[w] * c1 + W[w + 1] * s1) * (W[w + 3] * c2 + W[w + 2] * s2) * 0.05;
        y += (W[w + 4] * c3 + W[w + 5] * s3) * 0.03;
        z += (W[w + 7] * c4 + W[w + 6] * s4) * Math.sin(y * 1.5 + t5) * 0.05;
        const x1 = x * ca - z * sa;
        const z1 = x * sa + z * ca;
        const y2 = y * ct - z1 * st;
        const z2 = y * st + z1 * ct + camZ;
        if (z2 < near) continue;
        const sx = (ox + (x1 * f) / z2) | 0;
        const sy = (oy - (y2 * f) / z2) | 0;
        if (sx < 1 || sy < 1 || sx >= CW - 1 || sy >= CH - 1) continue;
        const v = P[i + 3] * Math.min(1.5, 3.8 / z2) * dim;
        const o = sy * CW + sx;
        n = add(o, v, n);
        // The cubes, and while flying in every particle close to the camera, light 2×2 pixels: near ones look bigger.
        if (P[i + 5] === 2 || (dolly > 0 && z2 < 1.4)) {
          n = add(o + 1, v, n);
          n = add(o + CW, v, n);
          n = add(o + CW + 1, v, n);
        }
      }
      buf.fill(BACKGROUND);
      for (let k = 0; k < n; k++) {
        const o = touched[k];
        buf[o] = table[Math.min(LUT_SIZE - 1, (acc[o] * LUT_STEP) | 0)];
        acc[o] = 0;
      }
      return img;
    },
  };
}
