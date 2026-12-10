/*
 * Fitting a drop's name to its card ("Carta"): every row shares one font size, and each row then stretches on
 * Anybody's wdth axis (50 condensed … 150 extended) until it runs edge to edge.
 */

export const WDTH_MIN = 50;
export const WDTH_MAX = 150;
/** Line height of the rows (also in Drops.module.css): the size that fits `rows` rows in a given height. */
const LINE = 0.82;
/** A hair of slack, so subpixel rounding never pushes a row past the edge. */
const SLACK = 0.985;

/** The widest wdth at which a row is at most the box's width (`widthAt(wdth)` measures the row at that wdth). */
export function fitWdth(widthAt: (wdth: number) => number, avail: number): number {
  const max = avail * SLACK;
  if (widthAt(WDTH_MAX) <= max) return WDTH_MAX;
  let lo = WDTH_MIN;
  let hi = WDTH_MAX;
  for (let k = 0; k < 14; k++) {
    const mid = (lo + hi) / 2;
    if (widthAt(mid) > max) hi = mid;
    else lo = mid;
  }
  return Math.floor(lo * 10) / 10;
}

/**
 * The shared font size (px): as tall as the box allows for `rows` rows, but small enough that the widest row
 * still fits at wdth 50, with the same allowance for rounding. `widestAt50` is that row's width at 100px and wdth 50.
 */
export function fitSize(box: { width: number; height: number }, widestAt50: number, rows: number): number {
  return Math.min(box.height / rows / LINE, (100 * box.width * SLACK) / widestAt50);
}
