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

  it("leads back to its own row in About", () => {
    page();
    expect(screen.getByRole("link", { name: /About/ })).toHaveAttribute("href", "/en#work-identity");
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

  it("ends an open period on its planned year when the work names one", () => {
    page({ ...view(), until: "2027" });
    expect(screen.getByRole("complementary", { name: "Work details" })).toHaveTextContent("JUL 2026–2027");
  });

  it("gives the back link the go-back cursor", () => {
    page();
    expect(screen.getByRole("link", { name: /About/ })).toHaveAttribute("data-cursor", "back");
  });

  it("speaks of one repo in the singular", () => {
    page(view(), 1);
    expect(screen.getByRole("complementary", { name: "Work details" })).toHaveTextContent("Private · 1 repo");
  });

  it("ends with one line of figures from the snapshot, with its date", () => {
    page();
    const figures = screen.getByRole("list", { name: "Numbers" });
    const items = Array.from(figures.querySelectorAll("li")).map((li) => li.textContent);
    expect(items).toEqual(["53 commits", "19 pull requests", "3 repositories", "0.50 test lines per line of code", "Data as of Dec 8, 2026"]);
  });

  it("speaks Spanish on the Spanish page", () => {
    page(view(), 0, "es");
    expect(screen.getByRole("link", { name: /Sobre mí/ })).toHaveAttribute("href", "/es#work-identity");
    expect(screen.getByRole("complementary", { name: "Detalles del trabajo" })).toHaveTextContent("TRABAJO 01");
    expect(screen.getByRole("list", { name: "Números" })).toHaveTextContent("3 repositorios");
  });

  it("shows no NaN for an area with no detail, and no ratio", () => {
    const { container } = page(view({ emptyErp: true }), 1);
    expect(container.textContent).not.toContain("NaN");
    expect(container.textContent).not.toContain("test lines per line of code");
  });

  it("draws no walkthroughs and no table of contents while the area has neither", () => {
    page();
    expect(document.querySelector("[data-flows]")).toBeNull();
    expect(screen.queryByRole("navigation", { name: "On this page" })).toBeNull();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });
});

const flows = [
  { title: "Signing in", steps: [{ title: "Signs in", text: "With a token." }, { title: "Checks documents", text: "Any pending?", new: true }] },
];

describe("WorkCase with written text and walkthroughs", () => {
  const toc = [{ id: "problem", text: "Problem" }];
  const written = (withFlows = true) => {
    const work = view();
    return render(
      <WorkCase work={work} group={work.groups[0]} number={1} dict={en} lang="en" toc={toc} flows={withFlows ? flows : null}>
        <h2 id="problem">Problem</h2>
        <p>The central problem.</p>
      </WorkCase>,
    );
  };

  it("lists the text's sections and how it works now in a table of contents", () => {
    written();
    const nav = screen.getByRole("navigation", { name: "On this page" });
    const links = Array.from(nav.querySelectorAll("a")).map((a) => [a.textContent, a.getAttribute("href")]);
    expect(links).toEqual([["Problem", "#problem"], ["How it works now", "#how-it-works-now"]]);
  });

  it("shows the text, then the walkthroughs under their heading, then the figures", () => {
    written();
    expect(screen.getByText("The central problem.")).toBeInTheDocument();
    const how = screen.getByRole("heading", { level: 2, name: "How it works now" });
    expect(how).toHaveAttribute("id", "how-it-works-now");
    const walk = document.querySelector("[data-flows]")!;
    const figures = screen.getByRole("list", { name: "Numbers" });
    expect(how.compareDocumentPosition(walk)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(walk.compareDocumentPosition(figures)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("adds how it looks now after the walkthroughs, for an area with annotated screens", () => {
    const work = view();
    const screens = [
      {
        title: "The deal",
        heading: "Sample deal",
        sections: [{ label: "Team", fields: [{ label: "Drawn by", value: "Ana R.", kind: "select" as const, pin: 1 }] }],
        notes: [{ title: "Dropdowns", text: "Single match only." }],
      },
    ];
    render(
      <WorkCase work={work} group={work.groups[0]} number={1} dict={en} lang="en" toc={toc} flows={flows} screens={screens}>
        <h2 id="problem">Problem</h2>
      </WorkCase>,
    );
    const nav = screen.getByRole("navigation", { name: "On this page" });
    expect(Array.from(nav.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toEqual([
      "#problem",
      "#how-it-works-now",
      "#how-it-looks-now",
    ]);
    const looks = screen.getByRole("heading", { level: 2, name: "How it looks now" });
    expect(looks.compareDocumentPosition(document.querySelector("[data-screens]")!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("gives its own sections ids the text does not already use", () => {
    const work = view();
    render(
      <WorkCase work={work} group={work.groups[0]} number={1} dict={en} lang="en" toc={[{ id: "how-it-works-now", text: "How it works now" }]} flows={flows}>
        <h2 id="how-it-works-now">How it works now</h2>
      </WorkCase>,
    );
    const ids = Array.from(document.querySelectorAll("h2")).map((h) => h.id);
    expect(ids).toEqual(["how-it-works-now", "how-it-works-now-2"]);
    const nav = screen.getByRole("navigation", { name: "On this page" });
    expect(Array.from(nav.querySelectorAll("a")).map((a) => a.getAttribute("href"))).toEqual(["#how-it-works-now", "#how-it-works-now-2"]);
  });

  it("keeps the text's own sections when there are no walkthroughs", () => {
    written(false);
    const nav = screen.getByRole("navigation", { name: "On this page" });
    expect(Array.from(nav.querySelectorAll("a")).map((a) => a.textContent)).toEqual(["Problem"]);
    expect(screen.queryByRole("heading", { level: 2, name: "How it works now" })).toBeNull();
  });
});
