import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

let pathname = "/en";

import { NavLinks } from "./NavLinks";

const labels = { work: "Work", about: "About", contact: "Contact" };
const hrefs = () => screen.getAllByRole("link").map((a) => a.getAttribute("href"));

beforeEach(() => {
  pathname = "/en";
});

describe("NavLinks", () => {
  it("uses in-page anchors on the home page", () => {
    render(<NavLinks pathname={pathname} lang="en" labels={labels} />);
    expect(hrefs()).toEqual(["#work", "#about", "#contact"]);
  });

  it("points back to the locale's home sections from any other page", () => {
    pathname = "/es/drops/fixture-drop";
    render(<NavLinks pathname={pathname} lang="es" labels={labels} />);
    expect(hrefs()).toEqual(["/es#work", "/es#about", "/es#contact"]);
  });

  it("marks no link as current before any section is observed", () => {
    render(<NavLinks pathname={pathname} lang="en" labels={labels} />);
    for (const a of screen.getAllByRole("link")) expect(a).not.toHaveAttribute("aria-current");
  });

  it("renders each note beside its link, numbered, outside the link", () => {
    render(<NavLinks pathname={pathname} lang="en" labels={labels} notes={{ work: "3 drops", contact: "a@b.co" }} />);
    const work = screen.getByRole("link", { name: "Work" });
    expect(work).toHaveAccessibleName("Work");
    const item = work.closest("li")!;
    expect(item).toHaveTextContent("01");
    expect(item).toHaveTextContent("3 drops");
    expect(screen.getByRole("link", { name: "Contact" }).closest("li")).toHaveTextContent("03 a@b.co");
    expect(screen.getByRole("link", { name: "About" }).closest("li")!.querySelector("span")).toBeNull();
  });

  it("hands a note given as a function the word's own link", () => {
    pathname = "/es/drops/fixture-drop";
    render(
      <NavLinks
        pathname={pathname}
        lang="es"
        labels={labels}
        notes={{ about: (target) => <a {...target}>who</a> }}
      />,
    );
    expect(screen.getByRole("link", { name: "who" })).toHaveAttribute("href", "/es#about");
  });
});
