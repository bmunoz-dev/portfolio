import type { ReactNode } from "react";
import { workGroupView } from "@/components/sections/workGroup";
import type { WorkFlow, WorkScreen } from "@/content/schemas";
import type { WorkView } from "@/content/work";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { SiteFrame, type SiteFrameProps } from "@/layouts/SiteFrame";
import { slugify } from "@/lib/slug";
import type { TocItem } from "@/lib/toc";
import { periodLabel } from "@/lib/work-period";
import s from "./CaseStudy.module.css";
import { Toc } from "./Toc";
import { WorkFlows } from "./WorkFlows";
import { WorkScreens } from "./WorkScreens";
import w from "./WorkPage.module.css";

type CaseProps = {
  work: WorkView;
  group: WorkView["groups"][number];
  /** The area's 1-based position in About, so the card reads "WORK 01" like its row. */
  number: number;
  dict: Dictionary;
  lang: Locale;
  /** The `##` sections of the area's written case, when it has one (`content/work/<lang>/<id>.mdx`). */
  toc?: TocItem[];
  /** The written case, rendered. */
  children?: ReactNode;
  /** How the area works now (`content/work/<lang>/<id>.flows.json`), when it has walkthroughs. */
  flows?: WorkFlow[] | null;
  /** How the area looks now (`content/work/<lang>/<id>.screens.json`), when it has annotated screens. */
  screens?: WorkScreen[] | null;
};

/**
 * A work area's own page, without the site frame: the drop page's header (back link, company, name, line, spec card),
 * then the drop page's body: a table of contents, the written case, how the area works now (walkthroughs) and how it
 * looks now (annotated screens) and, last, one line of figures from the last snapshot. Each part shows only when the
 * area has it. Private work: nothing links out.
 */
export function WorkCase({ work, group, number, dict, lang, toc = [], children, flows, screens }: CaseProps) {
  const t = dict.work;
  const view = workGroupView(work, group, dict, lang);
  const rows = [
    { key: t.spec.company, value: work.company },
    { key: t.spec.period, value: periodLabel(work.start, work.end, lang, work.until ?? dict.experience.present) },
    { key: t.spec.repos, value: view.repos },
    { key: t.spec.prs, value: String(group.stats.prs) },
  ];
  // The written case's headings come first; a section of the page whose slug they already use takes a suffix.
  const taken = new Set(toc.map((i) => i.id));
  const free = (text: string) => (taken.has(slugify(text)) ? `${slugify(text)}-2` : slugify(text));
  const howId = free(t.how);
  const looksId = free(t.looks);
  const sections = [...(flows ? [{ id: howId, text: t.how }] : []), ...(screens ? [{ id: looksId, text: t.looks }] : [])];
  const figures = (
    <ul className={w.figures} aria-label={t.numbers} data-figures>
      {view.figures.map((f) => (
        <li key={f.label}>
          <b>{f.value}</b> {f.label}
        </li>
      ))}
      <li className={w.asOf}>{view.asOf}</li>
    </ul>
  );
  return (
    <>
      <header className={s.head}>
        <div className={s.intro}>
          <a className={s.back} href={`/${lang}#work-${group.id}`} data-cursor="back">
            ← {t.back}
          </a>
          <p className={s.kind}>{work.company}</p>
          <h1 className={s.title}>{group.name}</h1>
          <p className={s.summary}>{group.description}</p>
        </div>
        <aside className={s.card} aria-label={t.details}>
          <p className={s.cardHead}>
            <span>{`${t.card} ${String(number).padStart(2, "0")}`}</span>
            <i aria-hidden="true">●</i>
          </p>
          <dl className={s.rows}>
            {rows.map((r) => (
              <div key={r.key} className={s.row}>
                <dt>{r.key}</dt>
                <dd>{r.value}</dd>
              </div>
            ))}
          </dl>
        </aside>
      </header>
      <div className={s.layout}>
        {children && <Toc items={[...toc, ...sections]} label={dict.caseStudy.toc} />}
        <div className={children ? s.body : `${s.body} ${w.alone}`}>
          {children}
          {flows && (
            <>
              <h2 id={howId}>{t.how}</h2>
              <WorkFlows flows={flows} t={t} />
            </>
          )}
          {screens && (
            <>
              <h2 id={looksId}>{t.looks}</h2>
              <WorkScreens screens={screens} t={t} />
            </>
          )}
          {figures}
        </div>
      </div>
    </>
  );
}

type Props = SiteFrameProps & {
  work: WorkView;
  group: WorkView["groups"][number];
  number: number;
  toc?: TocItem[];
  children?: ReactNode;
  flows?: WorkFlow[] | null;
  screens?: WorkScreen[] | null;
};

export function WorkPage({ work, group, number, toc, children, flows, screens, ...frame }: Props) {
  return (
    <SiteFrame {...frame}>
      {/* The whole page reads; its links and tabs say their own action (the closest data-cursor wins). */}
      <main id="main" className={s.main} data-cursor="read">
        <WorkCase work={work} group={group} number={number} dict={frame.dict} lang={frame.lang} toc={toc} flows={flows} screens={screens}>
          {children}
        </WorkCase>
      </main>
    </SiteFrame>
  );
}
