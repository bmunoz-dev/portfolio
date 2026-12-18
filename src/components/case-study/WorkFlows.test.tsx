import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { WorkFlow } from "@/content/schemas";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";
import { WorkFlows } from "./WorkFlows";

const signIn: WorkFlow = {
  title: "Signing in",
  steps: [
    { title: "The user signs in", text: "Or refreshes the token." },
    { title: "Documents are checked", text: "Any pending version?", new: true },
    { title: "They get in", text: "With a token." },
  ],
  branch: { when: "If they do not accept", text: "They cannot go on." },
};
const lookup: WorkFlow = {
  title: "Looking up by email",
  steps: [
    { title: "A service asks", text: "With service credentials.", new: true },
    { title: "Same answer", text: "Whether the user exists or not.", new: true },
  ],
};
const roles: WorkFlow = { title: "Changing a role", steps: [{ title: "Asks", text: "A." }, { title: "Admin only", text: "B.", new: true }] };

describe("WorkFlows", () => {
  it("numbers the steps and marks the new ones", () => {
    render(<WorkFlows flows={[signIn]} t={en.work} />);
    const steps = screen.getAllByRole("listitem");
    expect(steps.map((s) => s.textContent)).toEqual([
      "Step 101The user signs inOr refreshes the token.",
      "Step 202Documents are checkednewAny pending version?",
      "Step 303They get inWith a token.",
    ]);
    // Screen readers hear "Step 1"; the eye reads "01".
    expect(screen.getByText("Step 1")).toHaveClass("visually-hidden");
    expect(steps.map((s) => s.hasAttribute("data-new"))).toEqual([false, true, false]);
  });

  it("says what happens when the walkthrough does not go ahead", () => {
    render(<WorkFlows flows={[signIn]} t={en.work} />);
    expect(document.querySelector("[data-branch]")).toHaveTextContent("If they do not acceptThey cannot go on.");
  });

  it("draws a single walkthrough without tabs, named by its title", () => {
    render(<WorkFlows flows={[signIn]} t={en.work} />);
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.getByRole("group", { name: "Signing in" })).toBeInTheDocument();
  });

  it("lists several walkthroughs as a numbered index, the first one open", () => {
    render(<WorkFlows flows={[signIn, lookup]} t={en.work} />);
    const list = screen.getByRole("tablist", { name: "Walkthroughs" });
    expect(list).toHaveAttribute("aria-orientation", "vertical");
    expect(document.querySelector("[data-flows]")).toHaveAttribute("data-layout", "index");
    const tabs = within(list).getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["01Signing in", "02Looking up by email"]);
    // The number is for the eye: each tab is named by its walkthrough alone.
    expect(screen.getByRole("tab", { name: "Signing in" })).toBe(tabs[0]);
    expect(tabs.map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1]);
    const panel = screen.getByRole("tabpanel");
    expect(panel).toHaveAttribute("aria-labelledby", tabs[0].id);
    expect(panel).toHaveTextContent("The user signs in");
    // The other walkthrough is in the HTML, hidden.
    expect(screen.getByText("A service asks", { selector: "span" }).closest("[data-flows-item]")).toHaveAttribute("hidden");
  });

  it("opens a walkthrough on click", () => {
    render(<WorkFlows flows={[signIn, lookup]} t={en.work} />);
    fireEvent.click(screen.getByRole("tab", { name: "Looking up by email" }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("A service asks");
  });

  it("moves between tabs with the arrow keys, Home and End, wrapping around", () => {
    render(<WorkFlows flows={[signIn, lookup, roles]} t={en.work} />);
    const tab = (name: string) => screen.getByRole("tab", { name });
    fireEvent.keyDown(tab("Signing in"), { key: "ArrowRight" });
    expect(tab("Looking up by email")).toHaveAttribute("aria-selected", "true");
    expect(tab("Looking up by email")).toHaveFocus();
    fireEvent.keyDown(tab("Looking up by email"), { key: "End" });
    expect(tab("Changing a role")).toHaveFocus();
    fireEvent.keyDown(tab("Changing a role"), { key: "ArrowRight" });
    expect(tab("Signing in")).toHaveFocus();
    fireEvent.keyDown(tab("Signing in"), { key: "ArrowLeft" });
    expect(tab("Changing a role")).toHaveFocus();
    fireEvent.keyDown(tab("Changing a role"), { key: "Home" });
    expect(tab("Signing in")).toHaveAttribute("aria-selected", "true");
  });

  it("moves down and up the index with the vertical arrows too", () => {
    render(<WorkFlows flows={[signIn, lookup, roles]} t={en.work} />);
    const tab = (name: string) => screen.getByRole("tab", { name });
    fireEvent.keyDown(tab("Signing in"), { key: "ArrowDown" });
    expect(tab("Looking up by email")).toHaveFocus();
    fireEvent.keyDown(tab("Looking up by email"), { key: "ArrowUp" });
    expect(tab("Signing in")).toHaveFocus();
    fireEvent.keyDown(tab("Signing in"), { key: "ArrowUp" });
    expect(tab("Changing a role")).toHaveAttribute("aria-selected", "true");
  });

  it("speaks Spanish on the Spanish page", () => {
    render(<WorkFlows flows={[signIn, lookup]} t={es.work} />);
    expect(screen.getByRole("tablist", { name: "Recorridos" })).toBeInTheDocument();
    expect(screen.getAllByText("Paso 1")[0]).toBeInTheDocument();
    expect(screen.getAllByText("nuevo")[0]).toBeInTheDocument();
  });
});
