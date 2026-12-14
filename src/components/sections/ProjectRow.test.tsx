import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProjectRow } from "./ProjectRow";

const row = (spoken: string | null = "7 commits on Alpha.") => (
  <ProjectRow
    id="a"
    index={2}
    name="Alpha"
    description="What Alpha is."
    count="7"
    weeks={[0, 2, 5]}
    spoken={spoken}
    href="/en/work/alpha"
  />
);

describe("ProjectRow", () => {
  it("is a heading holding a link named by the area, pointing at its page", () => {
    render(row());
    const link = screen.getByRole("link", { name: "Alpha" });
    expect(link).toHaveAttribute("href", "/en/work/alpha");
    expect(link.closest("h4")).toBe(screen.getByRole("heading", { level: 4, name: "Alpha" }));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows its number, name, line, weeks and count", () => {
    const { container } = render(row());
    expect(container.textContent).toMatch(/^02AlphaWhat Alpha is\..*7/);
    expect(container.querySelectorAll("[aria-hidden] i")).toHaveLength(3);
  });

  it("says the count and weeks to screen readers only through spoken", () => {
    render(row());
    expect(screen.getByText("7 commits on Alpha.")).toBeInTheDocument();
  });

  it("says nothing extra while there is no data", () => {
    const { container } = render(row(null));
    expect(container.textContent).not.toContain("commits on");
  });

  it("draws where the lines went under its line, when given", () => {
    const { container } = render(
      <ProjectRow id="a" index={1} name="Alpha" description="What Alpha is." count="7" weeks={[1]} spoken={null} href="/x" split={<p>split</p>} />,
    );
    expect(container.querySelector("h4")!.parentElement!.lastElementChild!.textContent).toBe("split");
  });
});
