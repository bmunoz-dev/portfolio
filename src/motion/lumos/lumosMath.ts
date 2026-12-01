/*
 * The Lumos wand's numbers, kept pure so they can be tested. Time `t` is in the preview's units: it grows by 0.008
 * per 60 Hz frame (about 0.48 per second), so the idle path and the breathing match the approved mockup.
 */

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** The wand grows with the stage: 1.2× on phones and laptops, 1.5× at 1440, 1.85× at most. */
export function wandScale(width: number): number {
  return clamp(width / 960, 1.2, 1.85);
}

/** Radius of the light: 15% of the width (130–250 px), up to the whole stage with `boost`, breathing 3.5%. */
export function lightRadius(width: number, height: number, boost: number, t: number): number {
  return (clamp(width * 0.15, 130, 250) + boost * Math.hypot(width, height)) * (1 + 0.035 * Math.sin(3 * t));
}

/** Smoothstep from `a` to `b`, clamped to 0–1: no jump in speed at either end. */
export function smooth(a: number, b: number, x: number): number {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
}

/**
 * Radius of the light while the pinned hero descends under it: from the wand's own light (`base`) at `dive` 0 to
 * 1.15× `far`, the distance from the light's origin to the stage's farthest corner, fully open at `dive` 0.62.
 */
export function diveRadius(base: number, far: number, dive: number): number {
  return base + (far * 1.15 - base) * smooth(0, 0.62, dive);
}

/** Where the wand drifts when no pointer leads it: a slow loop over the headline. */
export function idlePoint(t: number, width: number, height: number): { x: number; y: number } {
  return { x: width * (0.4 + 0.22 * Math.sin(0.6 * t)), y: height * (0.5 + 0.07 * Math.sin(1.1 * t)) };
}

/** Angle of the wand (degrees, 0 = pointing right from the tip): 50° at rest, leaning up to 26° with `vx`. */
export function tiltFor(vx: number): number {
  return 50 + clamp(vx * 1.5, -26, 26);
}

/** A mote of light: position, speed per frame, life (1 → 0), radius, wobble phase and life spent per frame. */
export type Mote = { x: number; y: number; vx: number; vy: number; life: number; r: number; phase: number; decay: number };

/** One 60 Hz step: every mote drifts (with a small sideways wobble) and ages; the spent ones are dropped. */
export function stepMotes(motes: Mote[], t: number): Mote[] {
  const next: Mote[] = [];
  for (const m of motes) {
    const life = m.life - m.decay;
    if (life <= 0) continue;
    next.push({ ...m, life, x: m.x + m.vx + Math.sin(t * 5 + m.phase) * 0.18, y: m.y + m.vy });
  }
  return next;
}
