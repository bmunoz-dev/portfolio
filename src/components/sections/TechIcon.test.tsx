import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import stackEn from "../../../content/en/stack.json";
import stackEs from "../../../content/es/stack.json";
import { TECH_ICONS, TechIcon, TechIconSprite, techSymbolId } from "./TechIcon";

describe("TechIcon", () => {
  it("every technology in stack.json has its own icon, in both languages", () => {
    for (const item of [...stackEn, ...stackEs].flatMap((g) => g.items)) {
      expect(TECH_ICONS[item.name], item.name).toBeDefined();
    }
  });

  it("logos render as a single-colour svg that points at its shared symbol", () => {
    const { container } = render(
      <>
        <TechIconSprite names={["PostgreSQL", "PostgreSQL", "SQL"]} />
        <TechIcon name="PostgreSQL" />
      </>,
    );
    const svg = container.querySelector('[data-tech-icon="svg"]');
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg?.querySelector("path")).toBeNull();
    const id = techSymbolId("PostgreSQL");
    expect(svg?.querySelector("use")).toHaveAttribute("href", `#${id}`);
    // One symbol per logo, however often it is named; glyphs need none.
    const symbols = container.querySelectorAll("[data-tech-sprite] symbol");
    expect(symbols).toHaveLength(1);
    expect(symbols[0]).toHaveAttribute("id", id);
    expect(symbols[0].querySelector("path")).toHaveAttribute("fill", "currentColor");
  });

  it("gives every logo in stack.json its own symbol id", () => {
    const names = Object.keys(TECH_ICONS);
    expect(new Set(names.map(techSymbolId)).size).toBe(names.length);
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
