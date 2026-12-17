import AxeBuilder from "@axe-core/playwright";
import { type Page, expect, test } from "@playwright/test";
import { menuButton, menuPanel, openMenu } from "./menu";
import { getProfile } from "@/content/read";
import { linkLabel } from "@/lib/link-label";
import { mockStatus } from "./mock-status";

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
    await expect(page.locator("#about [data-project]")).toHaveCount(0);
    // The job block sits above the personal projects: one row per area, each a link to the area's page.
    await expect(page.locator("#about #experience [data-group]")).toHaveCount(2);
    await expect(page.locator(`#about #experience a[href="/${lang}/work/identity"]`)).toHaveCount(1);
    await expect(page.locator(`#about #experience a[href="/${lang}/work/erp"]`)).toHaveCount(1);
    await expect(page.locator("#contact #contact-form-slot")).toBeAttached();
  });
}

const NAV = {
  es: ["Trabajo", "Sobre mí", "Contacto"],
  en: ["Work", "About", "Contact"],
};

for (const lang of ["es", "en"] as const) {
  test(`${lang}: menu links map to the right sections`, async ({ page }) => {
    await page.goto(`/${lang}`);
    const links = page.locator('[data-menu-panel] nav li > a[href^="#"]');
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
  // The hero's role line and buttons fade in on load: let the entrance finish, or axe reads their colour half way.
  await page.waitForFunction(() =>
    document
      .querySelector("[data-hero]")!
      .getAnimations({ subtree: true })
      .every((a) => a.playState !== "running"),
  );
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact!))).toEqual([]);
});

test("keyboard reaches the menu, CV and contact links with visible focus", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveCSS("outline-color", "rgb(160, 116, 185)");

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
      expect(info.outline).toBe("rgb(160, 116, 185)");
      if (info.inNav) reached.add("nav");
      if (info.cursor === "cv") reached.add("cv");
      if (info.inContact) reached.add("contact");
    }
    if (reached.size === 3) break;
    await page.keyboard.press("Tab");
  }
  expect([...reached].sort()).toEqual(["contact", "cv", "nav"]);
});

test("keyboard focus on a hero button survives the drops being pinned", async ({ page }) => {
  await page.goto("/en");
  // Tab straight to the CV button (no waiting for hydration): the drops pin is set up while it holds focus.
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.cursor === "cv")) break;
  }
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(0);
  await expect(page.locator(".pin-spacer:has([data-drops])")).toHaveCount(1);
  expect(await page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.cursor)).toBe("cv");
});

test("keyboard focus on the first drop survives the switch to the story stack", async ({ page }) => {
  // Keep the server-rendered link of the first card: once motion turns full, the stack must keep that same node.
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      (window as unknown as { __firstDrop: Element | null }).__firstDrop = document.querySelector("#work [data-drop] a");
    });
  });
  await page.goto("/en");
  // Tab straight there (no waiting for hydration), like a keyboard user landing on the page.
  for (let i = 0; i < 30; i++) {
    await page.keyboard.press("Tab");
    if (await page.evaluate(() => !!document.activeElement?.closest("#work [data-drop]"))) break;
  }
  await expect(page.locator("#work")).toHaveAttribute("data-stack", "");
  const state = await page.evaluate(() => {
    const first = (window as unknown as { __firstDrop: Element | null }).__firstDrop;
    return {
      kept: !!first && first.isConnected,
      focused: !!first && document.activeElement === first,
      outline: first ? getComputedStyle(first).outlineColor : "",
    };
  });
  expect(state).toEqual({ kept: true, focused: true, outline: "rgb(160, 116, 185)" });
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
  await expect(page.locator("[data-material-item]")).toHaveCount(9);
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
  // The pinned section above the tapes changes their position when the page hydrates.
  await expect(page.locator(".pin-spacer:has([data-drops])")).toHaveCount(1);
  const tape = page.locator("[data-material-tape]").first();
  await tape.scrollIntoViewIfNeeded();
  const box = (await tape.boundingBox())!;
  const y = box.y + box.height / 2;
  await expect(tape).not.toHaveAttribute("data-offscreen");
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

