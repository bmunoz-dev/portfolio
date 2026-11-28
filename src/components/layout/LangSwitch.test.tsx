import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

let pathname = "/en";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));

import { LangSwitch } from "./LangSwitch";

const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");

beforeEach(() => {
  pathname = "/en";
});

describe("LangSwitch", () => {
  it("links home to the other locale's home", () => {
    render(<LangSwitch lang="en" label="Language" />);
    expect(href("ES")).toBe("/es");
    expect(href("EN")).toBe("/en");
    expect(screen.getByRole("link", { name: "EN" })).toHaveAttribute("aria-current", "page");
  });

  it("keeps the case study slug when switching", () => {
    pathname = "/en/drops/fixture-drop";
    render(<LangSwitch lang="en" label="Language" />);
    expect(href("ES")).toBe("/es/drops/fixture-drop");
    expect(href("EN")).toBe("/en/drops/fixture-drop");
  });

  it("goes to the other locale's home from any other page", () => {
    pathname = "/es/nope";
    render(<LangSwitch lang="es" label="Idioma" />);
    expect(href("EN")).toBe("/en");
  });
});
