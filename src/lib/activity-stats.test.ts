import { describe, expect, it } from "vitest";
import { activityStats } from "./activity-stats";

const days = (counts: number[]) => counts.map((count, i) => ({ date: `2026-01-${String(i + 1).padStart(2, "0")}`, count }));

describe("activityStats", () => {
  it("sums the total and finds the busiest day", () => {
    expect(activityStats(days([0, 3, 10, 1]))).toMatchObject({ total: 14, maxDay: 10 });
  });

  it("counts the current streak back from the last day", () => {
    expect(activityStats(days([1, 0, 2, 4, 1])).streak).toBe(3);
  });

  it("keeps a streak alive when only today is still empty", () => {
    expect(activityStats(days([0, 2, 5, 0])).streak).toBe(2);
  });

  it("is zero for an empty or all-quiet window", () => {
    expect(activityStats([])).toEqual({ total: 0, maxDay: 0, streak: 0 });
    expect(activityStats(days([0, 0, 0]))).toEqual({ total: 0, maxDay: 0, streak: 0 });
  });
});
