import { notFound } from "next/navigation";
import { Hero } from "@/components/hero/Hero";
import { Footer } from "@/components/layout/Footer";
import { Nav } from "@/components/layout/Nav";
import { About } from "@/components/sections/About";
import { Changelog } from "@/components/sections/Changelog";
import { Contact } from "@/components/sections/Contact";
import { Drops } from "@/components/sections/Drops";
import { Material } from "@/components/sections/Material";
import { getAbout, getChangelog, getDrops, getProfile, getStack } from "@/content/load";
import { isLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const dict = getDictionary(lang);
  const profile = getProfile(lang);

  return (
    <>
      <Nav lang={lang} dict={dict} />
      <main id="main">
        <Hero profile={profile} dict={dict} />
        <Drops drops={getDrops(lang)} lang={lang} />
        <Changelog entries={getChangelog(lang)} dict={dict} />
        <Material groups={getStack(lang)} dict={dict} />
        <About about={getAbout(lang)} dict={dict} />
        <Contact profile={profile} dict={dict} />
      </main>
      <Footer dict={dict} />
    </>
  );
}
