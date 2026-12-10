import { describe, expect, it } from "vitest";
import { BACKGROUND, createStarRenderer, glowColor } from "./starRender";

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
});
