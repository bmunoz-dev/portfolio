import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { WorkScreen } from "@/content/schemas";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";
import { WorkScreens } from "./WorkScreens";

const deal: WorkScreen = {
  title: "The deal",
  heading: "Sample deal",
  sections: [
    {
      label: "Design team",
      fields: [
        { label: "Drawn by", value: "Ana R.", kind: "select", pin: 1 },
        { label: "Reviewed by", value: "Unassigned", kind: "select" },
      ],
    },
    { label: "History", fields: [{ label: "Drawn by", value: "ana r", kind: "readonly", pin: 2 }] },
  ],
  notes: [
    { title: "The team's dropdowns", text: "Set only on a single match." },
    { title: "The history", text: "Read-only." },
  ],
};
const order: WorkScreen = {
  title: "The work order",
  heading: "Sample work order",
  sections: [{ label: "Customer", fields: [{ label: "Email", value: "Not recorded", kind: "missing", pin: 1 }] }],
  notes: [{ title: "Address and email in sight", text: "Missing ones say so." }],
};

describe("WorkScreens", () => {
  it("draws the screen as labelled fields, each with its kind", () => {
    render(<WorkScreens screens={[deal]} t={en.work} />);
    const shot = within(screen.getByRole("figure"));
    expect(shot.getByText("Sample deal")).toBeInTheDocument();
    expect(Array.from(document.querySelectorAll("dt")).map((d) => d.textContent)).toEqual(["Drawn by", "Reviewed by", "Drawn by"]);
    expect(Array.from(document.querySelectorAll("[data-kind]")).map((v) => v.getAttribute("data-kind"))).toEqual([
      "select",
      "select",
      "readonly",
    ]);
  });

  it("pins the changed fields with the number of their note, which screen readers hear as a note", () => {
    render(<WorkScreens screens={[deal]} t={en.work} />);
    const pins = Array.from(document.querySelectorAll("[data-pin]"));
    expect(pins.map((p) => p.textContent)).toEqual(["Note 1", "Note 2"]);
    const notes = within(document.querySelector("[data-notes]") as HTMLElement).getAllByRole("listitem");
    expect(notes.map((n) => n.textContent)).toEqual(["1The team's dropdownsSet only on a single match.", "2The historyRead-only."]);
  });

  it("draws a single screen without tabs, named by its title", () => {
    render(<WorkScreens screens={[deal]} t={en.work} />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByRole("group", { name: "The deal" })).toBeInTheDocument();
  });

  it("puts several screens behind tabs named in the page's language", () => {
    render(<WorkScreens screens={[deal, order]} t={es.work} />);
    const tabs = within(screen.getByRole("tablist", { name: "Pantallas" })).getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["The deal", "The work order"]);
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Sample deal");
    expect(screen.getByText("Not recorded").closest("[data-screens-item]")).toHaveAttribute("hidden");
    expect(document.querySelector("[data-pin]")).toHaveTextContent("Nota 1");
  });
});
