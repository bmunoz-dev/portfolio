export type XrayTone = "plain" | "keyword" | "value";
export type XrayPart = { text: string; tone: XrayTone };

const KEYWORDS = new Set(
  "@Get @Controller @Module @Injectable import export class return const async await SELECT FROM WHERE INSERT INTO CREATE POLICY USING BEGIN COMMIT SET LOCAL".split(
    " ",
  ),
);

/*
 * One pass over the text: quoted strings, then words (a leading @ allowed), then numbers that stand alone.
 * Anything else falls through as plain text, so joining the parts gives back the input.
 */
const TOKEN = /(['"`])(?:\\.|(?!\1)[^\\\n])*\1|@?[A-Za-z_$][\w$]*|\b\d+(?:[._]\d+)*\b/g;

/** Two-tone highlight for the revealed code: keywords from a fixed list, and string or number literals. */
export function highlightXray(text: string): XrayPart[] {
  const parts: XrayPart[] = [];
  const push = (chunk: string, tone: XrayTone) => {
    if (!chunk) return;
    const last = parts[parts.length - 1];
    if (last && last.tone === tone) last.text += chunk;
    else parts.push({ text: chunk, tone });
  };

  let at = 0;
  for (const m of text.matchAll(TOKEN)) {
    const token = m[0];
    const tone: XrayTone = /^['"`]/.test(token) || /^\d/.test(token) ? "value" : KEYWORDS.has(token) ? "keyword" : "plain";
    push(text.slice(at, m.index), "plain");
    push(token, tone);
    at = m.index + token.length;
  }
  push(text.slice(at), "plain");
  return parts;
}
