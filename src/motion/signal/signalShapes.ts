import type { ProfileSection } from "@/lib/profile-sections";

/*
 * The shapes the hero's point cloud takes, one per API route, in a unit space (about -1.6…1.6 on x, -1…1 on y and z):
 *   whoami       a sphere (Fibonacci lattice)
 *   stack        a database: three stacked discs, mostly their rims
 *   availability a globe of meridians and parallels, with a cluster of hot points on Medellín
 *   drops        a wave ribbon
 * Pure and seeded, so the same route always draws the same cloud.
 */

export type Rng = () => number;

/** Small seeded PRNG (mulberry32). */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How many points of the globe sit on Medellín (the first ones). */
export const MEDELLIN_POINTS = 90;

const MEDELLIN_LAT = (6.25 * Math.PI) / 180;
// Rotated so Medellín faces the viewer early in the spin.
const MEDELLIN_LON = (-75.56 * Math.PI) / 180 + Math.PI * 0.55;

type Point = [number, number, number];

function point(section: ProfileSection, i: number, n: number, r: Rng): Point {
  const jitter = (a: number) => (r() * 2 - 1) * a;
  switch (section) {
    case "whoami": {
      const k = i + 0.5;
      const phi = Math.acos(1 - (2 * k) / n);
      const theta = Math.PI * (1 + Math.sqrt(5)) * k;
      const rad = 1 + jitter(0.04);
      return [rad * Math.cos(theta) * Math.sin(phi), rad * Math.cos(phi), rad * Math.sin(theta) * Math.sin(phi)];
    }
    case "stack": {
      const disc = i % 3;
      const a = r() * Math.PI * 2;
      const rim = r() < 0.7;
      const rad = (rim ? 1 : Math.sqrt(r())) * 1.05;
      const y = (disc - 1) * 0.62 + (rim ? jitter(0.16) : 0.18);
      return [rad * Math.cos(a), y, rad * Math.sin(a)];
    }
    case "availability": {
      if (i < MEDELLIN_POINTS) {
        const lift = 1 + (i < 20 ? r() * 0.25 : 0);
        return [
          lift * Math.cos(MEDELLIN_LAT) * Math.cos(MEDELLIN_LON) + jitter(0.03),
          lift * Math.sin(MEDELLIN_LAT) + jitter(0.03),
          lift * Math.cos(MEDELLIN_LAT) * Math.sin(MEDELLIN_LON) + jitter(0.03),
        ];
      }
      const a = r() * Math.PI * 2;
      if (r() < 0.5) {
        const lon = (Math.floor(r() * 9) / 9) * Math.PI;
        return [Math.cos(a) * Math.cos(lon), Math.sin(a), Math.cos(a) * Math.sin(lon)];
      }
      const lat = ((Math.floor(r() * 7) - 3) * Math.PI) / 8;
      return [Math.cos(lat) * Math.cos(a), Math.sin(lat), Math.cos(lat) * Math.sin(a)];
    }
    case "drops": {
      const u = r() * 2 - 1;
      const v = r() * 2 - 1;
      return [u * 1.6, Math.sin(u * 5) * 0.28 + v * 0.12 + Math.cos(v * 3 + u * 2) * 0.08, v * 0.55];
    }
  }
}

/** The target position of every point (x, y, z interleaved) and which points glow in the accent colour. */
export function buildShape(section: ProfileSection, n: number, seed = 7): { targets: Float32Array; hot: Uint8Array } {
  const r = seeded(seed);
  const targets = new Float32Array(n * 3);
  const hot = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = point(section, i, n, r);
    targets[i * 3] = x;
    targets[i * 3 + 1] = y;
    targets[i * 3 + 2] = z;
    hot[i] = section === "availability" ? (i < MEDELLIN_POINTS ? 1 : 0) : r() < 0.06 ? 1 : 0;
  }
  return { targets, hot };
}
