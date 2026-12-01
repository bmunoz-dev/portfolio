import type { Dictionary } from "../i18n/get-dictionary";
import type { ProfileSection } from "./profile-sections";

/** One row of the hero's facts: a small grey label over its value. */
export type HeroFact = [label: string, value: string];

type Labels = Dictionary["hero"]["facts"];
type Data = Record<string, unknown>;

const text = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const list = (v: unknown, sep: string): string | null => {
  if (!Array.isArray(v)) return null;
  const items = v.filter((x): x is string => typeof x === "string" && x.trim() !== "");
  return items.length ? items.join(sep) : null;
};

/** Keeps the rows that have a value: a field the response lacks is left out, never filled in. */
function rows(pairs: [string, string | null][]): HeroFact[] {
  return pairs.filter((p): p is HeroFact => p[1] !== null);
}

/**
 * The three facts the hero shows for a route, read from that route's response body (`data`, from the API or its
 * local copy). The body is free-form, so every field is checked before it is shown.
 */
export function toHeroFacts(section: ProfileSection, data: Data, labels: Labels): HeroFact[] {
  switch (section) {
    case "whoami":
      return rows([
        [labels.role, text(data.role)],
        [labels.city, text(data.city)],
        [labels.experience, text(data.experience)],
      ]);
    case "stack":
      return rows([
        [labels.languages, list(data.languages, ", ")],
        [labels.data, list(data.data, ", ")],
        [labels.testing, list(data.testing, ", ")],
      ]);
    case "availability":
      return rows([
        [labels.available, typeof data.available === "boolean" ? (data.available ? labels.availableYes : labels.availableNo) : null],
        [labels.modes, list(data.modes, " / ")],
        [labels.place, text(data.city)],
      ]);
    case "drops": {
      const items = Array.isArray(data.items) ? data.items : [];
      return items
        .filter((i): i is Data => typeof i === "object" && i !== null)
        .map((i): [string | null, string | null] => [text(i.title), text(i.metric) ?? text(i.key)])
        .filter((p): p is HeroFact => p[0] !== null && p[1] !== null)
        .slice(0, 3);
    }
  }
}
