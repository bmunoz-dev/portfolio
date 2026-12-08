import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { ApiError, type ProjectActivity, type ProjectStats } from "@/lib/api";

const getProjectActivity = vi.fn();
let status = "checking";
vi.mock("@/lib/api", async (orig) => ({
  ...(await orig<typeof import("@/lib/api")>()),
  getProjectActivity: () => getProjectActivity(),
}));
vi.mock("./StatusProvider", () => ({ useSystemStatus: () => status }));
import { ProjectsPanel } from "./ProjectsPanel";

const stats = (id: string, over: Partial<ProjectStats> = {}): ProjectStats => ({
  id,
  repo: `me/${id}`,
  commits: 42,
  lastCommitAt: new Date(Date.now() - 3_600_000).toISOString(),
  additions: 106_900,
  deletions: 44_300,
  days: Array.from({ length: 112 }, (_, i) => ({ date: `d${i}`, count: i === 0 ? 7 : 0, level: i === 0 ? 3 : 0 })),
  types: { feat: 20, fix: 10, docs: 8, test: 2, other: 2 },
  areas: { code: 690, tests: 90, docs: 210, styles: 0, config: 10 },
  languages: [
    { ext: "tsx", lines: 35 },
    { ext: "js", lines: 29 },
    { ext: "md", lines: 18 },
    { ext: "ts", lines: 6 },
    { ext: "sql", lines: 4 },
  ],
  detailedCommits: 42,
  ...over,
});

const data = (stale = false, projects = [stats("nexus-soft"), stats("anderp", { lastCommitAt: "2026-01-01T00:00:00Z" }), stats("portfolio"), stats("portfolio-api")]): ProjectActivity => ({
  windowDays: 112,
  projects,
  fetchedAt: "t",
  stale,
});

