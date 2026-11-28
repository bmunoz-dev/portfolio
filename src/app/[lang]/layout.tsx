import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StatusProvider } from "@/components/live/StatusProvider";
import { getDictionary } from "@/i18n/get-dictionary";
import { Cursor } from "@/motion/cursor/Cursor";
import { MotionProvider } from "@/motion/MotionProvider";
import { SmoothScroll } from "@/motion/SmoothScroll";
import { isLocale, locales } from "@/i18n/config";
import { siteUrl } from "@/lib/env";
import { siteName } from "@/lib/site";
import { fontVariables } from "../fonts";
import "@/styles/globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const { title, description } = getDictionary(lang).meta;
  return {
    metadataBase: new URL(siteUrl()),
    title,
    description,
    alternates: {
      canonical: `/${lang}`,
      languages: { es: "/es", en: "/en", "x-default": "/en" },
    },
    openGraph: {
      type: "website",
      siteName,
      title,
      description,
      url: `/${lang}`,
      locale: lang === "es" ? "es_ES" : "en_US",
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} className={fontVariables}>
      <body>
        <MotionProvider>
          <SmoothScroll />
          <Cursor dict={getDictionary(lang).cursor} />
          <StatusProvider>{children}</StatusProvider>
        </MotionProvider>
      </body>
    </html>
  );
}
