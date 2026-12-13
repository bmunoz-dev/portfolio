import { StatsBody } from "@/components/live/StatsBody";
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
 * of the last snapshot. The first area opens on load. Nothing links out: there is no public case to open.
 */
export function Experience({ work, dict, lang }: { work: WorkView; dict: Dictionary; lang: Locale }) {
  const e = dict.experience;
  const period = periodLabel(work.start, work.end, lang, e.present);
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
              defaultOpen={i === 0}
              name={name}
              description={description}
              count={String(stats.commits)}
              weeks={view.weeks}
              spoken={view.spoken}
              where={view.repos}
            >
              <StatsBody {...view.stats} />
            </ProjectRow>
          );
        })}
      </div>
    </div>
  );
}
