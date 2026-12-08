import type { Locale } from "@/i18n/config";

export type Level = 0 | 1 | 2 | 3 | 4;
/** Cells in column order; `null` is an empty cell outside the period. */
export type Calendar = { mode: "day" | "week"; rows: number; cells: (Level | null)[] };

const DAY_MS = 86_400_000;
/** Past this many columns of days, the calendar goes by week. */
const MAX_DAY_COLUMNS = 26;

const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`);
const toDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The Monday on or before a day (as ms at UTC midnight). */
const mondayOf = (ms: number) => ms - ((new Date(ms).getUTCDay() + 6) % 7) * DAY_MS;

const bogotaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" });

/** The days the period covers: from its first month's first day to the end month's last day, or to the snapshot. */
export function periodRange(start: string, end: string | null, generatedAt: string): { from: string; to: string } {
  const from = `${start}-01`;
  if (end === null) return { from, to: bogotaDay.format(new Date(generatedAt)) };
  const [y, m] = end.split("-").map(Number);
  return { from, to: toDate(Date.UTC(y, m, 0)) };
}

const monthLabel = (ym: string, lang: Locale) => {
  const [y, m] = ym.split("-").map(Number);
  const name = new Intl.DateTimeFormat(lang, { month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
  return `${name.replace(/\./g, "").toUpperCase()} ${y}`;
};

/** "JUL 2026–HOY" while open, "JUL 2026–MAR 2028" once closed. */
export function periodLabel(start: string, end: string | null, lang: Locale, present: string): string {
  return `${monthLabel(start, lang)}–${end === null ? present : monthLabel(end, lang)}`;
}

/** The snapshot's day in Bogota: "8 dic 2026", "Dec 8, 2026". */
export function asOfLabel(generatedAt: string, lang: Locale): string {
  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "America/Bogota" })
    .format(new Date(generatedAt))
    .replace(/\./g, "");
}

/** A count on the site's 0-4 scale, against the busiest cell. */
export function level(count: number, max: number): Level {
  if (count <= 0 || max <= 0) return 0;
  return Math.min(4, Math.ceil((4 * count) / max)) as Level;
}

/**
 * The commits of a period as a calendar: by day (7 rows, one column per week from Monday) while it fits
 * 26 columns, then by week (one column per month, one row per week). A week runs Monday to Sunday and belongs to the
 * month of its Monday, or of the period's first day when its Monday falls before it.
 */
export function workCalendar(days: { date: string; count: number }[], from: string, to: string): Calendar {
  const fromMs = toMs(from);
  const toMsV = toMs(to);
  const counts = new Map<number, number>();
  for (const d of days) {
    const ms = toMs(d.date);
    if (ms >= fromMs && ms <= toMsV) counts.set(ms, (counts.get(ms) ?? 0) + d.count);
  }
  const firstMonday = mondayOf(fromMs);
  const dayCells = Math.round((toMsV - firstMonday) / DAY_MS) + 1;

  if (Math.ceil(dayCells / 7) <= MAX_DAY_COLUMNS) {
    const raw: (number | null)[] = Array.from({ length: dayCells }, (_, i) => {
      const ms = firstMonday + i * DAY_MS;
      return ms < fromMs ? null : (counts.get(ms) ?? 0);
    });
    return { mode: "day", rows: 7, cells: scale(raw) };
  }

  const months = new Map<string, number[]>();
  for (let monday = firstMonday; monday <= toMsV; monday += 7 * DAY_MS) {
    let sum = 0;
    for (let i = 0; i < 7; i++) sum += counts.get(monday + i * DAY_MS) ?? 0;
    const key = toDate(Math.max(monday, fromMs)).slice(0, 7);
    months.set(key, [...(months.get(key) ?? []), sum]);
  }
  const rows = Math.max(...[...months.values()].map((w) => w.length));
  const raw = [...months.values()].flatMap((weeks) => [...weeks, ...Array<null>(rows - weeks.length).fill(null)]);
  return { mode: "week", rows, cells: scale(raw) };
}

function scale(raw: (number | null)[]): (Level | null)[] {
  const max = Math.max(0, ...raw.map((c) => c ?? 0));
  return raw.map((c) => (c === null ? null : level(c, max)));
}

/**
 * One activity total per week of a calendar, oldest first: the levels of a week's seven days added up, or the week's
 * own level when the calendar goes by week. Cells outside the period count as nothing.
 */
export function weekTotals(calendar: Calendar): number[] {
  if (calendar.mode === "week") return calendar.cells.filter((c) => c !== null);
  const weeks: number[] = [];
  for (let i = 0; i < calendar.cells.length; i += 7) {
    weeks.push(calendar.cells.slice(i, i + 7).reduce<number>((sum, c) => sum + (c ?? 0), 0));
  }
  return weeks;
}
