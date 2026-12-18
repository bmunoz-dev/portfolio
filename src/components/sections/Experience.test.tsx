import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { WorkHistory, WorkView } from "@/content/work";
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

/** The work of About with these jobs and nothing before them. */
const history = (...jobs: WorkView[]): WorkHistory => ({ jobs, previous: [] });

const rows = () => [...document.querySelectorAll<HTMLElement>("[data-group]")];

describe("Experience", () => {
  it("titles the block with the company and the open period", () => {
    render(<Experience work={history(view())} dict={es} lang="es" />);
    expect(screen.getByRole("heading", { level: 3, name: /home power colombia · jul 2026–hoy/i })).toBeInTheDocument();
  });

  it.each([{ lang: "es", dict: es }, { lang: "en", dict: en }] as const)(
    "shows the planned year range in $lang",
    ({ lang, dict }) => {
      render(<Experience work={history({ ...view(), until: "2027" })} dict={dict} lang={lang} />);
      expect(screen.getByRole("heading", { level: 3, name: "Home Power Colombia · 2026-2027" })).toBeInTheDocument();
    },
  );

  it("closes the period when end is set", () => {
    render(<Experience work={history(view({ end: "2028-03" }))} dict={en} lang="en" />);
    expect(screen.getByRole("heading", { level: 3, name: /JUL 2026–MAR 2028/ })).toBeInTheDocument();
    expect(screen.queryByText(/PRESENT/)).toBeNull();
  });

  it("shows one row per area, in content order, each a link to the area's page", () => {
    render(<Experience work={history(view())} dict={es} lang="es" />);
    expect(rows().map((r) => r.getAttribute("data-group"))).toEqual(["identity", "erp"]);
    expect(screen.getAllByRole("link").map((a) => a.getAttribute("href"))).toEqual(["/es/work/identity", "/es/work/erp"]);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
    expect(screen.queryByText(/activo/i)).toBeNull();
    expect(screen.getByText("What Identidad y accesos does.")).toBeInTheDocument();
  });

  it("sums each area up in its row and leaves the calendar to its page", () => {
    render(<Experience work={history(view())} dict={es} lang="es" />);
    // The row says what it is: its number, name, line, where its lines went, weeks and count; the calendar is not
    // drawn here.
    const head = rows()[1].firstElementChild!;
    expect(head.textContent).toMatch(/^02ERP sobre OdooWhat ERP sobre Odoo does\.Líneas escritas en: Código 60%, Tests 30%, Docs 5%, Config 5%\.Líneas escritas enCódigo60%Tests30%Docs5%Config5%53/);
    expect(head.querySelectorAll("[data-split] i")).toHaveLength(4);
    expect(head.querySelectorAll("i:not([data-split] i)")).toHaveLength(24);
    // Screen readers hear the split as one sentence, not the bar and legend.
    expect(head.querySelector("[data-split]")!.closest("[aria-hidden]")).not.toBeNull();
    expect(within(head as HTMLElement).getByText("Líneas escritas en: Código 60%, Tests 30%, Docs 5%, Config 5%.")).toHaveClass(
      "visually-hidden",
    );
    expect(document.querySelector("[data-mode]")).toBeNull();
  });

  it("tells screen readers the numbers of each card", () => {
    render(<Experience work={history(view())} dict={es} lang="es" />);
    expect(
      screen.getAllByText("53 commits en 19 pull requests, en 3 repositorios privados. Datos al 8 dic 2026.")[0],
    ).toBeInTheDocument();
  });

  it("speaks of one PR, one commit and one repo in the singular", () => {
    const one = view();
    one.groups[1].stats = { ...one.groups[1].stats, commits: 1, prs: 1, repos: 1 };
    render(<Experience work={history(one)} dict={es} lang="es" />);
    expect(screen.getByText("1 commit en 1 pull request, en un repositorio privado. Datos al 8 dic 2026.")).toBeInTheDocument();
  });

  it("speaks English plurals too", () => {
    render(<Experience work={history(view())} dict={en} lang="en" />);
    expect(screen.getByText("53 commits in 19 pull requests, across 3 private repositories. Data as of Dec 8, 2026.")).toBeInTheDocument();
    expect(screen.getByText("53 commits in 19 pull requests, in one private repository. Data as of Dec 8, 2026.")).toBeInTheDocument();
  });

  it("lists nothing earlier while work.json has no previous jobs", () => {
    render(<Experience work={history(view())} dict={es} lang="es" />);
    expect(screen.queryByRole("heading", { level: 3, name: es.experience.earlier })).toBeNull();
    expect(document.querySelector("details")).toBeNull();
  });

  it("lists previous jobs under the ones with numbers, each closed, with its role, period and what was done", () => {
    const work: WorkHistory = {
      jobs: [{ ...view(), until: "2027" }],
      previous: [
        { company: "Acme", role: "Backend developer", start: "2024-02", end: "2026-06", summary: "APIs for billing.", highlights: ["Cut a report from minutes to seconds."] },
        { company: "Globex", role: "Junior developer", start: "2023-01", end: "2024-01", summary: "Internal tools." },
      ],
    };
    render(<Experience work={work} dict={en} lang="en" />);
    // The job with numbers stays as it was: its year range, no "present" mark.
    expect(screen.getByRole("heading", { level: 3, name: "Home Power Colombia · 2026-2027" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 3, name: en.experience.earlier })).toBeInTheDocument();
    const jobs = [...document.querySelectorAll("details")];
    expect(jobs).toHaveLength(2);
    expect(jobs.every((d) => !d.open)).toBe(true);
    expect(jobs[0].querySelector("summary")!.textContent).toBe("AcmeBackend developerFEB 2024–JUN 2026");
    // The text is in the markup even while closed.
    expect(within(jobs[0]).getByText("APIs for billing.")).toBeInTheDocument();
    expect(within(jobs[0]).getByRole("listitem")).toHaveTextContent("Cut a report from minutes to seconds.");
    expect(jobs[1].querySelector("ul")).toBeNull();
    // The rows of the job with numbers are still the only links.
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });

  it("gives each job with numbers its own block, numbering the rows across them", () => {
    const freelance: WorkView = {
      ...view(),
      company: "Samtur Travel Agency",
      role: "Software developer",
      kind: "Freelance",
      start: "2026-05",
      groups: [group("itea", "iTea", 1)],
    };
    render(<Experience work={history({ ...view(), until: "2027" }, freelance)} dict={en} lang="en" />);
    const blocks = screen.getAllByRole("group");
    expect(blocks.map((b) => b.getAttribute("aria-label"))).toEqual(["Work at Home Power Colombia", "Work at Samtur Travel Agency"]);
    // Only the first block is the #experience anchor.
    expect(blocks.map((b) => b.id)).toEqual(["experience", ""]);
    expect(within(blocks[1]).getByRole("heading", { level: 3, name: "Samtur Travel Agency · MAY 2026–PRESENT" })).toBeInTheDocument();
    expect(within(blocks[1]).getByText("Software developer · Freelance")).toBeInTheDocument();
    // A job that says no role has no byline.
    expect(blocks[0].querySelector("p")!.textContent).toBe("Backends and Odoo modules.");
    expect(rows().map((r) => r.getAttribute("data-group"))).toEqual(["identity", "erp", "itea"]);
    expect(rows()[2].textContent).toMatch(/^03iTea/);
    expect(screen.getByRole("link", { name: "iTea" })).toHaveAttribute("href", "/en/work/itea");
  });

  it("names each row by its area, as a heading under the block's", () => {
    render(<Experience work={history(view())} dict={es} lang="es" />);
    expect(screen.getAllByRole("heading", { level: 4 }).map((h) => h.textContent)).toEqual(["Identidad y accesos", "ERP sobre Odoo"]);
    // Each heading holds the link to its area's page, named by the area alone.
    const link = screen.getByRole("link", { name: "ERP sobre Odoo" });
    expect(link.closest("h4")).toBe(screen.getByRole("heading", { level: 4, name: "ERP sobre Odoo" }));
    expect(link.closest("[data-group]")).toHaveAttribute("data-group", "erp");
  });
});
