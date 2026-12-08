import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProjectRow, RowsGroup } from "./ProjectRow";

const row = (id: string, name: string, defaultOpen = false) => (
  <ProjectRow
    key={id}
    id={id}
    index={1}
    name={name}
    description={`What ${name} is.`}
    count="7"
    weeks={[0, 2, 5]}
    spoken={`7 commits on ${name}.`}
    defaultOpen={defaultOpen}
    where="me/repo"
    action={<button type="button">Open the case</button>}
  >
    <p>numbers of {name}</p>
  </ProjectRow>
);

const expanded = () => screen.getAllByRole("button", { name: /Alpha|Beta|Gamma/ }).map((b) => b.getAttribute("aria-expanded"));

describe("ProjectRow", () => {
  it("is a heading holding a button named by the project, which controls its panel", () => {
    render(row("a", "Alpha"));
    const button = screen.getByRole("button", { name: "Alpha" });
    expect(button.closest("h4")).toBe(screen.getByRole("heading", { level: 4, name: "Alpha" }));
    const panel = document.getElementById(button.getAttribute("aria-controls")!)!;
    expect(panel.textContent).toContain("numbers of Alpha");
  });

  it("keeps a closed panel inert and opens it on click", () => {
    render(row("a", "Alpha"));
    const button = screen.getByRole("button", { name: "Alpha" });
    const panel = document.getElementById("a-panel")!;
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panel).toHaveAttribute("inert");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panel).not.toHaveAttribute("inert");
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("opens one row at a time inside a group, starting from the group's choice", () => {
    render(<RowsGroup initial="b">{[row("a", "Alpha", true), row("b", "Beta"), row("c", "Gamma")]}</RowsGroup>);
    expect(expanded()).toEqual(["false", "true", "false"]);
    fireEvent.click(screen.getByRole("button", { name: "Gamma" }));
    expect(expanded()).toEqual(["false", "false", "true"]);
    fireEvent.click(screen.getByRole("button", { name: "Gamma" }));
    expect(expanded()).toEqual(["false", "false", "false"]);
  });
});
