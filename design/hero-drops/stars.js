// The site's particle field (src/motion/stars), drawn here on the main thread.
const STRIDE = 6;
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let q = a;
    q = Math.imul(q ^ (q >>> 15), q | 1);
    q ^= q + Math.imul(q ^ (q >>> 7), q | 61);
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
}
function makeStars(count = 42000, seed = 7) {
  const r = seeded(seed);
  const bell = () => (r() + r() + r() + r() - 2) / 2;
  const out = new Float32Array(count * STRIDE);
  for (let n = 0; n < count; n++) {
    const o = n * STRIDE;
    if (r() < 0.2) {
      out[o] = bell() * 0.6;
      out[o + 1] = bell() * 0.5;
      out[o + 2] = bell() * 0.6;
    } else {
      out[o] = (r() * 2 - 1) * 4.6;
      out[o + 1] = (r() * 2 - 1) * 2.9;
      out[o + 2] = (r() * 2 - 1) * 2.6;
    }
    out[o + 3] = 0.32 + r() * 0.42;
    out[o + 4] = r() * 6.283;
    out[o + 5] = r() < 0.2 ? 2 : 1;
  }
  return out;
}
const LUT_STEP = 4;
const LUT_SIZE = 4096;
function glowColor(a) {
  const l = a === 0 ? 0 : 238 * (1 - Math.exp(-a / 60));
  return ((255 << 24) | (((12 + l * 0.979) | 0) << 16) | (((1 + l * 0.983) | 0) << 8) | ((17 + l * 0.941) | 0)) >>> 0;
}
const table = new Uint32Array(LUT_SIZE).map((_, i) => glowColor((i + 0.5) / LUT_STEP));

export function createField(canvas) {
  const ctx = canvas.getContext("2d");
  const P = makeStars();
  const count = P.length / STRIDE;
  let CW = 1, CH = 1, img, buf, acc;
  let touched = new Int32Array(1);

  return {
    resize(w, h) {
      CW = canvas.width = Math.max(1, w);
      CH = canvas.height = Math.max(1, h);
      img = ctx.createImageData(CW, CH);
      buf = new Uint32Array(img.data.buffer);
      acc = new Float32Array(CW * CH);
      touched = new Int32Array(CW * CH);
    },
    render(T, small, dolly = 0, trail = 0) {
      const ang = 0.42 * Math.sin(T * 0.085), ca = Math.cos(ang), sa = Math.sin(ang);
      const tilt = 0.22 + 0.08 * Math.sin(T * 0.11), ct = Math.cos(tilt), st = Math.sin(tilt);
      const f = Math.min(CW, CH) * (small ? 0.72 : 1.15);
      const ox = CW * 0.5;
      const oy = CH * (small ? 0.36 : 0.42) - 0.12 * CH * dolly;
      const camZ = 4.4 - 4 * dolly;
      const near = 1 - 0.7 * dolly;
      const dim = Math.max(0.32, Math.min(1, (f / 1035) ** 2)) * 44;
      let n = 0;
      const add = (o, v) => {
        if (acc[o] === 0) touched[n++] = o;
        acc[o] += v;
      };
      for (let k = 0, i = 0; k < count; k++, i += STRIDE) {
        let x = P[i], y = P[i + 1], z = P[i + 2];
        const ph = P[i + 4];
        x += Math.sin(y * 2.3 + T * 0.55 + ph) * Math.cos(z * 1.7 - T * 0.31) * 0.05;
        y += Math.sin(z * 2 + T * 0.43 + ph * 1.3) * 0.03;
        z += Math.cos(P[i] * 2.1 - T * 0.5 + ph) * Math.sin(y * 1.5 + T * 0.36) * 0.05;
        const x1 = x * ca - z * sa, z1 = x * sa + z * ca;
        const y2 = y * ct - z1 * st, z2 = y * st + z1 * ct + camZ;
        if (z2 < near) continue;
        const zz = z2;
        const sx = ox + (x1 * f) / zz;
        const sy = oy - (y2 * f) / zz;
        const v = P[i + 3] * Math.min(1.5, 3.8 / zz) * dim;
        const big = P[i + 5] === 2 || (dolly > 0 && zz < 1.4);
        const px = sx | 0, py = sy | 0;
        if (px < 1 || py < 1 || px >= CW - 1 || py >= CH - 1) continue;
        const o = py * CW + px;
        // Estela: every fifth particle draws out into a vertical line, the others go out.
        if (trail > 0) {
          if (k % 5) { if (trail < 1) add(o, v * (1 - trail)); continue; }
          const len = Math.min(CH - 1 - py, 1 + trail * CH * 0.22 * Math.min(2.4, 3.8 / zz) * (0.4 + P[i + 3]));
          const w = v * (1 - 0.2 * trail);
          for (let j = 0; j < len; j++) add(o + j * CW, w * (1 - j / len));
          continue;
        }
        add(o, v);
        if (big) { add(o + 1, v); add(o + CW, v); add(o + CW + 1, v); }
      }
      buf.fill(glowColor(0));
      for (let k = 0; k < n; k++) {
        const o = touched[k];
        buf[o] = table[Math.min(LUT_SIZE - 1, (acc[o] * LUT_STEP) | 0)];
        acc[o] = 0;
      }
      ctx.putImageData(img, 0, 0);
    },
  };
}
