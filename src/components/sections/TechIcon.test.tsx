import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import stackEn from "../../../content/en/stack.json";
import stackEs from "../../../content/es/stack.json";
import { TECH_ICONS, TechIcon } from "./TechIcon";

describe("TechIcon", () => {
  it("every technology in stack.json has its own icon, in both languages", () => {
    for (const item of [...stackEn, ...stackEs].flatMap((g) => g.items)) {
      expect(TECH_ICONS[item.name], item.name).toBeDefined();
    }
  });

  it("logos render as a single-colour svg", () => {
    const { container } = render(<TechIcon name="PostgreSQL" />);
    const svg = container.querySelector('[data-tech-icon="svg"]');
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg?.querySelector("path")).toHaveAttribute("fill", "currentColor");
  });

  it("SQL and Testing use a typographic glyph", () => {
    const sql = render(<TechIcon name="SQL" />);
    expect(sql.container.querySelector('[data-tech-icon="glyph"]')).toHaveTextContent("SQL");
    const testing = render(<TechIcon name="Testing" />);
    expect(testing.container.querySelector('[data-tech-icon="glyph"]')).toHaveTextContent("TEST");
  });

  it("an unknown technology falls back to its first three letters", () => {
    const { container } = render(<TechIcon name="Kubernetes" />);
    const glyph = container.querySelector('[data-tech-icon="glyph"]');
    expect(glyph).toHaveTextContent("KUB");
    expect(glyph).toHaveAttribute("aria-hidden", "true");
  });
});
