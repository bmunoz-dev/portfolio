import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { openMenu } from "./menu";
import { getProfile } from "@/content/read";
import { linkLabel } from "@/lib/link-label";

const SECTIONS = ["work", "material", "about", "contact"] as const;
const HEADERS = ["01 DROPS", "02 MATERIAL", "03 ABOUT", "04 CONTACT"];

for (const lang of ["es", "en"]) {
  test(`${lang}: all four sections render`, async ({ page }) => {
    await page.goto(`/${lang}`);
    for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toBeVisible();
    for (const name of HEADERS) await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    await expect(page.locator("[data-drop]")).toHaveCount(3);
    await expect(page.locator("[data-drop]").nth(0)).toContainText("DROP 01");
    await expect(page.locator("[data-drop]").nth(0)).toContainText("CASE STUDY");
    await expect(page.locator("[data-drop]").nth(1)).toContainText("DROP 02");
    await expect(page.locator("[data-drop]").nth(1)).toContainText("SIDE PROJECT");
    await expect(page.locator("[data-drop]").nth(2)).toContainText("DROP 03");
    await expect(page.locator("[data-drop]").nth(2)).toContainText("CASE STUDY");
    await expect(page.locator("#about #projects-slot")).toBeAttached();
    // The job block sits above the personal projects: one row per area, never a link; only the first row is open.
    await expect(page.locator("#about #experience [data-group]")).toHaveCount(2);
    await expect(page.locator("#about [data-open]")).toHaveCount(1);
    await expect(page.locator("#about [data-group]").first()).toHaveAttribute("data-open", "");
    await expect(page.locator("#about #experience a")).toHaveCount(0);
    await expect(page.locator("#contact #contact-form-slot")).toBeAttached();
  });
}

test("About opens one project row at a time", async ({ page }) => {
  await page.goto("/en");
  const about = page.locator("#about");
  await expect(about.getByRole("heading", { level: 4 })).toHaveCount(6);
  const nexus = about.getByRole("button", { name: "Nexus Soft" });
  await nexus.scrollIntoViewIfNeeded();
  // Clicking the row's head, not only its name, opens it: the button covers the whole head.
  await page.locator('[data-project="nexus-soft"] > :first-child').click({ position: { x: 400, y: 40 } });
  await expect(nexus).toHaveAttribute("aria-expanded", "true");
  await expect(about.getByRole("button", { name: "Identity and access" })).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#about [data-open]")).toHaveCount(1);
  await expect(about.getByRole("link", { name: "View the case: Nexus Soft" })).toBeVisible();
  await nexus.click();
  await expect(page.locator("#about [data-open]")).toHaveCount(0);
  // A closed panel keeps its link out of reach.
  await expect(about.getByRole("link", { name: "View the case: Nexus Soft" })).toHaveCount(0);
});

const NAV = {
  es: ["Trabajo", "Sobre mí", "Contacto"],
  en: ["Work", "About", "Contact"],
};

for (const lang of ["es", "en"] as const) {
  test(`${lang}: menu links map to the right sections`, async ({ page }) => {
    await page.goto(`/${lang}`);
    const links = page.locator('[data-menu-panel] nav a[href^="#"]');
    const got = await links.evaluateAll((els) =>
      els.map((a) => [a.textContent?.trim(), a.getAttribute("href")]),
    );
    const hrefs = ["#work", "#about", "#contact"];
    expect(got).toEqual(NAV[lang].map((label, i) => [label, hrefs[i]]));
  });
}

test("coming-soon drops are not links @fixtures", async ({ page }) => {
  await page.goto("/en");
  // The fixture content has three coming-soon slots (drops 01–03) next to one published drop.
  const soon = page.locator('[data-drop][data-status="coming-soon"]');
  await expect(soon).toHaveCount(3);
  await expect(soon.locator("a")).toHaveCount(0);
  for (const card of await soon.all()) await expect(card).toHaveAttribute("data-cursor", "comingSoon");
});

for (const lang of ["es", "en"] as const) {
  test(`${lang}: published drop cards link to their case studies`, async ({ page }) => {
    await page.goto(`/${lang}`);
    const published = page.locator('[data-drop][data-status="published"]');
    await expect(published).toHaveCount(3);
    const links = published.locator("a");
    expect(await links.evaluateAll((els) => els.map((a) => a.getAttribute("href")))).toEqual([
      `/${lang}/drops/portfolio`,
      `/${lang}/drops/anderp`,
      `/${lang}/drops/nexus-soft`,
    ]);
    for (const link of await links.all()) await expect(link).toHaveAttribute("data-cursor", "viewDrop");
    // The card itself carries no cursor label: the link inside does.
    for (const card of await published.all()) expect(await card.getAttribute("data-cursor")).toBeNull();
  });
}

