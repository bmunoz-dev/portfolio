import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyHeader } from "@/components/case-study/CaseStudyHeader";
import { CaseStudyLayout } from "@/components/case-study/CaseStudyLayout";
import { Mdx } from "@/components/case-study/Mdx";
import { getDrop, getDrops } from "@/content/load";
import { isLocale, locales } from "@/i18n/config";
import { siteName } from "@/lib/site";
import { getDictionary } from "@/i18n/get-dictionary";
import { tocFromMdx } from "@/lib/toc";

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
  const languages: Record<string, string> = {};
  for (const l of locales) {
    const other = getDrop(l, slug);
    if (other && other.meta.status === "published") languages[l] = `/${l}/drops/${slug}`;
  }
  const title = `${found.drop.meta.title} · ${siteName}`;
  return {
    title,
    description: found.drop.meta.summary,
    alternates: { canonical: `/${lang}/drops/${slug}`, languages },
    openGraph: { type: "article", title, description: found.drop.meta.summary, url: `/${lang}/drops/${slug}` },
  };
}

export default async function DropPage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const found = load(lang, slug);
  if (!found) notFound();
  const dict = getDictionary(found.lang);
  const index = getDrops(found.lang).findIndex((d) => d.slug === slug);
  return (
    <CaseStudyLayout
      dict={dict}
      toc={tocFromMdx(found.drop.body)}
      header={
        <CaseStudyHeader
          drop={found.drop.meta}
          number={index >= 0 ? index + 1 : null}
          lang={found.lang}
          dict={dict.caseStudy}
        />
      }
    >
      <Mdx source={found.drop.body} />
    </CaseStudyLayout>
  );
}
