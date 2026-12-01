import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { Profile } from "@/content/schemas";
import dictEn from "@/i18n/dictionaries/en.json";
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

describe("Hero", () => {
  it("renders the spec label rows and availability from profile", () => {
    render(<Hero profile={profileFixture} dict={dictEn} />);
    for (const t of ["MODEL", "B. MUÑOZ", "ROLE", "BACKEND DEV", "COLLECTION", "SS / 2026", "MATERIAL"])
      expect(screen.getByText(t)).toBeInTheDocument();
    expect(screen.getByText("AVAILABLE · REMOTE / HÍBRIDO")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /cv/i })).toHaveAttribute("href", profileFixture.cvUrl);
  });

  it("translates the spec label keys with the locale", async () => {
    const dictEs = (await import("@/i18n/dictionaries/es.json")).default;
    render(<Hero profile={profileFixture} dict={dictEs} />);
    for (const t of ["FICHA", "MODELO", "ROL", "COLECCIÓN", "MATERIAL"]) expect(screen.getByText(t)).toBeInTheDocument();
    expect(screen.queryByText("COLLECTION")).not.toBeInTheDocument();
  });

  it("exposes the headline as one accessible heading", () => {
    render(<Hero profile={profileFixture} dict={dictEn} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName(/back\s*end/i);
  });

  it("names the h1 after the person and the localized role", async () => {
    const { unmount } = render(<Hero profile={profileFixture} dict={dictEn} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("B. Muñoz — backend developer");
    unmount();
    const dictEs = (await import("@/i18n/dictionaries/es.json")).default;
    render(<Hero profile={profileFixture} dict={dictEs} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveAccessibleName("B. Muñoz — desarrollador backend");
  });

  it("renders the tagline and the hero foot with the checking status", () => {
    const { container } = render(<Hero profile={profileFixture} dict={dictEn} />);
    expect(screen.getByText(profileFixture.tagline)).toBeInTheDocument();
    const foot = container.querySelector("[data-hero-foot]");
    expect(foot).toHaveTextContent(/SYS\.TIME \d{4}\.\d{2}\.\d{2}/);
    expect(container.querySelector("[data-status-foot]")).toHaveTextContent(dictEn.statusFoot.checking);
  });

  it("exposes the kinetic DOM hooks for later animation", () => {
    const { container } = render(<Hero profile={profileFixture} dict={dictEn} />);
    expect(container.querySelector('[data-kinetic="BACK"]')).toHaveTextContent("Back");
    expect(container.querySelector('[data-kinetic="END"]')).toHaveTextContent("End");
    expect(container.querySelector("[data-kinetic-dot]")).toHaveTextContent(".");
    expect(screen.getByRole("link", { name: /cv/i })).toHaveAttribute("data-cursor", "cv");
  });
});
