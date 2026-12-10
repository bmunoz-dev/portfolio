/** Each letter's width on Anybody's wdth axis (50 condensed … 150 extended): a carved, uneven rhythm. */
const WIDTHS: [number[], number[]] = [
  [138, 60, 150, 76, 124, 64],
  [150, 58, 134, 72, 150],
];

export type NameLetter = { ch: string; wdth: number; row: 0 | 1 };

/** The name in two rows: the first word above, the rest below, upper-cased, one entry per letter. */
export function nameRows(fullName: string): NameLetter[] {
  const [first = "", ...rest] = fullName.trim().split(/\s+/);
  const rows = [first, rest.join("")].map((w) => [...w.toLocaleUpperCase("es")]);
  return rows.flatMap((letters, r) =>
    letters.map((ch, i) => ({ ch, wdth: WIDTHS[r][i % WIDTHS[r].length], row: r as 0 | 1 })),
  );
}

/** The boundary at rest (share of the block given to the top row) at x in 0..1. */
export const restCurve = (x: number) =>
  0.57 + 0.075 * Math.sin(6.2 * x * 0.95 + 0.7) + 0.03 * Math.sin(6.2 * x * 2.1 + 2.1);

/**
 * The boundary while the pointer hovers: the top row rises softly under the pointer (px, 0..1) and a slow swell
 * runs along it. `hover` eases 0 → 1, so at 0 this is the rest curve.
 */
export function hoverCurve(x: number, px: number, hover: number, t: number) {
  const d = x - px;
  const bump = 0.15 * Math.exp(-(d * d) / (2 * 0.12 * 0.12)) - 0.035;
  const ripple = 0.018 * Math.sin(6.2 * x * 1.6 - t * 1.4);
  return Math.max(0.3, Math.min(0.82, restCurve(x) + hover * (bump + ripple)));
}

/**
 * The share a letter spanning a..b (0..1) takes: the top row the lowest boundary over its span, the bottom row the
 * highest, so letters of the two rows never touch.
 */
export function letterShare(row: 0 | 1, a: number, b: number, curve: (x: number) => number) {
  let v = row ? -1 : 2;
  for (let k = 0; k <= 6; k++) {
    const s = curve(a + ((b - a) * k) / 6);
    v = row ? Math.max(v, s) : Math.min(v, s);
  }
  return v;
}
