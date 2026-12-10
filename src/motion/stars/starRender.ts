import { makeStars, STRIDE, starFrame, type StarFrameKind } from "./stars";

/** Accumulated brightness per LUT step: the glow curve is read from a table instead of an exp() per pixel. */
const LUT_STEP = 4;
const LUT_SIZE = 4096;

/** The packed RGBA (little-endian ABGR) of a pixel with accumulated brightness `a`: a soft glow where particles pile up. */
export function glowColor(a: number): number {
  const l = a === 0 ? 0 : 238 * (1 - Math.exp(-a / 60));
  return ((255 << 24) | (((11 + l * 0.885) | 0) << 16) | (((10 + l * 0.955) | 0) << 8) | ((10 + l) | 0)) >>> 0;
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
  /** Draws the field at time `clock` (seconds) into the pixel buffer and returns it. */
  render(clock: number, small: boolean): ImageData;
};

/**
 * The particle field's software renderer, shared by the worker and the main-thread fallback. Only the pixels a
 * particle lands on are worked out (a few tens of thousands); the rest of the frame is filled with the background
 * in one native call, so the cost no longer grows with the size of the canvas.
 */
export function createStarRenderer(frame: StarFrameKind, makeImage: (w: number, h: number) => ImageData): StarRenderer {
  const P = makeStars();
  const count = P.length / STRIDE;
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
    render(T, small) {
      const ang = 0.42 * Math.sin(T * 0.085);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const tilt = 0.22 + 0.08 * Math.sin(T * 0.11);
      const ct = Math.cos(tilt);
      const st = Math.sin(tilt);
      const { f, ox, oy } = starFrame(frame, CW, CH, small);
      const camZ = 4.4;
      const dim = Math.max(0.32, Math.min(1, (f / 1035) ** 2)) * 44; // fewer pixels, same count: keep the glow soft
      let n = 0;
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
        n = add(o, v, n);
        if (P[i + 5] === 2) {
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
