import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

let pathname = "/en";

import { LangSwitch } from "./LangSwitch";

const href = (name: string) => screen.getByRole("link", { name }).getAttribute("href");

beforeEach(() => {
  pathname = "/en";
});

describe("LangSwitch", () => {
  it("links home to the other locale's home", () => {
    render(<LangSwitch pathname={pathname} lang="en" label="Language" />);
    expect(href("ES")).toBe("/es");
    expect(href("EN")).toBe("/en");
    expect(screen.getByRole("link", { name: "EN" })).toHaveAttribute("aria-current", "page");
  });

  it("keeps the case study slug when switching", () => {
    pathname = "/en/drops/fixture-drop";
    render(<LangSwitch pathname={pathname} lang="en" label="Language" />);
    expect(href("ES")).toBe("/es/drops/fixture-drop");
    expect(href("EN")).toBe("/en/drops/fixture-drop");
  });

  it("keeps the work area when switching", () => {
    pathname = "/en/work/erp";
    render(<LangSwitch pathname={pathname} lang="en" label="Language" />);
    expect(href("ES")).toBe("/es/work/erp");
  });

  it("goes to the other locale's home from any other page", () => {
    pathname = "/es/nope";
    render(<LangSwitch pathname={pathname} lang="es" label="Idioma" />);
    expect(href("EN")).toBe("/en");
  });
});
