import { describe, expect, it } from "vitest";
import { asOfLabel, level, periodLabel, periodRange, weekTotals, workCalendar } from "./work-period";

describe("periodLabel", () => {
  it("says the open period up to today", () => {
    expect(periodLabel("2026-07", null, "es", "HOY")).toBe("JUL 2026–HOY");
    expect(periodLabel("2026-07", null, "en", "PRESENT")).toBe("JUL 2026–PRESENT");
  });
  it("closes the period on its end month", () => {
    expect(periodLabel("2026-07", "2028-03", "en", "PRESENT")).toBe("JUL 2026–MAR 2028");
    expect(periodLabel("2026-09", "2027-12", "es", "HOY")).toBe("SEPT 2026–DIC 2027");
  });
});

describe("asOfLabel", () => {
  it("dates the snapshot in Bogota", () => {
    expect(asOfLabel("2026-12-08T15:00:00.000Z", "es")).toBe("8 dic 2026");
    expect(asOfLabel("2026-12-08T15:00:00.000Z", "en")).toBe("Dec 8, 2026");
    expect(asOfLabel("2026-12-09T03:00:00.000Z", "es")).toBe("8 dic 2026");
  });
});

describe("periodRange", () => {
  it("runs to the snapshot's day while the period is open", () => {
    expect(periodRange("2026-07", null, "2026-12-08T03:00:00Z")).toEqual({ from: "2026-07-01", to: "2026-12-07" });
  });
  it("runs to the end month's last day once closed", () => {
    expect(periodRange("2026-07", "2028-03", "2026-12-08T15:00:00Z")).toEqual({ from: "2026-07-01", to: "2028-03-31" });
    expect(periodRange("2026-07", "2028-02", "2026-12-08T15:00:00Z").to).toBe("2028-02-29");
  });
});

describe("level", () => {
  it("scales a count to 0-4 against the busiest cell", () => {
    expect(level(0, 10)).toBe(0);
    expect(level(1, 10)).toBe(1);
    expect(level(5, 10)).toBe(2);
    expect(level(10, 10)).toBe(4);
    expect(level(0, 0)).toBe(0);
  });
});

describe("workCalendar", () => {
  it("goes by day while the period fits 26 weeks", () => {
    // 2026-07-01 is a Wednesday; to 2026-12-07 → 24 columns starting on Monday 2026-06-29
    const d = workCalendar(
      [
        { date: "2026-07-01", count: 4 },
        { date: "2026-07-02", count: 1 },
      ],
      "2026-07-01",
      "2026-12-07",
    );
    expect(d.mode).toBe("day");
    expect(d.rows).toBe(7);
    expect(d.cells.slice(0, 2)).toEqual([null, null]);
    expect(d.cells[2]).toBe(4);
    expect(d.cells[3]).toBe(1);
    expect(d.cells[4]).toBe(0);
    expect(Math.ceil(d.cells.length / 7)).toBe(24);
    expect(d.cells.length).toBe(2 + 160); // two blanks, then every day from Jul 1 to Dec 7
  });

  it("goes by week, one column per month, past 26 weeks", () => {
    const w = workCalendar(
      [
        { date: "2026-07-01", count: 2 },
        { date: "2027-08-20", count: 2 },
      ],
      "2026-07-01",
      "2027-08-25",
    );
    expect(w.mode).toBe("week");
    expect(w.rows).toBe(5);
    expect(w.cells.length / w.rows).toBe(14); // Jul 2026 … Aug 2027
    expect(w.cells[0]).toBe(4); // the week of Mon Jun 29 counts in July, where the period starts
    const aug2027 = w.cells.slice(13 * 5);
    expect(aug2027).toEqual([0, 0, 4, 0, null]); // Mondays 2, 9, 16, 23; Aug 30 is past the end
  });

  it("sums a week's days in its cell", () => {
    const w = workCalendar(
      [
        { date: "2026-07-06", count: 1 },
        { date: "2026-07-12", count: 1 },
        { date: "2026-07-13", count: 1 },
      ],
      "2026-07-01",
      "2027-08-25",
    );
    // Week of Jul 6 holds 2 commits (the busiest), the week of Jul 13 holds 1.
    expect(w.cells.slice(0, 3)).toEqual([0, 4, 2]);
  });

  it("leaves out days outside the period", () => {
    const c = workCalendar([{ date: "2028-04-02", count: 9 }, { date: "2026-06-30", count: 9 }], "2026-07-01", "2028-03-31");
    expect(c.cells.every((x) => x === null || x === 0)).toBe(true);
  });
});

describe("weekTotals", () => {
  it("adds up the days of each week, blanks as nothing", () => {
    const cells = [null, null, 1, 0, 2, 0, 0, 4, 4, 0, 0, 0, 0, 1] as const;
    expect(weekTotals({ mode: "day", rows: 7, cells: [...cells] })).toEqual([3, 9]);
  });

  it("keeps a short last week", () => {
    expect(weekTotals({ mode: "day", rows: 7, cells: [1, 1, 1, 1, 1, 1, 1, 2, 2] })).toEqual([7, 4]);
  });

  it("takes each week's own level when the calendar goes by week", () => {
    expect(weekTotals({ mode: "week", rows: 5, cells: [1, 0, 4, 2, null, 3, 3, 0, 1, 1] })).toEqual([1, 0, 4, 2, 3, 3, 0, 1, 1]);
  });
});