for (const api of ["online", "offline"] as const) {
  test(`the contact section fits a phone with the API ${api}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await mockStatus(page, api);
    await page.goto("/es");
    const form = page.locator("#contact-form-slot form");
    await expect(form).toHaveAttribute("data-state", api === "online" ? "idle" : "unavailable");
    await form.scrollIntoViewIfNeeded();
    expect((await form.boundingBox())!.width).toBeLessThanOrEqual(320);
    const word = (await page.locator("[data-contact-word] [data-letters]").boundingBox())!;
    expect(word.x + word.width).toBeLessThanOrEqual(320);
    // The section clips what spills, so check the block's own children stay inside it.
    const spills = await form.evaluate((f) => {
      const right = f.getBoundingClientRect().right;
      return [...f.querySelectorAll("*")].filter((el) => el.getBoundingClientRect().right > right + 1).length;
    });
    expect(spills).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  });
}

// 1366×640 and 1280×720: the viewports a 1366×768 laptop and a 1280×800 one leave under the browser's bars.
for (const [w, h, api] of [
  [1440, 900, "online"], [1440, 900, "offline"],
  [1024, 768, "online"], [1024, 768, "offline"],
  [1366, 640, "online"], [1366, 640, "offline"],
  [1280, 720, "online"], [1280, 720, "offline"],
] as const) {
  test(`contact is one screen at ${w}×${h} with the API ${api} and channel values stay on one line`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await mockStatus(page, api);
    await page.goto("/es");
    await expect(page.locator("#contact-form-slot [data-api-state]")).toHaveAttribute("data-api-state", api);
    await expect(page.locator("#contact-form-slot form")).toHaveAttribute("data-state", api === "online" ? "idle" : "unavailable");
    const section = page.locator("#contact");
    await section.scrollIntoViewIfNeeded();
    await expect(page.locator("[data-contact-word][data-fit]")).toHaveCount(1);
    expect((await section.boundingBox())!.height).toBeLessThanOrEqual(h + 1);
    const word = (await page.locator("[data-contact-word] [data-letters]").boundingBox())!;
    expect(word.x + word.width).toBeLessThanOrEqual(w);
    const values = page.locator("[data-contact-value]");
    await expect(values).toHaveCount(4);
    for (const v of await values.all()) expect(await v.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  });
}

test("coming-soon and one-word names fit their cards too @fixtures", async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 900 }); // the plain list: every card at rest
  await page.goto("/en");
  await page.locator("#work-title").scrollIntoViewIfNeeded();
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

test("the form block rises 30% of the word's size over it, even on a wide screen", async ({ page }) => {
  await page.setViewportSize({ width: 2560, height: 900 });
  await page.goto("/es");
  await page.locator("#contact").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-contact-word][data-fit]")).toHaveCount(1);
  const { fs, margin } = await page.evaluate(() => ({
    fs: parseFloat(document.querySelector<HTMLElement>("[data-contact-word]")!.style.getPropertyValue("--fs")),
    margin: parseFloat(getComputedStyle(document.getElementById("contact-form-slot")!).marginTop),
  }));
  expect(Math.abs(margin + fs * 0.3)).toBeLessThan(1);
});

test("the word follows a height-only resize of the window", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es");
  const word = page.locator("[data-contact-word][data-fit]");
  await word.scrollIntoViewIfNeeded();
  await page.setViewportSize({ width: 1440, height: 600 });
  await expect
    .poll(async () => parseFloat(await word.evaluate((h: HTMLElement) => h.style.getPropertyValue("--fs"))))
    .toBeLessThanOrEqual(600 * 0.39 + 1);
});

test("a contact field on the accent block shows a white ring while it has focus", async ({ page }) => {
  await mockStatus(page, "online");
  await page.goto("/es");
  const name = page.locator("#contact-form-slot input[autocomplete=name]");
  await name.scrollIntoViewIfNeeded();
  await expect(name).toBeEnabled();
  const ring = () => name.evaluate((el) => {
    const c = getComputedStyle(el);
    return { style: c.outlineStyle, width: parseFloat(c.outlineWidth), color: c.outlineColor };
  });
  expect((await ring()).style).toBe("none");
  await name.focus();
  expect(await ring()).toEqual({ style: "solid", width: 2, color: "rgb(255, 255, 255)" });
});

test("the language switch keeps the section in view, and the hero stays the hero", async ({ page }) => {
  await page.goto("/en");
  const toEs = () => page.getByRole("list", { name: "Language" }).first().getByRole("link", { name: "ES" });
  await toEs().click();
  await expect(page).toHaveURL(/\/es$/);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await page.goto("/en");
  await page.locator("#about").evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY));
  await page.waitForTimeout(800);
  await toEs().click();
  await expect(page).toHaveURL(/\/es#about$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  // The drops' pin-spacer grows after the first scroll to the anchor; the page must land on About again.
  await expect(async () => {
    const top = await page.locator("#about").evaluate((el) => el.getBoundingClientRect().top);
    expect(Math.abs(top)).toBeLessThan(120);
  }).toPass();
});

for (const project of ["", " @mobile"]) {
  test(`the language switch keeps the menu open and the section in view under it${project}`, async ({ page }) => {
    await page.goto("/en");
    const about = page.locator("#about");
    await expect(async () => {
      await about.evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY));
      expect(Math.abs(await about.evaluate((el) => el.getBoundingClientRect().top))).toBeLessThan(2);
    }).toPass();
    await openMenu(page);
    await page.getByRole("list", { name: "Language" }).getByRole("link", { name: "ES" }).click();
    await expect(page).toHaveURL(/\/es#about$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
    await expect(menuPanel(page)).toBeVisible();
    await menuButton(page).click();
    await expect(menuPanel(page)).toBeHidden();
    await expect(async () => {
      const top = await about.evaluate((el) => el.getBoundingClientRect().top);
      expect(Math.abs(top)).toBeLessThan(120);
    }).toPass();
  });

  test(`the language switch keeps the menu open on a drop's page${project}`, async ({ page }) => {
    await page.goto("/en/drops/portfolio");
    await openMenu(page);
    await page.getByRole("list", { name: "Language" }).getByRole("link", { name: "ES" }).click();
    await expect(page).toHaveURL(/\/es\/drops\/portfolio$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
    await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
    await expect(menuPanel(page)).toBeVisible();
    // Only once: a later visit opens with the menu closed.
    await page.reload();
    await expect(menuPanel(page)).toBeHidden();
  });
}

test("a modified click on the language switch does not leave the menu to open by itself later", async ({ page }) => {
  await page.goto("/en");
  await openMenu(page);
  await page.getByRole("list", { name: "Language" }).getByRole("link", { name: "ES" }).click({ modifiers: ["ControlOrMeta"] });
  await page.keyboard.press("Escape");
  await expect(menuPanel(page)).toBeHidden();
  await page.goto("/en/drops/portfolio");
  // Read the menu once the page is hydrated: before that it is closed whatever the flag says.
  await page.waitForFunction(() => !document.querySelector("astro-island[ssr]"));
  await page.waitForTimeout(300);
  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
});

test("a malformed hash does not break the drops stack", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/en#%E0");
  await expect(page.locator(".pin-spacer:has([data-drops])")).toHaveCount(1);
  expect(errors).toEqual([]);
});
