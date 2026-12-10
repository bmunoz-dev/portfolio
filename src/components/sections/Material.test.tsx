import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import stackEn from "../../../content/en/stack.json";
import type { StackGroup } from "@/content/schemas";
import en from "@/i18n/dictionaries/en.json";
import { Material } from "./Material";

const setup = () => render(<Material groups={stackEn as StackGroup[]} dict={en} />);

describe("Material", () => {
  it("two tapes, the first running left and the second right", () => {
    const { container } = setup();
    const tapes = [...container.querySelectorAll<HTMLElement>("[data-material-tape]")];
    expect(tapes.map((t) => t.dataset.direction)).toEqual(["left", "right"]);
  });

  it("each tape has its own subtitle, which names its list", () => {
    setup();
    const subtitles = screen.getAllByRole("heading", { level: 3 });
    expect(subtitles.map((h) => h.textContent)).toEqual(["Languages · Frameworks", "Data · Infra"]);
    expect(screen.getByRole("list", { name: "Languages · Frameworks" })).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "Data · Infra" })).toBeInTheDocument();
  });

  it("has no pause button", () => {
    setup();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("the cursor says drag over a tape", () => {
    const { container } = setup();
    for (const tape of container.querySelectorAll("[data-material-tape]")) {
      expect(tape).toHaveAttribute("data-cursor", "drag");
    }
  });

  it("each technology is listed once for assistive tech", () => {
    const { container } = setup();
    expect(container.querySelectorAll("[data-material-item]")).toHaveLength(12);
    expect(screen.getAllByRole("listitem")).toHaveLength(12);
    const copies = [...container.querySelectorAll("ul[aria-hidden]")];
    // Three hidden copies per tape keep the track wider than any screen through the whole loop.
    expect(copies).toHaveLength(6);
    for (const copy of copies) {
      expect(copy).toHaveAttribute("aria-hidden", "true");
      expect(copy.hasAttribute("inert")).toBe(true);
    }
  });

  it("a tile shows its name, category and where it was used", () => {
    const { container } = setup();
    const first = container.querySelector<HTMLElement>("[data-material-item]")!;
    expect(first).toHaveTextContent("TypeScript");
    expect(first).toHaveTextContent("Languages");
    const usages = [...first.querySelectorAll<HTMLElement>("[data-material-usage]")].map((e) => e.dataset.materialUsage);
    expect(usages).toEqual(["work", "projects"]);
    expect(first.querySelector('[data-material-usage="work"]')).toHaveTextContent("REAL-WORLD DEV");
  });

  it("never says how long", () => {
    const { container } = setup();
    expect(container.textContent).not.toMatch(/\bYRS?\b|\d+\s*years?/i);
  });

  it("the long context is not shown", () => {
    const { container } = setup();
    expect(container.textContent).not.toContain("NestJS APIs and React frontends");
  });
});
