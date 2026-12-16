import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";
import type { DropMeta } from "@/content/schemas";
import { DropsBar } from "./DropsBar";

const drop = (slug: string, title: string, status: DropMeta["status"] = "published"): DropMeta => ({
  slug,
  order: 1,
  status,
  kind: "side-project",
  title,
  summary: "Resumen.",
});

it("carries the section's heading and an index with one link per drop, coming-soon ones too", () => {
  render(
    <DropsBar drops={[drop("anderp", "andERP"), drop("nexus-soft", "Nexus Soft", "coming-soon")]} label="Proyectos" />,
  );
  expect(screen.getByRole("heading", { level: 2, name: "01 DROPS" })).toHaveAttribute("id", "work-title");
  const links = within(screen.getByRole("navigation", { name: "Proyectos" })).getAllByRole("link");
  expect(links.map((a) => [a.textContent, a.getAttribute("href")])).toEqual([
    ["andERP", "#drop-anderp"],
    ["Nexus Soft", "#drop-nexus-soft"],
  ]);
});
