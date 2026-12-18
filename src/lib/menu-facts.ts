import type { DropMeta, Profile } from "@/content/schemas";
import type { Locale } from "@/i18n/config";

/** The real data the menu poster shows beside its words, in the page's language. */
export type MenuFacts = {
  /** Each drop in order; a published one carries the link to its page, a coming-soon one has none. */
  drops: { title: string; href: string | null }[];
  email: string;
  /** "EDICIÓN 2026", for the poster's vertical strip. */
  collection: string;
};

type Input = {
  drops: DropMeta[];
  profile: Profile;
  lang: Locale;
};

export function menuFacts({ drops, profile, lang }: Input): MenuFacts {
  return {
    drops: drops.map((d) => ({
      title: d.title,
      href: d.status === "published" ? `/${lang}/drops/${d.slug}` : null,
    })),
    email: profile.email,
    collection: profile.spec.collection,
  };
}
