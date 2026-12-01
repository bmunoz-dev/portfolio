/*
 * How far the pinned hero has descended under the wand's light: 0 at the top, 1 once the pin's timeline ends.
 * The scrubbed timeline (buildHeroDive) writes it and the Lumos wand reads it, one value per stage.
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

/** Stores the stage's dive and tells its listeners, only when the value changes. */
export function setDive(stage: HTMLElement, value: number): void {
  const entry = entryFor(stage);
  if (entry.value === value) return;
  entry.value = value;
  for (const cb of entry.listeners) cb(value);
}

/** The stage's dive; 0 if it never descended. */
export function getDive(stage: HTMLElement): number {
  return entries.get(stage)?.value ?? 0;
}

/** Calls `cb` with every new dive of the stage. Returns the function that stops listening. */
export function onDive(stage: HTMLElement, cb: (value: number) => void): () => void {
  const { listeners } = entryFor(stage);
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
