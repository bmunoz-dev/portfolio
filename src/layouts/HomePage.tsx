import type { ReactNode } from "react";
import { Hero } from "@/components/hero/Hero";
import { About } from "@/components/sections/About";
import { Contact } from "@/components/sections/Contact";
import { Drops } from "@/components/sections/Drops";
import type { About as AboutContent, DropMeta } from "@/content/schemas";
import type { WorkHistory } from "@/content/work";
import { SiteFrame, type SiteFrameProps } from "./SiteFrame";

type Props = SiteFrameProps & {
  about: AboutContent;
  drops: DropMeta[];
  material?: ReactNode;
  work: WorkHistory;
};

export function HomePage({ about, drops, material, work, ...frame }: Props) {
  const { dict, profile, lang } = frame;
  return (
    <SiteFrame {...frame}>
      <main id="main">
        <Hero profile={profile} dict={dict} />
        <Drops drops={drops} lang={lang} viewLabel={dict.cursor.viewDrop} indexLabel={dict.drops.index} />
        {material}
        <About about={about} dict={dict} lang={lang} work={work} />
        <Contact profile={profile} dict={dict} />
      </main>
    </SiteFrame>
  );
}
