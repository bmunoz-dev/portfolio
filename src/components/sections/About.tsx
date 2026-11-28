import Image from "next/image";
import type { About as AboutContent } from "@/content/schemas";
import { ActivityPanel } from "@/components/live/ActivityPanel";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./About.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";

export function About({ about, dict }: { about: AboutContent; dict: Dictionary }) {
  return (
    <section id="about" className={sectionClass} aria-labelledby="about-title">
      <SectionHeader id="about-title" num="04" title="ABOUT" />
      <div className={s.layout}>
        <div className={s.text}>
          {about.photo && (
            <Image className={s.photo} src={about.photo.src} alt={about.photo.alt} width={480} height={600} />
          )}
          {about.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <div id="activity-slot" className={s.slot}>
          <ActivityPanel dict={dict} />
        </div>
      </div>
    </section>
  );
}
