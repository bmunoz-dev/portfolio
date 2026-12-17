import type { ReactNode } from "react";
import { ProjectsPanel, activityAnchor } from "@/components/live/ProjectsPanel";
import type { DropMeta } from "@/content/schemas";
import { SiteFrame, type SiteFrameProps } from "@/layouts/SiteFrame";
import { projectsForDrop } from "@/lib/projects";
import type { TocItem } from "@/lib/toc";
import { CaseStudyHeader } from "./CaseStudyHeader";
import s from "./CaseStudy.module.css";
import { Toc } from "./Toc";

type Props = SiteFrameProps & {
  drop: DropMeta;
  number: number;
  toc: TocItem[];
  children: ReactNode;
};

export function DropPage({ drop, number, toc, children, ...frame }: Props) {
  const { dict, lang } = frame;
  const projects = projectsForDrop(drop.slug);
  const headings = projects.length
    ? [...toc, { id: activityAnchor, text: dict.projects.panelLabel }]
    : toc;

  return (
    <SiteFrame {...frame}>
      {/* The whole page reads; its links and tabs say their own action (the closest data-cursor wins). */}
      <main id="main" className={s.main} data-cursor="read">
        <CaseStudyHeader drop={drop} number={number} lang={lang} dict={dict.caseStudy} />
        <div className={s.layout}>
          {headings.length > 0 && <Toc items={headings} label={dict.caseStudy.toc} />}
          <div className={s.body}>
            {children}
            {projects.length > 0 && <ProjectsPanel projects={projects} labels={dict.projects} lang={lang} />}
          </div>
        </div>
      </main>
    </SiteFrame>
  );
}
