import type { WorkView } from "@/content/work";
import type { About as AboutContent } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./About.module.css";
import { Experience } from "./Experience";
import { RowsGroup } from "./ProjectRow";
import { sectionClass } from "./SectionHeader";

export function About({ about, dict, lang, work }: { about: AboutContent; dict: Dictionary; lang: Locale; work: WorkView }) {
  const [lead, ...rest] = about.paragraphs;
  return (
    <section id="about" className={`${sectionClass} ${s.about}`} aria-labelledby="about-title" data-cursor="meet">
      <h2 id="about-title" className={s.title}>
        <span>03</span>{" "}ABOUT
      </h2>
      <div className={s.intro}>
        <div className={s.statement}>
          {about.photo && (
            <figure className={s.photoCard}>
              <img className={s.photo} src={about.photo.src} alt={about.photo.alt} width={480} height={600} loading="lazy" decoding="async" />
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
      <RowsGroup initial={work.groups[0] ? `work-${work.groups[0].id}` : null}>
        <Experience work={work} dict={dict} lang={lang} />
      </RowsGroup>
    </section>
  );
}
