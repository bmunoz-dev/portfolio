import { fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import dictEn from "@/i18n/dictionaries/en.json";
import dictEs from "@/i18n/dictionaries/es.json";
import type { Dictionary } from "@/i18n/get-dictionary";
import { PROFILE_SECTIONS, type HeroSectionView, type ProfileSection } from "@/lib/profile-sections";
import { Hero } from "./Hero";

const profileFixture: Profile = {
  fullName: "Bayrol Muñoz",
  displayName: "B. Muñoz",
  tagline: "I design systems that stay up.",
  availability: "AVAILABLE · REMOTE / HÍBRIDO",
  spec: { model: "B. MUÑOZ", role: "BACKEND DEV", collection: "SS / 2026", material: "NODE · PY · SQL" },
  cvUrl: "/cv/BM_CV_EN.pdf",
  email: "hola@example.com",
  links: { github: "https://github.com/example", linkedin: "https://www.linkedin.com/in/example" },
};

const headlines: Record<ProfileSection, [string, string]> = {
  whoami: ["Bayrol Muñoz", "Backend."],
  stack: ["NestJS + TS", "PostgreSQL."],
  availability: ["Medellín", "Hybrid."],
  drops: ["Nexus Soft", "+2 drops."],
};
const fallback = Object.fromEntries(
  PROFILE_SECTIONS.map((s): [ProfileSection, HeroSectionView] => [s, { headline: headlines[s], data: { section: s } }]),
) as Record<ProfileSection, HeroSectionView>;
const xray = Object.fromEntries(PROFILE_SECTIONS.map((s) => [s, `// ${s}`])) as Record<ProfileSection, string>;

const hero = (dict: Dictionary = dictEn, lang: Locale = "en") => (
  <Hero profile={profileFixture} dict={dict} lang={lang} fallback={fallback} xray={xray} />
);

// The hero asks the API on mount; keep that request pending so every test sees the local view.
beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Hero", () => {
  it("names the h1 after the full name and the localized role", () => {
    const { unmount } = render(hero());
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Bayrol Muñoz — backend developer");
    unmount();
    render(hero(dictEs, "es"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Bayrol Muñoz — desarrollador backend");
  });

  it("renders the whoami fallback headline as chars", () => {
    const { container } = render(hero());
    const chars = container.querySelectorAll("[data-kinetic] .char");
    expect(chars).toHaveLength(19);
    expect(container.querySelector('[data-kinetic="L1"]')).toHaveTextContent("Bayrol Muñoz");
    const space = container.querySelector('[data-kinetic="L1"]')?.children[6];
    expect(space?.textContent).toBe(" ");
    expect(space).not.toHaveClass("char");
    expect(container.querySelector('[data-kinetic="L2"]')).toHaveTextContent("Backend.");
    const last = chars[chars.length - 1];
    expect(last).toHaveTextContent(".");
    expect(last).toHaveAttribute("data-kinetic-dot");
    expect(container.querySelectorAll("[data-kinetic-dot]")).toHaveLength(1);
  });

  it("announces the headline in a polite live region outside the h1", () => {
    const { container } = render(hero());
    const live = container.querySelector('[aria-live="polite"].visually-hidden');
    expect(live).toHaveTextContent("Bayrol Muñoz Backend.");
    expect(live?.closest("h1")).toBeNull();
  });

  it("renders four route tabs with whoami selected", () => {
    render(hero());
    expect(screen.getByRole("tablist")).toHaveAccessibleName(dictEn.hero.routes);
    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((t) => t.textContent)).toEqual(["/whoami", "/stack", "/availability", "/drops"]);
    expect(tabs.filter((t) => t.getAttribute("aria-selected") === "true").map((t) => t.textContent)).toEqual([
      "/whoami",
    ]);
    expect(tabs.map((t) => t.tabIndex)).toEqual([0, -1, -1, -1]);
    for (const t of tabs) expect(t).toHaveAttribute("data-cursor", "send");
  });

  it("selects the next route with the arrow keys and moves the focus with it", () => {
    render(hero());
    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
    const drops = screen.getByRole("tab", { name: "/drops" });
    expect(drops).toHaveAttribute("aria-selected", "true");
    expect(drops).toHaveFocus();
    expect(drops.tabIndex).toBe(0);
    fireEvent.keyDown(drops, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "/whoami" })).toHaveAttribute("aria-selected", "true");
  });

  it("switches the headline to the chosen route's local view", () => {
    const { container } = render(hero());
    fireEvent.click(screen.getByRole("tab", { name: "/stack" }));
    expect(container.querySelector('[data-kinetic="L1"]')).toHaveTextContent("NestJS + TS");
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Bayrol Muñoz — backend developer");
  });

  it("starts with the checking status", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(hero());
    expect(host.querySelector("[data-hero-status]")).toHaveTextContent(dictEn.hero.status.checking);
  });

  it("no longer renders the SPEC label", () => {
    render(hero());
    expect(screen.queryByText("MODEL")).toBeNull();
  });

  it("renders the availability pill and the CV link", () => {
    render(hero());
    expect(screen.getByText("AVAILABLE · REMOTE / HÍBRIDO")).toBeInTheDocument();
    const cv = screen.getByRole("link", { name: /cv/i });
    expect(cv).toHaveAttribute("href", profileFixture.cvUrl);
    expect(cv).toHaveAttribute("data-cursor", "cv");
  });

  it("renders the tagline and the hero foot with the checking status", () => {
    const { container } = render(hero());
    expect(screen.getByText(profileFixture.tagline)).toBeInTheDocument();
    const foot = container.querySelector("[data-hero-foot]");
    expect(foot).toHaveTextContent(/SYS\.TIME \d{4}\.\d{2}\.\d{2}/);
    expect(container.querySelector("[data-status-foot]")).toHaveTextContent(dictEn.statusFoot.checking);
  });
});
