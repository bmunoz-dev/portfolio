import { StatsBody } from "@/components/live/StatsBody";
import { fill, workGroupView } from "@/components/sections/workGroup";
import type { WorkView } from "@/content/work";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { SiteFrame, type SiteFrameProps } from "@/layouts/SiteFrame";
import { periodLabel } from "@/lib/work-period";
import s from "./CaseStudy.module.css";
import w from "./WorkPage.module.css";

type CaseProps = {
  work: WorkView;
  group: WorkView["groups"][number];
  /** The area's 1-based position in About, so the card reads "WORK 01" like its row. */
  number: number;
  dict: Dictionary;
  lang: Locale;
};

/**
 * A work area's own page, without the site frame: the drop page's header (back link, company, name, line, spec card)
 * and the numbers of the last snapshot. Private work: nothing links out.
 */
export function WorkCase({ work, group, number, dict, lang }: CaseProps) {
  const t = dict.work;
  const view = workGroupView(work, group, dict, lang);
  const rows = [
    { key: t.spec.company, value: work.company },
    { key: t.spec.period, value: periodLabel(work.start, work.end, lang, dict.experience.present) },
    { key: t.spec.repos, value: view.repos },
    { key: t.spec.prs, value: String(group.stats.prs) },
  ];
  return (
    <>
      <header className={s.head}>
        <div className={s.intro}>
          <a className={s.back} href={`/${lang}#experience`} data-cursor="open">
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
      <section className={w.stats} aria-label={fill(dict.experience.label, { company: work.company })}>
        <p className="visually-hidden">{view.spoken}</p>
        <StatsBody {...view.stats} />
      </section>
    </>
  );
}

type Props = SiteFrameProps & { work: WorkView; group: WorkView["groups"][number]; number: number };

export function WorkPage({ work, group, number, ...frame }: Props) {
  return (
    <SiteFrame {...frame}>
      <main id="main" className={s.main}>
        <WorkCase work={work} group={group} number={number} dict={frame.dict} lang={frame.lang} />
      </main>
    </SiteFrame>
  );
}
