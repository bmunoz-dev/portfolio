import { notFound } from "next/navigation";
import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/sections/About";
import { Changelog } from "@/components/sections/Changelog";
import { Contact } from "@/components/sections/Contact";
import { Drops } from "@/components/sections/Drops";
import { Material } from "@/components/sections/Material";
import { buildHeroFallback } from "@/content/hero-fallback";
import { getAbout, getChangelog, getDrops, getProfile, getStack, getXraySnippets } from "@/content/load";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const profile = getProfile(lang);

  return (
    <main id="main">
      <Hero
        profile={profile}
        dict={dict}
        lang={lang}
        fallback={buildHeroFallback(lang, dict)}
        xray={getXraySnippets()}
      />
      <Drops drops={getDrops(lang)} lang={lang} />
      <Changelog entries={getChangelog(lang)} dict={dict} />
      <Material groups={getStack(lang)} dict={dict} />
      <About about={getAbout(lang)} dict={dict} lang={lang} />
      <Contact profile={profile} dict={dict} />
    </main>
  );
}