test("the menu shows the checking status", async ({ page }) => {
  await page.route("**/status", () => {}); // never fulfil: stays in checking
  await page.goto("/es");
  await openMenu(page);
  await expect(page.locator("[data-menu-panel] [data-status-dot]")).toBeVisible();
  await expect(page.locator("[data-menu-panel] [data-status-foot]")).toHaveText("VERIFICANDO SISTEMAS…");
});

test("CV links resolve to a PDF in both locales", async ({ page, request }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}`);
    const href = await page.locator('[data-cursor="cv"]').first().getAttribute("href");
    expect(href).toBe(`/cv/BM_CV_${lang.toUpperCase()}.pdf`);
    const r = await request.get(href!);
    expect(r.status()).toBe(200);
    expect(r.headers()["content-type"]).toContain("application/pdf");
  }
});

test("footer links to the API docs", async ({ page }) => {
  await page.goto("/en");
  const link = page.locator("footer").getByRole("link", { name: /See this portfolio's API/ });
  await expect(link).toHaveAttribute("href", /\/docs$/);
});

test("no serious accessibility violations", async ({ page }) => {
  await page.goto("/en");
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact!))).toEqual([]);
});

test("keyboard reaches the menu, CV and contact links with visible focus", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveCSS("outline-color", "rgb(47, 84, 255)");

  const reached = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      return {
        inNav: !!el.closest("header"),
        inContact: !!el.closest("#contact"),
        cursor: el.dataset.cursor ?? "",
        outline: getComputedStyle(el).outlineColor,
      };
    });
    if (info) {
      expect(info.outline).toBe("rgb(47, 84, 255)");
      if (info.inNav) reached.add("nav");
      if (info.cursor === "cv") reached.add("cv");
      if (info.inContact) reached.add("contact");
    }
    if (reached.size === 3) break;
    await page.keyboard.press("Tab");
  }
  expect([...reached].sort()).toEqual(["contact", "cv", "nav"]);
});

test("@mobile: no horizontal overflow and all sections visible", async ({ page }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}`);
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toBeVisible();
  }
});

test("@mobile: holds up at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/es");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  // The role line, then the buttons, then the name, all inside the width (once the buttons have come in).
  await expect(page.locator("[data-hero-cta]")).toHaveCSS("transform", /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
  const tag = (await page.locator("[data-hero-tag]").boundingBox())!;
  const cta = (await page.locator("[data-hero-cta]").boundingBox())!;
  const h1 = (await page.locator("h1").boundingBox())!;
  expect(cta.y).toBeGreaterThanOrEqual(tag.y + tag.height);
  expect(h1.y).toBeGreaterThanOrEqual(cta.y + cta.height);
  expect(cta.x + cta.width).toBeLessThanOrEqual(375);
});

const tracks = (page: Page) => page.locator("#material [data-material-track]");

test("material is two tapes of technologies, never how long", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await expect(page.locator("[data-material-tape]")).toHaveCount(2);
  await expect(page.locator("[data-material-item]")).toHaveCount(12);
  const first = page.locator("[data-material-item]").first();
  await expect(first).toContainText("TypeScript");
  await expect(first.locator("[data-material-usage]")).toHaveCount(2);
  await expect(first.locator('[data-material-usage="work"]')).toBeVisible();
  await expect(tracks(page).nth(1)).toHaveCSS("animation-direction", "reverse");
  for (const i of [0, 1]) {
    const track = (await tracks(page).nth(i).evaluate((el) => el.scrollWidth))!;
    const tape = (await page.locator("[data-material-tape]").nth(i).boundingBox())!;
    // Animation and drag can each shift it by up to one list: half the track must still cover the tape.
    expect(track * 0.5).toBeGreaterThanOrEqual(tape.width);
  }
  // Out of view the tapes hold still; once on screen they run.
  const tape = page.locator("[data-material-tape]").first();
  await expect(tape).toHaveAttribute("data-offscreen", "");
  await tape.scrollIntoViewIfNeeded();
  await expect(tape).not.toHaveAttribute("data-offscreen");
  const at = () => tracks(page).first().evaluate((el) => getComputedStyle(el).transform);
  const before = await at();
  await page.waitForTimeout(500);
  expect(await at()).not.toBe(before);
  await expect(page.locator("#material")).not.toContainText(/\bYRS?\b|\d+\s*years?/i);
});

test("hovering a tape pauses it", async ({ page }) => {
  await page.goto("/en");
  await page.locator("[data-material-tape]").first().hover();
  await expect(tracks(page).first()).toHaveCSS("animation-play-state", "paused");
});

