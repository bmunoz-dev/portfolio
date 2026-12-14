import type { WorkView } from "@/content/work";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { asOfLabel, periodRange, weekTotals, workCalendar } from "@/lib/work-period";

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? `{${k}}`));

type Forms = { one: string; other: string };

/** The singular or plural form for `n` in the page's language. */
const form = (forms: Forms, n: number, lang: Locale) => (new Intl.PluralRules(lang).select(n) === "one" ? forms.one : forms.other);

/** The singular or plural form for `n` in the page's language, with `{n}` filled in. */
export const count = (forms: Forms, n: number, lang: Locale) => fill(form(forms, n, lang), { n });

/** One figure of an area's page: the number, then what it counts ("53", "commits"). */
export type WorkFigure = { value: string; label: string };

export type WorkGroupView = {
  /** Activity per week, oldest first: the bars of the About row. */
  weeks: number[];
  /** What a screen reader hears in place of the row's count and bars. */
  spoken: string;
  /** "Private · 3 repos". */
  repos: string;
  /** The line of figures under the area's page: commits, pull requests, repositories and the tests ratio. */
  figures: WorkFigure[];
  /** "Data as of Dec 8, 2026". */
  asOf: string;
};

/** One work area's numbers in the page's language: the About row and the area's own page read them from here. */
export function workGroupView(work: WorkView, group: WorkView["groups"][number], dict: Dictionary, lang: Locale): WorkGroupView {
  const e = dict.experience;
  const f = dict.work.figures;
  const { stats } = group;
  const range = periodRange(work.start, work.end, work.generatedAt);
  const asOf = asOfLabel(work.generatedAt, lang);
  const calendar = workCalendar(stats.days, range.from, range.to);
  // Test lines per line of code, with the page's decimal separator ("1.24", "1,24").
  const ratio =
    stats.areas.code > 0
      ? new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(stats.areas.tests / stats.areas.code)
      : null;
  return {
    weeks: weekTotals(calendar),
    spoken: fill(e.summary, {
      commits: count(e.summaryCommits, stats.commits, lang),
      prs: count(e.summaryPrs, stats.prs, lang),
      repos: count(e.summaryRepos, stats.repos, lang),
      date: asOf,
    }),
    repos: count(e.private, stats.repos, lang),
    figures: [
      { value: String(stats.commits), label: form(f.commits, stats.commits, lang) },
      { value: String(stats.prs), label: form(f.prs, stats.prs, lang) },
      { value: String(stats.repos), label: form(f.repos, stats.repos, lang) },
      ...(ratio === null ? [] : [{ value: ratio, label: f.ratio }]),
    ],
    asOf: fill(e.asOf, { date: asOf }),
  };
}
