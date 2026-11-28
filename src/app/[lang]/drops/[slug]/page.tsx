import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyHeader } from "@/components/case-study/CaseStudyHeader";
import { CaseStudyLayout } from "@/components/case-study/CaseStudyLayout";
import { Mdx } from "@/components/case-study/Mdx";
import { getDrop, getDrops } from "@/content/load";
import { isLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

// Only published drops are pre-rendered; anything else (coming-soon, unknown) is a styled 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.flatMap((lang) =>
    getDrops(lang)
      .filter((d) => d.status === "published")
      .map((d) => ({ lang, slug: d.slug })),
  );
}

type Params = Promise<{ lang: string; slug: string }>;

function load(lang: string, slug: string) {
  if (!isLocale(lang)) return null;
  const drop = getDrop(lang, slug);
  return drop && drop.meta.status === "published" ? { lang, drop } : null;
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  const found = load(lang, slug);
  if (!found) return {};
  return { title: `${found.drop.meta.title} · BM® Studio`, description: found.drop.meta.summary };
}

export default async function DropPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const found = load(lang, slug);
  if (!found) notFound();
  const dict = getDictionary(found.lang);
  return (
    <CaseStudyLayout
      lang={found.lang}
      dict={dict}
      header={<CaseStudyHeader drop={found.drop.meta} dict={dict.caseStudy} />}
    >
      <Mdx source={found.drop.body} />
    </CaseStudyLayout>
  );
}
