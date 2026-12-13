import cards from "@/components/live/ProjectsPanel.module.css";
import type { StatsBodyProps } from "@/components/live/StatsBody";
import type { WorkView } from "@/content/work";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { asOfLabel, periodRange, weekTotals, workCalendar } from "@/lib/work-period";

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

/** The singular or plural form for `n` in the page's language, with `{n}` filled in. */
export const count = (forms: { one: string; other: string }, n: number, lang: Locale) =>
  fill(new Intl.PluralRules(lang).select(n) === "one" ? forms.one : forms.other, { n });

export type WorkGroupView = {
  /** Activity per week, oldest first: the bars of the About row. */
  weeks: number[];
  /** What a screen reader hears in place of the row's count and bars. */
  spoken: string;
  /** "Private · 3 repos". */
  repos: string;
  /** The numbers, as StatsBody draws them. */
  stats: StatsBodyProps;
};

/** One work area's numbers in the page's language: the About row and the area's own page read them from here. */
export function workGroupView(work: WorkView, group: WorkView["groups"][number], dict: Dictionary, lang: Locale): WorkGroupView {
  const e = dict.experience;
  const { stats } = group;
  const range = periodRange(work.start, work.end, work.generatedAt);
  const asOf = asOfLabel(work.generatedAt, lang);
  const calendar = workCalendar(stats.days, range.from, range.to);
  return {
    weeks: weekTotals(calendar),
    spoken: fill(e.summary, {
      commits: count(e.summaryCommits, stats.commits, lang),
      prs: count(e.summaryPrs, stats.prs, lang),
      repos: count(e.summaryRepos, stats.repos, lang),
      date: asOf,
    }),
    repos: count(e.private, stats.repos, lang),
    stats: {
      big: String(stats.commits),
      label: `${count(e.commitWord, stats.commits, lang)} · ${count(e.prs, stats.prs, lang)}`,
      status: <span className={cards.k}>{fill(e.asOf, { date: asOf })}</span>,
      additions: stats.additions,
      deletions: stats.deletions,
      calendar,
      areas: stats.areas,
      languages: stats.languages,
      p: dict.projects,
    },
  };
}
