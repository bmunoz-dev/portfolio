import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { WorkView } from "@/content/work";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";
import { WorkCase } from "./WorkPage";

type Stats = WorkView["groups"][number]["stats"];

const stats = (id: string, repos: number, over: Partial<Stats> = {}): Stats => ({
  id,
  repos,
  prs: 19,
  commits: 53,
  additions: 12_400,
  deletions: 3_100,
  days: [{ date: "2026-10-02", count: 5 }],
  areas: { code: 600, tests: 300, docs: 50, styles: 0, config: 50 },
  languages: [{ ext: "ts", lines: 900 }],
  ...over,
});

const EMPTY: Partial<Stats> = {
  commits: 0, prs: 0, additions: 0, deletions: 0, days: [],
  areas: { code: 0, tests: 0, docs: 0, styles: 0, config: 0 }, languages: [],
};

const view = ({ end = null, emptyErp = false }: { end?: string | null; emptyErp?: boolean } = {}): WorkView => ({
  company: "Home Power Colombia",
  start: "2026-07",
  end,
  summary: "Backends and Odoo modules.",
  generatedAt: "2026-12-08T15:00:00.000Z",
  groups: [
    { id: "identity", name: "Identity and access", description: "What identity does.", stats: stats("identity", 3) },
    { id: "erp", name: "ERP on Odoo", description: "What ERP does.", stats: stats("erp", 1, emptyErp ? EMPTY : {}) },
  ],
});

const page = (work = view(), i = 0, lang: "en" | "es" = "en") =>
  render(<WorkCase work={work} group={work.groups[i]} number={i + 1} dict={lang === "en" ? en : es} lang={lang} />);

describe("WorkCase", () => {
  it("titles the page with the area, under the company, with its line as summary", () => {
    page();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Identity and access");
    expect(screen.getByText("What identity does.")).toBeInTheDocument();
  });

  it("leads back to the job block of About", () => {
    page();
    expect(screen.getByRole("link", { name: /About/ })).toHaveAttribute("href", "/en#experience");
  });

  it("sums the area up in a spec card", () => {
    page();
    const card = screen.getByRole("complementary", { name: "Work details" });
    expect(card).toHaveTextContent("WORK 01");
    expect(card).toHaveTextContent("Home Power Colombia");
    expect(card).toHaveTextContent("JUL 2026–PRESENT");
    expect(card).toHaveTextContent("Private · 3 repos");
    expect(card).toHaveTextContent("19");
  });

  it("speaks of one repo in the singular", () => {
    page(view(), 1);
    expect(screen.getByRole("complementary", { name: "Work details" })).toHaveTextContent("Private · 1 repo");
  });

  it("shows the numbers of the snapshot, with its date", () => {
    page();
    expect(document.querySelector("[data-mode]")).not.toBeNull();
    expect(screen.getByText("commits · 19 PRs")).toBeInTheDocument();
    expect(screen.getByText("Data as of Dec 8, 2026")).toBeInTheDocument();
    expect(screen.getByText("53 commits in 19 pull requests, across 3 private repositories. Data as of Dec 8, 2026.")).toBeInTheDocument();
  });

  it("speaks Spanish on the Spanish page", () => {
    page(view(), 0, "es");
    expect(screen.getByRole("link", { name: /Sobre mí/ })).toHaveAttribute("href", "/es#experience");
    expect(screen.getByRole("complementary", { name: "Detalles del trabajo" })).toHaveTextContent("TRABAJO 01");
  });

  it("draws the calendar of the whole period", () => {
    page();
    const heat = document.querySelector("[data-mode]");
    expect(heat?.getAttribute("data-mode")).toBe("day");
    // Jul 1 to Dec 8, 2026, from Monday Jun 29: two blanks and 161 days.
    expect(heat?.querySelectorAll("[data-cell]")).toHaveLength(163);
  });

  it("shows dashes, not NaN, for an area with no detail", () => {
    const { container } = page(view({ emptyErp: true }), 1);
    expect(container.textContent).not.toContain("NaN");
    expect(container.textContent).toContain("—");
  });

  it("keeps the cells as small as the personal cards' when the calendar goes by week", () => {
    page(view({ end: "2026-12" }));
    const heat = document.querySelector<HTMLElement>("[data-mode]");
    expect(heat?.getAttribute("data-mode")).toBe("week");
    expect(heat?.style.getPropertyValue("--cols")).toBe("16");
  });

  it("sizes a long calendar by its own columns", () => {
    page(view({ end: "2028-12" }));
    expect(document.querySelector<HTMLElement>("[data-mode]")?.style.getPropertyValue("--cols")).toBe("30");
  });
});