test("dragging a tape moves it with the mouse", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  const tape = page.locator("[data-material-tape]").first();
  await tape.scrollIntoViewIfNeeded();
  const box = (await tape.boundingBox())!;
  const y = box.y + box.height / 2;
  // Hovering stops the tape, so the tile only moves with the drag.
  await page.mouse.move(box.x + 900, y);
  await expect(tracks(page).first()).toHaveCSS("animation-play-state", "paused");
  const tile = page.locator("[data-material-item]").first();
  const before = (await tile.boundingBox())!.x;
  await page.mouse.down();
  await page.mouse.move(box.x + 800, y, { steps: 5 });
  await page.mouse.move(box.x + 700, y, { steps: 5 });
  await expect(tape).toHaveAttribute("data-dragging", "true");
  await page.mouse.up();
  await expect(tape).not.toHaveAttribute("data-dragging", "true");
  const after = (await tile.boundingBox())!.x;
  // Left of the start the tile moves with the pointer; past it the loop wraps by one list.
  const list = await page.locator("#material [data-material-tape] ul").first().evaluate((el) => (el as HTMLElement).offsetWidth);
  const moved = after - before;
  expect(Math.min(Math.abs(moved + 200), Math.abs(moved + 200 + list), Math.abs(moved + 200 - list))).toBeLessThan(4);
});

test("material has no pause button", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("#material").getByRole("button")).toHaveCount(0);
});

test("material fits a phone and reads in Spanish", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/es");
  const first = page.locator("[data-material-item]").first();
  await expect(first.locator('[data-material-usage="work"]')).toHaveText("DESARROLLO REAL");
  await expect(first.locator('[data-material-usage="projects"]')).toHaveText("PROYECTOS PROPIOS");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("material tiles sit still in a grid with reduced motion @reduced", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  for (const i of [0, 1]) await expect(tracks(page).nth(i)).toHaveCSS("animation-name", "none");
  await expect(page.locator('#material ul[aria-hidden="true"]').first()).toBeHidden();
  const section = (await page.locator("#material").boundingBox())!;
  for (const item of await page.locator("[data-material-item]").all()) {
    const box = (await item.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(section.x);
    expect(box.x + box.width).toBeLessThanOrEqual(section.x + section.width);
  }
});

test("material tiles pair up on a phone with reduced motion @reduced", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/es");
  const items = page.locator("[data-material-item]");
  const [a, b] = [(await items.nth(0).boundingBox())!, (await items.nth(1).boundingBox())!];
  expect(Math.abs(a.y - b.y)).toBeLessThan(2);
  expect(b.x + b.width).toBeLessThanOrEqual(375);
});

test("contact card shows readable links and copies the email", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en");
  const card = page.locator("[data-contact-card]");
  await card.scrollIntoViewIfNeeded();
  const profile = getProfile("en");
  await expect(card.locator('a[href^="https://www.linkedin.com"], a[href^="https://linkedin.com"]')).toHaveText(new RegExp(linkLabel(profile.links.linkedin)));
  await expect(card.locator('a[href^="https://github.com"]')).toHaveText(new RegExp(linkLabel(profile.links.github)));
  await expect(card).not.toContainText("%");
  await expect(card).not.toContainText("https://");
  await card.getByRole("button", { name: /copy/i }).click();
  await expect(card.getByRole("button", { name: /copy/i })).toContainText("COPIED");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(profile.email);
});

test("the contact terminal fits a phone without horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/es");
  const form = page.locator("#contact-form-slot form");
  await form.scrollIntoViewIfNeeded();
  expect((await form.boundingBox())!.width).toBeLessThanOrEqual(320);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("coming-soon and one-word names fit their cards too @fixtures", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 }); // the plain list: every card at rest
  await page.goto("/en");
  const cards = page.locator("[data-drop]");
  await expect(cards).toHaveCount(4);
  for (const card of await cards.all()) {
    await expect(card.locator("h3[data-fit]")).toHaveCount(1);
    const { fill, spills, wd } = await card.evaluate((article) => {
      const box = article.querySelector<HTMLElement>("[data-rows]")!.getBoundingClientRect();
      const a = article.getBoundingClientRect();
      const rows = [...article.querySelectorAll<HTMLElement>("[data-row]")].map((r) => r.getBoundingClientRect());
      const wd = [...article.querySelectorAll<HTMLElement>("[data-row]")].map((r) => Number(r.style.getPropertyValue("--wd")));
      return { fill: rows.map((r) => r.width / box.width), wd, spills: rows.some((r) => r.right > a.right + 0.5) };
    });
    expect(spills).toBe(false);
    // Each row runs edge to edge, unless it is already as wide as Anybody goes.
    fill.forEach((f, i) => {
      expect(f).toBeLessThanOrEqual(1.001);
      if (wd[i] < 150) expect(f).toBeGreaterThan(0.95);
    });
  }
});