let observe: ((e: Partial<IntersectionObserverEntry>[]) => void) | undefined;
beforeEach(() => {
  getProjectActivity.mockReset();
  status = "checking";
  observe = undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (e: Partial<IntersectionObserverEntry>[]) => void) {
        observe = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

const IDS = ["nexus-soft", "anderp", "portfolio", "portfolio-api"];
const card = (id: string) => document.querySelector(`[data-project="${id}"]`)!;
/** The state line of a project's closed row. */
const rowState = (id: string) => card(id).querySelector("[data-row-status]")!.textContent!.trim();

describe("ProjectsPanel", () => {
  it("renders the four rows with names, lines and links before any data, all closed", () => {
    render(<ProjectsPanel dict={en} lang="en" />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/en/drops/nexus-soft",
      "/en/drops/anderp",
      "/en/drops/portfolio",
      "/en/drops/portfolio",
    ]);
    expect(card("portfolio").textContent).toContain("Portfolio");
    expect(card("nexus-soft").textContent).toContain("—");
    expect(card("anderp").textContent).toContain("A system to manage expenses, fees, service providers and credentials.");
    expect(document.querySelectorAll("[data-cell]")).toHaveLength(4 * 112);
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-expanded"))).toEqual(["false", "false", "false", "false"]);
  });

  it("numbers the rows after the ones above them and draws one bar per week", async () => {
    getProjectActivity.mockResolvedValue(data());
    render(<ProjectsPanel dict={en} lang="en" offset={2} />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect([...document.querySelectorAll("[data-project]")].map((x) => x.textContent!.slice(0, 2))).toEqual(["03", "04", "05", "06"]);
    const bars = card("nexus-soft").firstElementChild!.querySelectorAll("i");
    expect(bars).toHaveLength(16);
    // Only the first day has commits: the first week has a bar, the others sit flat.
    expect(bars[0].hasAttribute("data-zero")).toBe(false);
    expect([...bars].slice(1).every((b) => b.hasAttribute("data-zero"))).toBe(true);
  });

  it("does not fetch until scrolled into view, then fetches once and fills the cards", async () => {
    getProjectActivity.mockResolvedValue(data());
    render(<ProjectsPanel dict={en} lang="en" />);
    expect(getProjectActivity).not.toHaveBeenCalled();
    await act(async () => observe!([{ isIntersecting: true }]));
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(getProjectActivity).toHaveBeenCalledTimes(1);
    const nexus = card("nexus-soft");
    expect(nexus.textContent).toContain("42");
    expect(nexus.textContent).toContain("+106.9k");
    expect(nexus.textContent).toContain("−44.3k");
    expect(nexus.textContent).toContain("69%");
    expect(nexus.textContent).toContain(".tsx38%");
    expect(nexus.textContent).not.toContain(".sql");
    expect(nexus.textContent).toContain("0.13");
    // The state shows on the closed row, without opening it.
    expect(rowState("nexus-soft")).toBe("active");
    expect(rowState("anderp")).toMatch(/^last commit \d+ days ago$/);
    expect(nexus.firstElementChild!.textContent).toContain("42 commits in the last 16 weeks.");
    expect(screen.getByRole("link", { name: "View the case: Nexus Soft" })).toHaveAttribute("href", "/en/drops/nexus-soft");
    expect(screen.queryByText("CACHED")).toBeNull();
  });

  it("keeps a card with dashes when the API has no data for its project", async () => {
    getProjectActivity.mockResolvedValue(data(false, [stats("nexus-soft")]));
    render(<ProjectsPanel dict={en} lang="en" />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(card("anderp").textContent).toContain("—");
    expect(screen.getByRole("link", { name: "View the case: andERP" })).toHaveAttribute("href", "/en/drops/anderp");
    expect(card("anderp").firstElementChild!.textContent).not.toContain("commits in the last");
  });

  it("shows CACHED when stale", async () => {
    getProjectActivity.mockResolvedValue(data(true));
    render(<ProjectsPanel dict={en} lang="en" />);
    await act(async () => observe!([{ isIntersecting: true }]));
    // On the closed row, beside the commit's age: stale numbers never pass for live ones.
    expect(screen.getAllByText(en.projects.cached)).toHaveLength(4);
    for (const id of IDS) expect(rowState(id)).toContain(en.projects.cached);
  });

  it("shows the offline note on error", async () => {
    getProjectActivity.mockRejectedValue(new ApiError(503));
    render(<ProjectsPanel dict={en} lang="en" />);
    await act(async () => observe!([{ isIntersecting: true }]));
    // Said on every closed row, not only over the calendar inside it.
    for (const id of IDS) expect(rowState(id)).toBe("API OFFLINE");
  });

  it("re-fetches once when the backend recovers after a failed fetch", async () => {
    getProjectActivity
      .mockRejectedValueOnce(new ApiError("network"))
      .mockRejectedValueOnce(new ApiError("network"))
      .mockResolvedValue(data());
    status = "offline";
    const { rerender } = render(<ProjectsPanel dict={en} lang="en" />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(getProjectActivity).toHaveBeenCalledTimes(1);
    status = "online";
    await act(async () => void rerender(<ProjectsPanel dict={en} lang="en" />));
    expect(getProjectActivity).toHaveBeenCalledTimes(2);
    await act(async () => void rerender(<ProjectsPanel dict={en} lang="en" />));
    expect(getProjectActivity).toHaveBeenCalledTimes(2);
    status = "offline";
    await act(async () => void rerender(<ProjectsPanel dict={en} lang="en" />));
    status = "degraded";
    await act(async () => void rerender(<ProjectsPanel dict={en} lang="en" />));
    expect(getProjectActivity).toHaveBeenCalledTimes(3);
    expect(card("nexus-soft").textContent).toContain("+106.9k");
    status = "offline";
    await act(async () => void rerender(<ProjectsPanel dict={en} lang="en" />));
    status = "online";
    await act(async () => void rerender(<ProjectsPanel dict={en} lang="en" />));
    expect(getProjectActivity).toHaveBeenCalledTimes(3);
  });

  it("fetches on mount when IntersectionObserver is unavailable", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    getProjectActivity.mockResolvedValue(data());
    await act(async () => void render(<ProjectsPanel dict={en} lang="en" />));
    expect(getProjectActivity).toHaveBeenCalledTimes(1);
  });
});

describe("ProjectsPanel i18n", () => {
  it("renders Spanish names, links and copy", async () => {
    const es = (await import("@/i18n/dictionaries/es.json")).default;
    getProjectActivity.mockResolvedValue(data(true));
    render(<ProjectsPanel dict={es} lang="es" />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(card("portfolio").textContent).toContain("Portafolio");
    expect(card("portfolio").querySelector("a")!.getAttribute("href")).toBe("/es/drops/portfolio");
    expect(screen.getByRole("link", { name: "Ver el caso: Portafolio" })).toBeInTheDocument();
    expect(screen.getAllByText("EN CACHÉ")).toHaveLength(4);
    expect(card("anderp").textContent).toMatch(/último commit hace \d+ días/);
  });
});
