import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/en";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { NavLinks } from "./NavLinks";

const labels = { work: "Work", experience: "Experience", about: "About", contact: "Contact" };
const hrefs = () => screen.getAllByRole("link").map((a) => a.getAttribute("href"));

beforeEach(() => {
  pathname = "/en";
});

describe("NavLinks", () => {
  it("uses in-page anchors on the home page", () => {
    render(<NavLinks lang="en" labels={labels} />);
    expect(hrefs()).toEqual(["#work", "#changelog", "#about", "#contact"]);
  });

  it("points back to the locale's home sections from any other page", () => {
    pathname = "/es/drops/fixture-drop";
    render(<NavLinks lang="es" labels={labels} />);
    expect(hrefs()).toEqual(["/es#work", "/es#changelog", "/es#about", "/es#contact"]);
  });

  it("marks no link as current before any section is observed", () => {
    render(<NavLinks lang="en" labels={labels} />);
    for (const a of screen.getAllByRole("link")) expect(a).not.toHaveAttribute("aria-current");
  });

  it("renders each note beside its link, numbered, outside the link", () => {
    render(<NavLinks lang="en" labels={labels} notes={{ work: "3 drops", contact: "a@b.co" }} />);
    const work = screen.getByRole("link", { name: "Work" });
    expect(work).toHaveAccessibleName("Work");
    const item = work.closest("li")!;
    expect(item).toHaveTextContent("01");
    expect(item).toHaveTextContent("3 drops");
    expect(screen.getByRole("link", { name: "Contact" }).closest("li")).toHaveTextContent("04 a@b.co");
    expect(screen.getByRole("link", { name: "About" }).closest("li")!.querySelector("span")).toBeNull();
  });
});
