/** Floats per particle: x y z | brightness phase size. */
export const STRIDE = 6;

/** Small seeded PRNG (mulberry32), so the field is the same on every load. */
export function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let q = a;
    q = Math.imul(q ^ (q >>> 15), q | 1);
    q ^= q + Math.imul(q ^ (q >>> 7), q | 61);
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A field of stars across the whole hero with a soft glow in the centre (a fifth of the particles, in a bell around
 * the origin). One particle in five is drawn as a 2×2 cube.
 */
export function makeStars(count = 42000, seed = 7): Float32Array {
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

/** Where a field is drawn: full-screen behind the hero, or in a box of its own inside the menu poster. */
export type StarFrameKind = "hero" | "menu";

/** Set on <html> while the menu is open: the hero's field is covered then, so it stops animating. */
export const MENU_OPEN_ATTR = "data-menu-open";

/**
 * Projection scale and centre for a canvas of cw×ch pixels. The hero keeps its own framing; the menu centres a
 * larger projection, so the glow fills the box and the outer stars fall past its edges.
 */
export function starFrame(kind: StarFrameKind, cw: number, ch: number, small: boolean) {
  const m = Math.min(cw, ch);
  if (kind === "menu") return { f: m * 2.6, ox: cw * 0.5, oy: ch * 0.5 };
  return { f: m * (small ? 0.72 : 1.15), ox: cw * 0.5, oy: ch * (small ? 0.36 : 0.42) };
}

/**
 * How far the hero's camera has flown into the cloud (0..1) when `scrolled` pixels of the hero have gone past the
 * top of the viewport: all the way in once 45 % of it has gone, eased in and out (smoothstep), so the flight starts
 * and lands softly. It ends early on purpose: the name rises over the middle of the frame as the hero leaves, and the
 * flight has to happen in the sky above it.
 */
export function dollyProgress(scrolled: number, heroHeight: number): number {
  if (heroHeight <= 0) return 0;
  const t = Math.min(1, Math.max(0, scrolled / (heroHeight * 0.45)));
  return t * t * (3 - 2 * t);
}
