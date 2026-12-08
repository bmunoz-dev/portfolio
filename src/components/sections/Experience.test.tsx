import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { WorkView } from "@/content/work";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";
import { Experience } from "./Experience";

const group = (id: string, name: string, repos: number, over: Partial<WorkView["groups"][number]["stats"]> = {}) => ({
  id,
  name,
  description: `What ${name} does.`,
  stats: {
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
  },
});

const view = ({ end = null, emptyErp = false }: { end?: string | null; emptyErp?: boolean } = {}): WorkView => ({
  company: "Home Power Colombia",
  start: "2026-07",
  end,
  summary: "Backends and Odoo modules.",
  generatedAt: "2026-12-08T15:00:00.000Z",
  groups: [
    group("identity", "Identidad y accesos", 3),
    group(
      "erp",
      "ERP sobre Odoo",
      1,
      emptyErp
        ? { commits: 0, prs: 0, additions: 0, deletions: 0, days: [], areas: { code: 0, tests: 0, docs: 0, styles: 0, config: 0 }, languages: [] }
        : {},
    ),
  ],
});

const rows = () => [...document.querySelectorAll<HTMLElement>("[data-group]")];

describe("Experience", () => {
  it("titles the block with the company and the open period", () => {
    render(<Experience work={view()} dict={es} lang="es" />);
    expect(screen.getByRole("heading", { level: 3, name: /home power colombia · jul 2026–hoy/i })).toBeInTheDocument();
  });

  it("closes the period when end is set", () => {
    render(<Experience work={view({ end: "2028-03" })} dict={en} lang="en" />);
    expect(screen.getByRole("heading", { level: 3, name: /JUL 2026–MAR 2028/ })).toBeInTheDocument();
    expect(screen.queryByText(/PRESENT/)).toBeNull();
  });

  it("shows one row per area, in content order, never a link nor ACTIVO", () => {
    render(<Experience work={view()} dict={es} lang="es" />);
    expect(rows().map((r) => r.getAttribute("data-group"))).toEqual(["identity", "erp"]);
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.queryByText(/activo/i)).toBeNull();
    expect(screen.getByText("Privado · 3 repos")).toBeInTheDocument();
    expect(screen.getByText("Privado · 1 repo")).toBeInTheDocument();
    expect(screen.getAllByText("commits · 19 PRs")).toHaveLength(2);
    expect(screen.getAllByText("Datos al 8 dic 2026")).toHaveLength(2);
    expect(screen.getByText("What Identidad y accesos does.")).toBeInTheDocument();
  });

  it("opens the first area on load and keeps the rest closed", () => {
    render(<Experience work={view()} dict={es} lang="es" />);
    expect(screen.getAllByRole("button").map((b) => b.getAttribute("aria-expanded"))).toEqual(["true", "false"]);
    expect(rows().map((r) => r.hasAttribute("data-open"))).toEqual([true, false]);
    // The closed row says what it is: its number, name, line, weeks and count.
    const head = rows()[1].firstElementChild!;
    expect(head.textContent).toMatch(/^02ERP sobre OdooWhat ERP sobre Odoo does\.53/);
    expect(head.querySelectorAll("i")).toHaveLength(24);
  });

  it("tells screen readers the numbers of each card", () => {
    render(<Experience work={view()} dict={es} lang="es" />);
    expect(
      screen.getAllByText("53 commits en 19 pull requests, en 3 repositorios privados. Datos al 8 dic 2026.")[0],
    ).toBeInTheDocument();
  });

  it("draws the calendar of the whole period", () => {
    render(<Experience work={view()} dict={es} lang="es" />);
    const heat = rows()[0].querySelector("[data-mode]");
    expect(heat?.getAttribute("data-mode")).toBe("day");
    // Jul 1 to Dec 8, 2026, from Monday Jun 29: two blanks and 161 days.
    expect(heat?.querySelectorAll("[data-cell]")).toHaveLength(163);
  });

  it("shows dashes, not NaN, for an area with no detail", () => {
    render(<Experience work={view({ emptyErp: true })} dict={es} lang="es" />);
    const erp = rows()[1];
    expect(erp.textContent).not.toContain("NaN");
    expect(erp.textContent).toContain("—");
  });

  it("keeps the cells as small as the personal cards' when the calendar goes by week", () => {
    // Jul 2026 to Dec 2026 closed: 27 Monday columns, so one column per month.
    render(<Experience work={view({ end: "2026-12" })} dict={es} lang="es" />);
    const heat = rows()[0].querySelector<HTMLElement>("[data-mode]");
    expect(heat?.getAttribute("data-mode")).toBe("week");
    // 6 months would stretch into 6 huge squares; the grid keeps room for 16 columns, like the personal cards.
    expect(heat?.style.getPropertyValue("--cols")).toBe("16");
  });

  it("sizes a long calendar by its own columns", () => {
    render(<Experience work={view({ end: "2028-12" })} dict={es} lang="es" />);
    const heat = rows()[0].querySelector<HTMLElement>("[data-mode]");
    expect(heat?.style.getPropertyValue("--cols")).toBe("30");
  });

  it("speaks of one PR, one commit and one repo in the singular", () => {
    const one = view();
    one.groups[1].stats = { ...one.groups[1].stats, commits: 1, prs: 1, repos: 1 };
    render(<Experience work={one} dict={es} lang="es" />);
    expect(screen.getByText("commit · 1 PR")).toBeInTheDocument();
    expect(screen.getByText("1 commit en 1 pull request, en un repositorio privado. Datos al 8 dic 2026.")).toBeInTheDocument();
  });

  it("speaks English plurals too", () => {
    render(<Experience work={view()} dict={en} lang="en" />);
    expect(screen.getAllByText("commits · 19 PRs")).toHaveLength(2);
    expect(screen.getByText("Private · 3 repos")).toBeInTheDocument();
    expect(screen.getByText("53 commits in 19 pull requests, across 3 private repositories. Data as of Dec 8, 2026.")).toBeInTheDocument();
    expect(screen.getByText("53 commits in 19 pull requests, in one private repository. Data as of Dec 8, 2026.")).toBeInTheDocument();
  });

  it("names each row by its area, as a heading under the block's", () => {
    render(<Experience work={view()} dict={es} lang="es" />);
    expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual(["Identidad y accesos", "ERP sobre Odoo"]);
    // Each heading holds the button that opens its row, named by the area alone.
    const button = screen.getByRole("button", { name: "ERP sobre Odoo" });
    expect(button.closest("h4")).toBe(screen.getByRole("heading", { level: 4, name: "ERP sobre Odoo" }));
    expect(button.closest("[data-group]")).toHaveAttribute("data-group", "erp");
  });
});
