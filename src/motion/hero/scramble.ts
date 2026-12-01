const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/{}#<>";
const SHUFFLE_MS = 40;

/** A random glyph that is never the letter's own, so a letter never looks resolved before its turn. */
function glyphOtherThan(final: string): string {
  let g: string;
  do g = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
  while (g === final.toUpperCase());
  return g;
}

/**
 * Letter flap: every letter shows random glyphs and resolves to its own text at `startMs + i * charMs`, left to
 * right. Scrambling letters carry `data-scrambling` (for styling). Returns a cancel that leaves the final text.
 */
export function scrambleChars(
  chars: HTMLElement[],
  { charMs = 28, startMs = 140 }: { charMs?: number; startMs?: number } = {},
): () => void {
  if (chars.length === 0) return () => {};
  const finals = chars.map((c) => c.textContent ?? "");
  const pending = new Set(chars.map((_, i) => i));

  const resolve = (i: number) => {
    pending.delete(i);
    chars[i].textContent = finals[i];
    delete chars[i].dataset.scrambling;
  };
  const shuffle = () => {
    for (const i of pending) chars[i].textContent = glyphOtherThan(finals[i]);
  };

  for (const i of pending) chars[i].dataset.scrambling = "";
  shuffle();
  const shuffler = setInterval(shuffle, SHUFFLE_MS);
  const timers = chars.map((_, i) =>
    setTimeout(() => {
      resolve(i);
      if (pending.size === 0) clearInterval(shuffler);
    }, startMs + i * charMs),
  );

  return () => {
    clearInterval(shuffler);
    timers.forEach(clearTimeout);
    for (const i of [...pending]) resolve(i);
  };
}
