import type { ProfileSection } from "@/lib/profile-sections";

/*
 * The shapes the hero's point cloud takes, one per API route, in a unit space (about -1.6…1.6 on x, -1…1 on y and z):
 *   whoami       a sphere (Fibonacci lattice)
 *   stack        a database: three stacked discs, mostly their rims
 *   availability a handshake: two nodes (client and server) joined by five arcs, packets travelling both ways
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

/** The handshake's two nodes sit at x = ±NODE_X; their radius. */
const NODE_X = 1.05;
const NODE_R = 0.32;
/** How many arcs join the nodes. */
export const LINK_ARCS = 5;
/** Shares of the handshake's points: the nodes, then the arcs, then the packets (the rest). */
const NODES_SHARE = 0.41;
const ARCS_SHARE = 0.44;

/** A point on one of the handshake's arcs, `t` from 0 (client) to 1 (server). */
export function arcPoint(arc: number, t: number): [number, number, number] {
  const s = Math.sin(Math.PI * t);
  const lift = (arc - 2) * 0.28;
  const bend = (arc % 2 ? 1 : -1) * 0.35;
  return [-NODE_X + 2 * NODE_X * t, lift * s - (arc === 2 ? 0.25 * s : 0), bend * s];
}

/** Where a packet is on its arc at `time` (seconds): it loops, client→server or server→client. */
export function packetT(offset: number, dir: 1 | -1, time: number, speed = 0.35): number {
  return (((offset + dir * time * speed) % 1) + 1) % 1;
}

/** The packets of the handshake: which point each is, and its arc, start and direction. */
export type Packets = { first: number; arc: Uint8Array; offset: Float32Array; dir: Int8Array };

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
      if (i < Math.round(n * NODES_SHARE)) {
        const phi = Math.acos(1 - 2 * r());
        const th = r() * Math.PI * 2;
        const cx = i % 2 ? -NODE_X : NODE_X;
        return [cx + NODE_R * Math.cos(th) * Math.sin(phi), NODE_R * Math.cos(phi), NODE_R * Math.sin(th) * Math.sin(phi)];
      }
      const [x, y, z] = arcPoint(Math.floor(r() * LINK_ARCS), r());
      return [x, y + jitter(0.008), z + jitter(0.008)];
    }
    case "drops": {
      const u = r() * 2 - 1;
      const v = r() * 2 - 1;
      return [u * 1.6, Math.sin(u * 5) * 0.28 + v * 0.12 + Math.cos(v * 3 + u * 2) * 0.08, v * 0.55];
    }
  }
}

/**
 * The target position of every point (x, y, z interleaved) and which points glow in the accent colour. The handshake
 * also returns its packets: their targets move along the arcs over time (see packetT).
 */
export function buildShape(
  section: ProfileSection,
  n: number,
  seed = 7,
): { targets: Float32Array; hot: Uint8Array; packets: Packets | null } {
  const r = seeded(seed);
  const targets = new Float32Array(n * 3);
  const hot = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [x, y, z] = point(section, i, n, r);
    targets[i * 3] = x;
    targets[i * 3 + 1] = y;
    targets[i * 3 + 2] = z;
    hot[i] = section === "availability" ? 0 : r() < 0.06 ? 1 : 0;
  }
  if (section !== "availability") return { targets, hot, packets: null };

  const first = Math.round(n * (NODES_SHARE + ARCS_SHARE));
  const count = n - first;
  const packets: Packets = {
    first,
    arc: new Uint8Array(count),
    offset: new Float32Array(count),
    dir: new Int8Array(count),
  };
  for (let k = 0; k < count; k++) {
    packets.arc[k] = Math.floor(r() * LINK_ARCS);
    packets.offset[k] = r();
    packets.dir[k] = r() < 0.5 ? 1 : -1;
    const i = first + k;
    const [x, y, z] = arcPoint(packets.arc[k], packets.offset[k]);
    targets[i * 3] = x;
    targets[i * 3 + 1] = y;
    targets[i * 3 + 2] = z;
    hot[i] = 1;
  }
  return { targets, hot, packets };
}

/** Camera distance of the cloud's perspective (unit space), shared by the drawing and the fit below. */
export const DEPTH = 2.8;

/** How a shape turns: a full spin, or (the wide ones, whose near end would balloon edge-on) a sway around its best angle. */
export type Turn = { from: number; to: number; sway: boolean };

/** The wide shapes rest almost face-on and sway ±0.35 rad: enough to read as 3D, never edge-on. */
const WAVE_REST = 0.15;
const WAVE_SWAY = 0.35;

export function turnOf(section: ProfileSection): Turn {
  // The wave and the handshake are wide: a full spin would turn them edge-on.
  return section === "drops" || section === "availability"
    ? { from: WAVE_REST - WAVE_SWAY, to: WAVE_REST + WAVE_SWAY, sway: true }
    : { from: 0, to: Math.PI * 2, sway: false };
}

/** The spin angle at a moment of the turn: `phase` grows with time (0.6 rad is where the spinning shapes start). */
export function angleAt(turn: Turn, phase: number): number {
  return turn.sway ? WAVE_REST + WAVE_SWAY * Math.sin(phase * 2.5) : 0.6 + phase;
}

/**
 * The largest projected half-width and half-height of a shape at unit scale over every angle of its turn, with the
 * cloud's tilt and perspective. Fitting the cloud to a box with it means no point ever leaves the box as it turns.
 */
export function projectedExtent(targets: Float32Array, tilt: number, turn: Turn, steps = 24): { x: number; y: number } {
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  let mx = 0;
  let my = 0;
  for (let s = 0; s <= steps; s++) {
    const a = turn.from + ((turn.to - turn.from) * s) / steps;
    const cs = Math.cos(a);
    const sn = Math.sin(a);
    for (let o = 0; o < targets.length; o += 3) {
      const x = targets[o] * cs - targets[o + 2] * sn;
      const z = targets[o] * sn + targets[o + 2] * cs;
      const y = targets[o + 1] * ct - z * st;
      const f = DEPTH / (DEPTH + targets[o + 1] * st + z * ct);
      mx = Math.max(mx, Math.abs(x * f));
      my = Math.max(my, Math.abs(y * f));
    }
  }
  return { x: mx, y: my };
}
