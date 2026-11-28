import type { MetadataRoute } from "next";
import { getDrops } from "@/content/load";
import { locales } from "@/i18n/config";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const home = locales.map((lang) => ({
    url: `${siteUrl}/${lang}`,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${siteUrl}/${l}`])) },
  }));
  const drops = locales.flatMap((lang) =>
    getDrops(lang)
      .filter((d) => d.status === "published")
      .map((d) => ({ url: `${siteUrl}/${lang}/drops/${d.slug}` })),
  );
  return [...home, ...drops];
}
