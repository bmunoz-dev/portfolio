import { AreaSplit } from "@/components/live/AreaSplit";
import { type WorkHistory, type WorkView, workAreas } from "@/content/work";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { periodLabel } from "@/lib/work-period";
import s from "./Experience.module.css";
import { ProjectRow } from "./ProjectRow";
import { fill, workGroupView } from "./workGroup";

/** The heading row of an About block: its name, and its period or scope on the right. */
function BlockHead({ title, meta }: { title: string; meta: string }) {
  return (
    <h3 className={s.head} aria-label={`${title} · ${meta}`}>
      <span className={s.title}>{title}</span>
      <span className={s.meta}>{meta}</span>
    </h3>
  );
}

/**
 * The work of About: one block per job with numbers, then the jobs before them as an index. The first block is the
 * #experience anchor; the rows are numbered across all blocks.
 */
export function Experience({ work, dict, lang }: { work: WorkHistory; dict: Dictionary; lang: Locale }) {
  const e = dict.experience;
  const numbers = new Map(workAreas(work).map((a) => [a.group.id, a.number]));
  return (
    <>
      {work.jobs.map((job, i) => (
        <Job key={`${job.company}-${job.start}`} job={job} anchor={i === 0 ? "experience" : undefined} numbers={numbers} dict={dict} lang={lang} />
      ))}
      {work.previous.length > 0 && <Earlier jobs={work.previous} title={e.earlier} lang={lang} present={e.present} />}
    </>
  );
}

/**
 * One job block: the company and its period, how it was held when that is said, one line on the work, and one row
 * per area with the numbers of the last snapshot and where its lines went. Each row links to the area's own page.
 */
function Job({ job, anchor, numbers, dict, lang }: { job: WorkView; anchor?: string; numbers: Map<string, number>; dict: Dictionary; lang: Locale }) {
  const e = dict.experience;
  const period = job.end === null && job.until ? `${job.start.slice(0, 4)}-${job.until}` : periodLabel(job.start, job.end, lang, e.present);
  const byline = [job.role, job.kind].filter(Boolean).join(" · ");
  return (
    <div id={anchor} className={s.block} role="group" aria-label={fill(e.label, { company: job.company })}>
      <BlockHead title={job.company} meta={period} />
      {byline && <p className={s.byline}>{byline}</p>}
      <p className={s.summary}>{job.summary}</p>
      <div>
        {job.groups.map((group) => {
          const { id, name, description, stats } = group;
          const view = workGroupView(job, group, dict, lang);
          return (
            <ProjectRow
              key={id}
              data-group={id}
              index={numbers.get(id)!}
              id={`work-${id}`}
              name={name}
              description={description}
              count={String(stats.commits)}
              weeks={view.weeks}
              spoken={view.spoken}
              href={`/${lang}/work/${id}`}
              split={<AreaSplit areas={stats.areas} p={dict.projects} />}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * The jobs before the ones with numbers, as an index: each a closed disclosure whose summary is the company, the role and the
 * period. Its text stays in the server HTML while closed, and opening it needs no script.
 */
function Earlier({ jobs, title, lang, present }: { jobs: WorkHistory["previous"]; title: string; lang: Locale; present: string }) {
  return (
    <div className={s.earlier} role="group" aria-labelledby="experience-earlier">
      <h3 id="experience-earlier" className={s.earlierTitle}>
        {title}
      </h3>
      {jobs.map((job) => (
        <details key={`${job.company}-${job.start}`} className={s.job}>
          <summary className={s.jobHead}>
            <span className={s.jobName}>
              <span className={s.company}>{job.company}</span>
              <span className={s.role}>{job.role}</span>
            </span>
            <span className={s.meta}>{periodLabel(job.start, job.end, lang, present)}</span>
            <span className={s.toggle} aria-hidden="true" />
          </summary>
          <div className={s.jobBody}>
            <p className={s.jobSummary}>{job.summary}</p>
            {job.highlights && (
              <ul className={s.highlights}>
                {job.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
