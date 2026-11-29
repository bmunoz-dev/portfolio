export type ActivityStats = { total: number; maxDay: number; streak: number };

/**
 * Figures shown above the heatmap, computed from the same days (oldest first).
 * The current streak counts consecutive active days back from the last one; an empty last day (today,
 * not over yet) doesn't break it.
 */
export function activityStats(days: { count: number }[]): ActivityStats {
  let total = 0;
  let maxDay = 0;
  for (const d of days) {
    total += d.count;
    if (d.count > maxDay) maxDay = d.count;
  }
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i--;
  let streak = 0;
  while (i >= 0 && days[i].count > 0) {
    streak++;
    i--;
  }
  return { total, maxDay, streak };
}
