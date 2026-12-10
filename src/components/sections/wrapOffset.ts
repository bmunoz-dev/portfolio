/**
 * Folds a tape's drag offset into (-list, 0]. The tiles repeat every list width, so any offset is shown by one in
 * that range, and keeping it there means the track never runs out of copies however far the tape is dragged.
 */
export function wrapOffset(offset: number, list: number): number {
  if (list <= 0) return 0;
  const r = offset % list;
  const wrapped = r > 0 ? r - list : r;
  return wrapped === 0 ? 0 : wrapped; // no -0
}
