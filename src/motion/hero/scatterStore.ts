/*
 * How far the pinned hero's point cloud has scattered: 0 at the top, 1 once the pin's timeline ends.
 * The scrubbed timeline (buildHeroScatter) writes it and the point cloud (SignalField) reads it, one value per stage.
 */

type Entry = { value: number; listeners: Set<(value: number) => void> };

const entries = new WeakMap<HTMLElement, Entry>();

function entryFor(stage: HTMLElement): Entry {
  let entry = entries.get(stage);
  if (!entry) {
    entry = { value: 0, listeners: new Set() };
    entries.set(stage, entry);
  }
  return entry;
}

/** Stores the stage's scatter and tells its listeners, only when the value changes. */
export function setScatter(stage: HTMLElement, value: number): void {
  const entry = entryFor(stage);
  if (entry.value === value) return;
  entry.value = value;
  for (const cb of entry.listeners) cb(value);
}

/** The stage's scatter; 0 if it never scattered. */
export function getScatter(stage: HTMLElement): number {
  return entries.get(stage)?.value ?? 0;
}

/** Calls `cb` with every new scatter of the stage. Returns the function that stops listening. */
export function onScatter(stage: HTMLElement, cb: (value: number) => void): () => void {
  const { listeners } = entryFor(stage);
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
