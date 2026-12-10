import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";
import { projectsForDrop } from "@/lib/projects";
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

const panel = (slug = "nexus-soft") => <ProjectsPanel projects={projectsForDrop(slug)} labels={en.projects} lang="en" />;
const card = (id: string) => document.querySelector(`[data-project="${id}"]`)!;
const show = () => act(async () => observe!([{ isIntersecting: true }]));

describe("ProjectsPanel", () => {
  it("keeps both repositories on the portfolio case and excludes unrelated projects", async () => {
    getProjectActivity.mockResolvedValue(data());
    render(panel("portfolio"));
    expect(getProjectActivity).not.toHaveBeenCalled();
    await show();
    await show();
    expect(getProjectActivity).toHaveBeenCalledTimes(1);
    expect([...document.querySelectorAll("[data-project]")].map((el) => el.getAttribute("data-project")))
      .toEqual(["portfolio", "portfolio-api"]);
    expect(card("portfolio")).toHaveTextContent("42 commits in the last 16 weeks");
    expect(card("portfolio-api")).toHaveTextContent("+106.9k");
    expect(document.querySelectorAll("[data-cell]")).toHaveLength(2 * 112);
  });

  it("shows only the matching repository's counts and breakdown on a single-project case", async () => {
    getProjectActivity.mockResolvedValue(data());
    render(panel());
    await show();
    const nexus = card("nexus-soft");
    for (const text of ["42", "+106.9k", "−44.3k", "69%", ".tsx38%", "0.13"]) {
      expect(nexus).toHaveTextContent(text);
    }
    expect(nexus).not.toHaveTextContent(".sql");
    expect(card("anderp")).toBeNull();
  });

  it("does not show another project's counts when this repository is missing", async () => {
    getProjectActivity.mockResolvedValue(data(false, [stats("nexus-soft")]));
    render(panel("anderp"));
    await show();
    expect(card("anderp")).toHaveTextContent(en.projects.missing);
    expect(card("anderp")).not.toHaveTextContent("42 commits");
    expect(card("nexus-soft")).toBeNull();
  });

  it("displays stale data with Spanish labels", async () => {
    getProjectActivity.mockResolvedValue(data(true));
    render(<ProjectsPanel projects={projectsForDrop("portfolio")} labels={es.projects} lang="es" />);
    await show();
    expect(screen.getByRole("heading", { name: es.projects.panelLabel })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Portafolio" })).toBeInTheDocument();
    expect(screen.getAllByText(es.projects.cached)).toHaveLength(2);
    expect(screen.queryByText(es.projects.active)).toBeNull();
  });

  it("reports an outage and retries after the backend recovers", async () => {
    getProjectActivity
      .mockRejectedValueOnce(new ApiError("network"))
      .mockRejectedValueOnce(new ApiError("network"))
      .mockResolvedValue(data());
    status = "offline";
    const { rerender } = render(panel());
    await show();
    expect(screen.getByRole("status")).toHaveTextContent(en.projects.offline);
    expect(getProjectActivity).toHaveBeenCalledTimes(1);
    status = "online";
    await act(async () => void rerender(panel()));
    expect(getProjectActivity).toHaveBeenCalledTimes(2);
    await act(async () => void rerender(panel()));
    expect(getProjectActivity).toHaveBeenCalledTimes(2);
    status = "offline";
    await act(async () => void rerender(panel()));
    status = "degraded";
    await act(async () => void rerender(panel()));
    expect(getProjectActivity).toHaveBeenCalledTimes(3);
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(card("nexus-soft")).toHaveTextContent("+106.9k");
  });

  it("fetches on mount when IntersectionObserver is unavailable", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    getProjectActivity.mockResolvedValue(data());
    await act(async () => void render(panel()));
    expect(getProjectActivity).toHaveBeenCalledTimes(1);
  });
});
