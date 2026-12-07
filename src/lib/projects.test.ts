import { describe, expect, it } from "vitest";
import { areaShares, compactLines, isActive, projectName, PROJECTS, testsRatio, timeAgo, topLanguages } from "./projects";

const areas = (code: number, tests: number, docs = 0, styles = 0, config = 0) => ({ code, tests, docs, styles, config });
const NOW = new Date("2026-12-08T02:00:00Z");

describe("projects", () => {
  it("lists the four projects with a drop to link to", () => {
    expect(PROJECTS.map((p) => p.id)).toEqual(["nexus-soft", "anderp", "portfolio", "portfolio-api"]);
    expect(projectName(PROJECTS[2], "es")).toBe("Portafolio");
    expect(projectName(PROJECTS[2], "en")).toBe("Portfolio");
    expect(projectName(PROJECTS[0], "en")).toBe("Nexus Soft");
  });

  it("splits added lines by area", () => {
    expect(areaShares(areas(69, 9, 21, 0, 1))).toEqual({ code: 69, tests: 9, docs: 21, styles: 0, config: 1 });
    expect(areaShares(areas(0, 0))).toBeNull();
  });

  it("keeps the first languages with their share", () => {
    const langs = [
      { ext: "ts", lines: 50 },
      { ext: "tsx", lines: 30 },
      { ext: "md", lines: 10 },
      { ext: "sql", lines: 5 },
      { ext: "css", lines: 5 },
    ];
    expect(topLanguages(langs)).toEqual([
      { ext: "ts", pct: 50 },
      { ext: "tsx", pct: 30 },
      { ext: "md", pct: 10 },
      { ext: "sql", pct: 5 },
    ]);
    expect(topLanguages([])).toEqual([]);
  });

  it("computes test lines per line of code", () => {
    expect(testsRatio(areas(100, 49))).toBe("0.49");
    expect(testsRatio(areas(0, 10))).toBeNull();
  });

  it("is active with a commit in the last three days", () => {
    expect(isActive("2026-12-07T16:00:00Z", NOW)).toBe(true);
    expect(isActive("2026-12-01T16:00:00Z", NOW)).toBe(false);
    expect(isActive(null, NOW)).toBe(false);
  });

  it("says how long ago in the page's language", () => {
    expect(timeAgo("2026-12-07T23:00:00Z", NOW, "en")).toBe("3 hours ago");
    expect(timeAgo("2026-12-07T01:00:00Z", NOW, "es")).toBe("ayer");
    expect(timeAgo("2026-12-01T02:00:00Z", NOW, "es")).toBe("hace 7 días");
  });

  it("shortens big line counts", () => {
    expect(compactLines(950)).toBe("950");
    expect(compactLines(1000)).toBe("1k");
    expect(compactLines(106_900)).toBe("106.9k");
  });
});
