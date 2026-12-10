import type { ChangelogEntry, DropMeta, Profile } from "@/content/schemas";
import type { Locale } from "@/i18n/config";

/** The real data the menu poster shows beside its words, in the page's language. */
export type MenuFacts = {
  /** "3 drops", singular or plural for the page's language. */
  drops: string;
  dropTitles: string[];
  /** The newest changelog entry, "v1.0 · Jul 2026–hoy"; null without a changelog. */
  latest: string | null;
  email: string;
  displayName: string;
  /** "EDICIÓN 2026", for the poster's vertical strip. */
  collection: string;
};

type Input = {
  drops: DropMeta[];
  changelog: ChangelogEntry[];
  profile: Profile;
  dropForms: { one: string; other: string };
  lang: Locale;
};

export function menuFacts({ drops, changelog, profile, dropForms, lang }: Input): MenuFacts {
  const form = new Intl.PluralRules(lang).select(drops.length) === "one" ? dropForms.one : dropForms.other;
  const first = changelog[0];
  return {
    drops: form.replace("{n}", String(drops.length)),
    dropTitles: drops.map((d) => d.title),
    latest: first ? `${first.version} · ${first.period}` : null,
    email: profile.email,
    displayName: profile.displayName,
    collection: profile.spec.collection,
  };
}
