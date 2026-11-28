import type { MetadataRoute } from "next";
import { getDrops } from "@/content/load";
import { locales } from "@/i18n/config";
import { siteUrl } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  const home = locales.map((lang) => ({
    url: `${base}/${lang}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}`])) },
  }));
  const drops = locales.flatMap((lang) =>
    getDrops(lang)
      .filter((d) => d.status === "published")
      .map((d) => ({ url: `${base}/${lang}/drops/${d.slug}` })),
  );
  return [...home, ...drops];
}
