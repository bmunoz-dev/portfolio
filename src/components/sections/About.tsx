import Image from "next/image";
import type { About as AboutContent } from "@/content/schemas";
import { ActivityPanel } from "@/components/live/ActivityPanel";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./About.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";

export function About({ about, dict }: { about: AboutContent; dict: Dictionary }) {
  return (
    <section id="about" className={sectionClass} aria-labelledby="about-title" data-cursor="meet">
      <SectionHeader id="about-title" num="04" title="ABOUT" />
      <div className={s.layout}>
        <div className={about.photo ? `${s.text} ${s.withPhoto}` : s.text}>
          {about.photo && (
            <figure className={s.photoCard}>
              <figcaption className={s.photoHead}>
                <span>ID</span>
                <span aria-hidden="true">B/W</span>
              </figcaption>
              <Image className={s.photo} src={about.photo.src} alt={about.photo.alt} width={480} height={600} />
            </figure>
          )}
          <div className={s.paragraphs}>
            {about.paragraphs.map((p, i) => (
              <p key={i} className={i === 0 ? s.lead : undefined}>
                {p}
              </p>
            ))}
          </div>
        </div>
        <div id="activity-slot" className={s.slot}>
          <ActivityPanel dict={dict} />
        </div>
      </div>
    </section>
  );
}
