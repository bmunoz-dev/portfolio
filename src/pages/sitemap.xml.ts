import type { APIRoute } from "astro";
import { getDrops } from "@/content/read";
import { getWork, workAreas } from "@/content/work";
import { locales } from "@/i18n/config";
import { siteUrl } from "@/lib/env";

const xml = (s: string) => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&apos;");

export const GET: APIRoute = () => {
  const base = siteUrl();
  const homes = locales.map((lang) => {
    const alternates = locales.map((l) =>
      `<xhtml:link rel="alternate" hreflang="${l}" href="${xml(`${base}/${l}`)}"/>`,
    );
    return `<url><loc>${xml(`${base}/${lang}`)}</loc>${alternates.join("")}</url>`;
  });
  const drops = locales.flatMap((lang) => getDrops(lang)
    .filter((drop) => drop.status === "published")
    .map((drop) => `<url><loc>${xml(`${base}/${lang}/drops/${drop.slug}`)}</loc></url>`));
  const work = locales.flatMap((lang) => workAreas(getWork(lang))
    .map(({ group }) => `<url><loc>${xml(`${base}/${lang}/work/${group.id}`)}</loc></url>`));
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n`
    + `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n`
    + `${[...homes, ...drops, ...work].join("\n")}\n</urlset>\n`;
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
