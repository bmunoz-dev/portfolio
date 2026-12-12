import { describe, expect, it } from "vitest";
import { BACKGROUND, createStarRenderer, glowColor } from "./starRender";
import { makeStars, STRIDE, starFrame } from "./stars";

const image = (w: number, h: number) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) as ImageData;
const channels = (c: number) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];

describe("createStarRenderer", () => {
  it("fills every pixel no particle reaches with the background", () => {
    const r = createStarRenderer("hero", image);
    r.resize(320, 180);
    const px = new Uint32Array(r.render(2, false).data.buffer);
    const lit = px.filter((p) => p !== BACKGROUND).length;
    expect(lit).toBeGreaterThan(1000);
    expect(lit).toBeLessThan(px.length / 2);
  });

  it("draws the same frame twice for the same time (the accumulator is cleared after each frame)", () => {
    const r = createStarRenderer("hero", image);
    r.resize(200, 120);
    const a = Uint32Array.from(new Uint32Array(r.render(3.2, false).data.buffer));
    r.render(7.5, false);
    const b = new Uint32Array(r.render(3.2, false).data.buffer);
    expect(b).toEqual(a);
  });

  it("reads the glow from its table within one level of the exact curve", () => {
    const r = createStarRenderer("menu", image);
    r.resize(240, 240);
    const px = new Uint32Array(r.render(2, false).data.buffer);
    // Every drawn colour lies on the glow curve: some brightness gives it within one level per channel.
    const curve = Array.from({ length: 4000 }, (_, i) => channels(glowColor(i / 8)));
    for (const p of new Set(px)) {
      const [r0, g0, b0] = channels(p);
      const near = curve.some(([r1, g1, b1]) => Math.abs(r1 - r0) <= 1 && Math.abs(g1 - g0) <= 1 && Math.abs(b1 - b0) <= 1);
      expect(near).toBe(true);
    }
  });

  it("draws exactly the frame the flow's formula gives (the precomputed waves change no pixel)", () => {
    // The original renderer, every wave as its own sin/cos: the reference the fast one must match pixel for pixel.
    const referenceFrame = (T: number, CW: number, CH: number) => {
      const P = makeStars();
      const acc = new Float32Array(CW * CH);
      const ang = 0.42 * Math.sin(T * 0.085);
      const tilt = 0.22 + 0.08 * Math.sin(T * 0.11);
      const [ca, sa, ct, st] = [Math.cos(ang), Math.sin(ang), Math.cos(tilt), Math.sin(tilt)];
      const { f, ox, oy } = starFrame("hero", CW, CH, false);
      const dim = Math.max(0.32, Math.min(1, (f / 1035) ** 2)) * 44;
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
        const z2 = y * st + z1 * ct + 4.4;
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
      return Uint32Array.from(acc, (a) => (a === 0 ? BACKGROUND : glowColor((Math.min(4095, (a * 4) | 0) + 0.5) / 4)));
    };

    const [w, h] = [900, 560];
    const r = createStarRenderer("hero", image);
    r.resize(w, h);
    for (const T of [2, 41.7, 900.3]) {
      const got = new Uint32Array(r.render(T, false).data.buffer);
      const want = referenceFrame(T, w, h);
      let diff = 0;
      for (let k = 0; k < want.length; k++) if (got[k] !== want[k]) diff++;
      expect(diff).toBe(0);
    }
  });

  it("draws the resting frame when the camera has not moved (dolly 0 is the default)", () => {
    const r = createStarRenderer("hero", image);
    r.resize(320, 180);
    const a = Uint32Array.from(new Uint32Array(r.render(2, false).data.buffer));
    const b = new Uint32Array(r.render(2, false, 0).data.buffer);
    expect(b).toEqual(a);
  });

  it("flies into the cloud: the glow grows on the way in, and inside it the near particles fill the frame", () => {
    const [w, h] = [320, 180];
    const r = createStarRenderer("hero", image);
    r.resize(w, h);
    const frameAt = (dolly: number) => Uint32Array.from(new Uint32Array(r.render(2, false, dolly).data.buffer));
    // Pixels well into the glow (red channel past 90 of 255).
    const bright = (px: Uint32Array) => px.filter((p) => (p & 255) > 90).length;
    // Tiles of a 10×10 grid holding more than 20 clearly lit pixels: how much of the frame the particles cover.
    const filled = (px: Uint32Array) => {
      let n = 0;
      for (let ty = 0; ty < h; ty += h / 10)
        for (let tx = 0; tx < w; tx += w / 10) {
          let lit = 0;
          for (let y = ty; y < ty + h / 10; y++)
            for (let x = tx; x < tx + w / 10; x++) if ((px[y * w + x] & 255) > 60) lit++;
          if (lit > 20) n++;
        }
      return n;
    };
    const rest = frameAt(0);
    expect(bright(frameAt(0.75))).toBeGreaterThan(bright(rest) * 2);
    expect(filled(frameAt(1))).toBeGreaterThan(filled(rest) * 1.5);
  });
});
