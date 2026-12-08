import Image from "next/image";
import { ProjectsPanel } from "@/components/live/ProjectsPanel";
import { getWork } from "@/content/load";
import type { About as AboutContent } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./About.module.css";
import { BlockHead, Experience } from "./Experience";
import { RowsGroup } from "./ProjectRow";
import { SectionHeader, sectionClass } from "./SectionHeader";

export function About({ about, dict, lang }: { about: AboutContent; dict: Dictionary; lang: Locale }) {
  const [lead, ...rest] = about.paragraphs;
  const work = getWork(lang);
  return (
    <section id="about" className={sectionClass} aria-labelledby="about-title" data-cursor="meet">
      <SectionHeader id="about-title" num="04" title="ABOUT" />
      <div className={s.intro}>
        <div className={about.photo ? s.withPhoto : undefined}>
          {about.photo && (
            <figure className={s.photoCard}>
              <figcaption className={s.photoHead}>
                <span>ID</span>
                <span aria-hidden="true">B/W</span>
              </figcaption>
              <Image className={s.photo} src={about.photo.src} alt={about.photo.alt} width={480} height={600} />
            </figure>
          )}
          <p className={s.lead}>{lead}</p>
        </div>
        {rest.length > 0 && (
          <div className={s.paragraphs}>
            {rest.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        )}
      </div>
      {/* One row of the job and personal blocks open at a time; the first job area starts open. */}
      <RowsGroup initial={work.groups[0] ? `work-${work.groups[0].id}` : null}>
        <Experience work={work} dict={dict} lang={lang} />
        <BlockHead title={dict.experience.personal} meta={dict.experience.personalMeta} />
        <div id="projects-slot">
          <ProjectsPanel dict={dict} lang={lang} offset={work.groups.length} />
        </div>
      </RowsGroup>
    </section>
  );
}
