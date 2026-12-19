import { readFileSync } from "node:fs";
import path from "node:path";

let cached: string | undefined;
const tokensCss = () => (cached ??= readFileSync(path.join(process.cwd(), "src/styles/tokens.css"), "utf8"));

/**
 * A design token's value as tokens.css writes it, for build-time code that cannot read CSS variables (the satori
 * share image). A token that points at another (`var(--x)`) resolves to that one's value.
 */
export function tokenValue(name: string, css: string = tokensCss()): string {
  const match = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`tokens.css has no --${name}`);
  const value = match[1].trim();
  const ref = value.match(/^var\(--([\w-]+)\)$/);
  return ref ? tokenValue(ref[1], css) : value;
}
