import { AreaSplit } from "@/components/live/AreaSplit";
import type { WorkView } from "@/content/work";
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
 * The job block of About: the company and its period, one line on the work, and one row per area with the numbers
 * of the last snapshot and where its lines went. Each row links to the area's own page, where the full numbers are.
 */
export function Experience({ work, dict, lang }: { work: WorkView; dict: Dictionary; lang: Locale }) {
  const e = dict.experience;
  const period = work.end === null && work.until
    ? `${work.start.slice(0, 4)}-${work.until}`
    : periodLabel(work.start, work.end, lang, e.present);
  return (
    <div id="experience" className={s.block} role="group" aria-label={fill(e.label, { company: work.company })}>
      <BlockHead title={work.company} meta={period} />
      <p className={s.summary}>{work.summary}</p>
      <div>
        {work.groups.map((group, i) => {
          const { id, name, description, stats } = group;
          const view = workGroupView(work, group, dict, lang);
          return (
            <ProjectRow
              key={id}
              data-group={id}
              index={i + 1}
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
