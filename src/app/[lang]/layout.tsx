import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StatusProvider } from "@/components/live/StatusProvider";
import { getDictionary } from "@/i18n/get-dictionary";
import { Cursor } from "@/motion/cursor/Cursor";
import { MotionProvider } from "@/motion/MotionProvider";
import { SmoothScroll } from "@/motion/SmoothScroll";
import { isLocale, locales } from "@/i18n/config";
import { fontVariables } from "../fonts";
import "@/styles/globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const metadata: Metadata = {
  title: "BM® Studio",
  description: "Backend developer portfolio.",
};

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
