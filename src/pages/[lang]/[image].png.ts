import type { APIRoute, GetStaticPaths } from "astro";
import { shareImage } from "@/components/case-study/share-image";
import { defaultLocale, isLocale, locales } from "@/i18n/config";

export const getStaticPaths = (() => locales.flatMap((lang) =>
  ["opengraph-image", "twitter-image"].map((image) => ({ params: { lang, image } })),
)) satisfies GetStaticPaths;

export const GET: APIRoute = ({ params }) => {
  const lang = params.lang ?? "";
  return shareImage(isLocale(lang) ? lang : defaultLocale);
};
