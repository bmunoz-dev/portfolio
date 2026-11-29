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
});
