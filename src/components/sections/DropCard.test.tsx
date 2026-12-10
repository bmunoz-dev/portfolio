import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { DropMeta } from "@/content/schemas";
import { DropCard } from "./DropCard";

const anderp: DropMeta = {
  slug: "anderp",
  order: 2,
  status: "published",
  kind: "side-project",
  title: "andERP",
  rows: ["and", "ERP"],
  summary: "Sistema de gestión de egresos.",
};

const setup = (drop: DropMeta, index = 1) => render(<DropCard drop={drop} index={index} lang="es" viewLabel="VER DROP" />);

describe("DropCard", () => {
  it("names the heading with the whole title once, and sets it in its rows", () => {
    const { container } = setup(anderp);
    expect(screen.getByRole("heading", { level: 3, name: "andERP" })).toBeInTheDocument();
    expect([...container.querySelectorAll("[data-row]")].map((r) => r.textContent)).toEqual(["and", "ERP"]);
  });

  it("shows the kind, the number and the link label, never the summary", () => {
    const { container } = setup(anderp);
    const text = container.textContent ?? "";
    expect(text).toContain("SIDE PROJECT");
    expect(text).toContain("DROP 02");
    expect(text).toContain("VER DROP");
    expect(text).not.toContain(anderp.summary);
  });

  it("shows the metric only when the drop has one", () => {
    const { container, rerender } = setup({ ...anderp, metric: { value: "66", label: "specs entregadas" } });
    expect(container.querySelector("[data-metric]")?.textContent).toContain("66");
    expect(container.querySelector("[data-metric]")?.textContent).toContain("specs entregadas");
    rerender(<DropCard drop={anderp} index={1} lang="es" viewLabel="VER DROP" />);
    expect(container.querySelector("[data-metric]")).toBeNull();
  });

  it("the link is named by the card's text without repeating its label or arrow", () => {
    setup(anderp);
    const link = screen.getByRole("link");
    expect(link).toHaveAccessibleName("SIDE PROJECT DROP 02 andERP");
  });

  it("a coming-soon card is no link and has no link label", () => {
    const { container } = setup({ ...anderp, status: "coming-soon" });
    expect(container.querySelector("a")).toBeNull();
    expect(container.textContent).not.toContain("VER DROP");
    expect(container.querySelector("article")).toHaveAttribute("data-cursor", "comingSoon");
  });
});
