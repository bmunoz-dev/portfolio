import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CaseTabs } from "./CaseTabs";

const items = [
  { title: "First", content: <span>First content</span> },
  { title: "Second", content: <span>Second content</span> },
];

describe("CaseTabs", () => {
  it("stacks every part under its title in the server HTML, nothing hidden and no tabs", () => {
    const html = renderToString(<CaseTabs label="Parts" items={items} panelClassName="p" name="parts" />);
    const doc = new DOMParser().parseFromString(html, "text/html");
    expect(doc.querySelector('[role="tablist"]')).toBeNull();
    expect(doc.querySelectorAll("[hidden]")).toHaveLength(0);
    expect(Array.from(doc.querySelectorAll("h3")).map((h) => h.textContent)).toEqual(["First", "Second"]);
    const groups = Array.from(doc.querySelectorAll('[role="group"]'));
    expect(groups.map((g) => doc.getElementById(g.getAttribute("aria-labelledby")!)?.textContent)).toEqual(["First", "Second"]);
    expect(html).toContain("Second content");
  });

  it("becomes tabs once hydrated, the titles moving into the tab list", () => {
    render(<CaseTabs label="Parts" items={items} panelClassName="p" name="parts" />);
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["First", "Second"]);
    expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
    expect(screen.getByText("Second content").closest("[data-parts-item]")).toHaveAttribute("hidden");
  });

  it("keeps a single part as a group named by its title, with no heading or tabs", () => {
    render(<CaseTabs label="Parts" items={[items[0]]} panelClassName="p" name="parts" />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.getByRole("group", { name: "First" })).toHaveTextContent("First content");
  });

  it("keeps the row of tabs horizontal: the vertical arrows belong to the index layout", () => {
    render(<CaseTabs label="Parts" items={items} panelClassName="p" name="parts" />);
    expect(screen.getByRole("tablist")).not.toHaveAttribute("aria-orientation");
    expect(document.querySelector("[data-parts]")).not.toHaveAttribute("data-layout");
    fireEvent.keyDown(screen.getByRole("tab", { name: "First" }), { key: "ArrowDown" });
    expect(screen.getByRole("tab", { name: "First" })).toHaveAttribute("aria-selected", "true");
  });
});
