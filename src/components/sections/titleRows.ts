const hasWord = (s: string) => /[\p{L}\p{N}]/u.test(s);

/**
 * The rows a drop's name is set in on its card: the frontmatter's `rows` when given, else one row per word.
 * A word with no letters or digits ("+") is glued to the next word, or to the previous one when it is last.
 */
export function titleRows(title: string, rows?: string[]): string[] {
  if (rows?.length) return rows;
  const out: string[] = [];
  let pending = "";
  for (const word of title.trim().split(/\s+/).filter(Boolean)) {
    if (!hasWord(word)) {
      pending = pending ? `${pending} ${word}` : word;
      continue;
    }
    out.push(pending ? `${pending} ${word}` : word);
    pending = "";
  }
  if (pending) {
    if (out.length) out[out.length - 1] += ` ${pending}`;
    else out.push(pending);
  }
  return out;
}
