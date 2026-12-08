import cards from "@/components/live/ProjectsPanel.module.css";
import { StatsBody } from "@/components/live/StatsBody";
import type { WorkView } from "@/content/work";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { asOfLabel, periodLabel, periodRange, workCalendar } from "@/lib/work-period";
import s from "./Experience.module.css";

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

/** The heading row of an About block: its name, and its period or scope on the right. */
export function BlockHead({ title, meta }: { title: string; meta: string }) {
  return (
    <h3 className={s.head} aria-label={`${title} · ${meta}`}>
      <span className={s.title}>{title}</span>
      <span className={s.meta}>{meta}</span>
    </h3>
  );
}

/**
 * The job block of About: the company and its period, one line on the work, and one card per area with the numbers
 * of the last snapshot. The cards are not links: there is no public case to open.
 */
export function Experience({ work, dict, lang }: { work: WorkView; dict: Dictionary; lang: Locale }) {
  const e = dict.experience;
  const period = periodLabel(work.start, work.end, lang, e.present);
  const range = periodRange(work.start, work.end, work.generatedAt);
  const asOf = asOfLabel(work.generatedAt, lang);
  return (
    <div id="experience" className={s.block} role="group" aria-label={fill(e.label, { company: work.company })}>
      <BlockHead title={work.company} meta={period} />
      <p className={s.summary}>{work.summary}</p>
      <div className={cards.cards}>
        {work.groups.map(({ id, name, description, stats }) => (
          <article key={id} className={cards.card} data-group={id}>
            <p className={cards.strip}>
              <span>{name}</span>
              <span className={cards.repo}>{stats.repos === 1 ? e.privateOne : fill(e.private, { n: stats.repos })}</span>
            </p>
            <p className={s.desc}>{description}</p>
            <span className={cards.sr}>
              {fill(stats.repos === 1 ? e.summaryOne : e.summary, {
                commits: stats.commits,
                prs: stats.prs,
                repos: stats.repos,
                date: asOf,
              })}
            </span>
            <StatsBody
              big={String(stats.commits)}
              label={fill(e.commits, { prs: stats.prs })}
              status={<span className={cards.k}>{fill(e.asOf, { date: asOf })}</span>}
              additions={stats.additions}
              deletions={stats.deletions}
              calendar={workCalendar(stats.days, range.from, range.to)}
              areas={stats.areas}
              languages={stats.languages}
              p={dict.projects}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
