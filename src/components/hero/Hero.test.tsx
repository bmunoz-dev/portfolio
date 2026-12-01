import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

  it("announces the headline in a polite live region outside the h1, once the user picks a route", () => {
    const { container } = render(hero());
    const live = container.querySelector("[data-hero-headline-live]");
    expect(live).toHaveAttribute("aria-live", "polite");
    expect(live?.closest("h1")).toBeNull();
    expect(live).toBeEmptyDOMElement();
    fireEvent.click(screen.getByRole("tab", { name: "/stack" }));
    expect(live).toHaveTextContent("NestJS + TS PostgreSQL.");
  });

  describe("status announcements", () => {
    const body = (url: unknown) => {
      const u = new URL(String(url));
      return JSON.stringify({
        section: u.pathname.split("/").at(-1),
        lang: u.searchParams.get("lang"),
        headline: ["Api", "Line."],
        data: {},
        updatedAt: "2026-12-01T00:00:00.000Z",
      });
    };

    it("keeps the visible status line out of any live region", () => {
      const { container } = render(hero());
      const line = container.querySelector("[data-hero-status]");
      expect(line).not.toHaveAttribute("aria-live");
      expect(line?.closest("[aria-live]")).toBeNull();
    });

    it("announces nothing when the request on page load settles", async () => {
      vi.stubGlobal("fetch", vi.fn(async (url: unknown) => new Response(body(url), { status: 200 })));
      const { container } = render(hero());
      await waitFor(() => expect(container.querySelector("[data-hero-status]")).toHaveTextContent("200 OK"));
      expect(container.querySelector("[data-hero-announce]")).toBeEmptyDOMElement();
      expect(container.querySelector("[data-hero-headline-live]")).toBeEmptyDOMElement();
    });

    it("announces the settled status of a route the user picked, formatted like the status line", async () => {
      const { f, resolve } = (() => {
        const pending: ((r: Response) => void)[] = [];
        return {
          f: vi.fn(() => new Promise<Response>((r) => pending.push(r))),
          resolve: (i: number, r: Response) => pending[i](r),
        };
      })();
      vi.stubGlobal("fetch", f);
      const { container } = render(hero());
      const announcer = () => container.querySelector("[data-hero-announce]");
      resolve(0, new Response(body("http://x/profile/whoami?lang=en"), { status: 200 }));
      await waitFor(() => expect(container.querySelector("[data-hero-status]")).toHaveTextContent("200 OK"));
      fireEvent.click(screen.getByRole("tab", { name: "/stack" }));
      // While the request is in flight nothing is announced.
      expect(announcer()).toBeEmptyDOMElement();
      resolve(1, new Response("", { status: 503 }));
      await waitFor(() => expect(announcer()).toHaveTextContent(`503 · ${dictEn.hero.status.local}`));
      expect(announcer()?.textContent).toBe(container.querySelector("[data-hero-status]")?.textContent);
    });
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

  it("jumps to the first and last route with Home and End", () => {
    render(hero());
    const tabs = screen.getAllByRole("tab");
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "End" });
    const drops = screen.getByRole("tab", { name: "/drops" });
    expect(drops).toHaveAttribute("aria-selected", "true");
    expect(drops).toHaveFocus();
    fireEvent.keyDown(drops, { key: "Home" });
    const whoami = screen.getByRole("tab", { name: "/whoami" });
    expect(whoami).toHaveAttribute("aria-selected", "true");
    expect(whoami).toHaveFocus();
  });

  it("points every tab at the headline it changes", () => {
    const { container } = render(hero());
    const view = container.querySelector("#hero-route-view");
    expect(view?.querySelector("h1")).not.toBeNull();
    for (const t of screen.getAllByRole("tab")) expect(t).toHaveAttribute("aria-controls", "hero-route-view");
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

  it("tells readers without JavaScript that the hero shows offline local data", () => {
    const host = document.createElement("div");
    host.innerHTML = renderToString(hero());
    const noscript = host.querySelector("noscript");
    expect(noscript?.innerHTML).toContain(dictEn.hero.status.offline);
    expect(noscript?.innerHTML).toContain(dictEn.hero.status.local);
    // Its style hides the "checking" line, which never resolves without JavaScript.
    expect(noscript?.innerHTML).toContain("[data-hero-status]{display:none}");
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
