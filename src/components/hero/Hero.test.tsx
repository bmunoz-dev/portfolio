import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Profile } from "@/content/schemas";
import dictEn from "@/i18n/dictionaries/en.json";
import dictEs from "@/i18n/dictionaries/es.json";
import type { Dictionary } from "@/i18n/get-dictionary";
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

// jsdom has no canvas: the name and the particle field skip their drawing (e2e covers both).
beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
  return () => vi.restoreAllMocks();
});

const hero = (dict: Dictionary = dictEn as Dictionary) => <Hero profile={profileFixture} dict={dict} />;

describe("Hero", () => {
  it("names the h1 after the full name and the localized role", () => {
    const { unmount } = render(hero());
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Bayrol Muñoz — backend developer");
    unmount();
    render(hero(dictEs as Dictionary));
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("Bayrol Muñoz — desarrollador backend");
  });

  it("draws the name as one decorative letter per cell, in two rows", () => {
    const { container } = render(hero());
    const name = container.querySelector("[data-hero-name]");
    expect(name).toHaveAttribute("aria-hidden", "true");
    expect([...container.querySelectorAll("[data-cell]")].map((c) => c.textContent).join("")).toBe("BAYROLMUÑOZ");
  });

  it("says the role, the city and the availability on one line", () => {
    const { container } = render(hero(dictEs as Dictionary));
    expect(container.querySelector("[data-hero-tag]")).toHaveTextContent(
      "Desarrollador backend · Medellín, CO · Disponible presencial, híbrido o remoto",
    );
  });

  it("links to the projects and downloads the CV", () => {
    render(hero());
    expect(screen.getByRole("link", { name: /See the projects/ })).toHaveAttribute("href", "#work");
    const cv = screen.getByRole("link", { name: /Download the CV/ });
    expect(cv).toHaveAttribute("href", "/cv/BM_CV_EN.pdf");
    expect(cv).toHaveAttribute("download");
  });

  it("keeps the particle field out of the accessibility tree", () => {
    const { container } = render(hero());
    expect(container.querySelector("canvas[data-stars]")).toHaveAttribute("aria-hidden", "true");
  });
});
