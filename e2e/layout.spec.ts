import { expect, test } from "@playwright/test";
import { controlsBottom, goViaMenu, menuButton, menuLinks, menuPanel, openMenu } from "./menu";

// ---------- Menu ----------

test("the menu controls stay at the top right after scrolling on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await page.evaluate(() => window.scrollTo(0, 4000));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(3000);
  await expect(menuButton(page)).toBeInViewport({ ratio: 1 });
  const box = (await menuButton(page).boundingBox())!;
  expect(box.y).toBeLessThan(30);
  expect(box.x + box.width).toBeGreaterThan(1920 - 80);
  // ES/EN sit beside the button from 768px up.
  await expect(page.locator("header").getByRole("link", { name: "ES", exact: true }).first()).toBeVisible();
});

test("the menu stays reachable on phones @mobile", async ({ page }) => {
  await page.goto("/en");
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await expect(menuButton(page)).toBeInViewport({ ratio: 1 });
  await openMenu(page);
  await expect(menuLinks(page)).toHaveCount(3);
  // On phones the language links live in the panel.
  await expect(menuPanel(page).getByRole("link", { name: "ES", exact: true })).toBeVisible();
});

test("MENÚ opens a panel with the section links; Escape closes it and returns focus", async ({ page }) => {
  await page.goto("/es");
  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
  await expect(menuPanel(page)).toBeHidden();
  await menuButton(page).click();
  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
  await expect(menuButton(page)).toContainText("Cerrar");
  await expect(menuPanel(page)).toBeVisible();
  await expect(menuLinks(page)).toHaveText(["Trabajo", "Sobre mí", "Contacto"]);
  await expect(menuLinks(page).first()).toBeFocused();
  // The page behind is inert while the panel is open (main sits inside the page-transition wrapper).
  const mainInert = () => page.locator("main").evaluate((el) => !!el.closest("[inert]"));
  expect(await mainInert()).toBe(true);
  await page.keyboard.press("Escape");
  await expect(menuPanel(page)).toBeHidden();
  await expect(menuButton(page)).toBeFocused();
  expect(await mainInert()).toBe(false);
});

test("the menu marks the section in view, and none over the hero", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await expect(menuPanel(page).locator("a[aria-current='location']")).toHaveCount(0);
  await goViaMenu(page, "#about");
  // Let the anchor scroll finish: opening the menu holds the page still wherever it is.
  await expect
    .poll(async () => page.locator("#about").evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(120);
  await page.waitForTimeout(300);
  await openMenu(page);
  const about = menuLinks(page).filter({ hasText: "About" });
  await expect(about).toHaveAttribute("aria-current", "location");
  await expect(menuPanel(page).locator("a[aria-current='location']")).toHaveCount(1);
  expect(await about.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(194, 167, 211)");
  expect(await menuLinks(page).filter({ hasText: "Contact" }).evaluate((el) => getComputedStyle(el).color)).toBe(
    "rgb(241, 235, 245)",
  );
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(menuPanel(page).locator("a[aria-current='location']")).toHaveCount(0);
});

test("the menu poster shows a note per section and the live cloud", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/es");
  await openMenu(page);
  await expect(menuPanel(page).locator("canvas[data-stars]")).toBeVisible();
  await expect(menuPanel(page)).toContainText("Portafolio + API · andERP · Nexus Soft");
  await expect(menuPanel(page)).toContainText("bayrol.dev@gmail.com");
  await expect(page.locator("html")).toHaveAttribute("data-menu-open", "");
  await page.keyboard.press("Escape");
  await expect(page.locator("html")).not.toHaveAttribute("data-menu-open");
  await expect(menuPanel(page).locator("canvas[data-stars]")).toHaveCount(0);
});

test("keyboard focus on a menu word outlines the others", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/es");
  await openMenu(page);
  await expect(menuLinks(page).first()).toBeFocused();
  const color = (n: number) => menuLinks(page).nth(n).evaluate((el) => getComputedStyle(el).color);
  // Opened with the mouse, the poster rests with every word solid, though the first link holds the focus.
  await page.mouse.move(0, page.viewportSize()!.height - 1);
  await page.waitForTimeout(300);
  expect(await color(1)).toBe("rgb(241, 235, 245)");
  // The next stop is the first drop in TRABAJO's note: TRABAJO stays chosen and the other words step back.
  await page.keyboard.press("Tab");
  await expect(menuPanel(page).locator("nav li > span a").first()).toBeFocused();
  await expect.poll(() => color(1)).toBe("rgba(0, 0, 0, 0)");
  expect(await color(0)).not.toBe("rgba(0, 0, 0, 0)");
  // Past the three drops, SOBRE MÍ.
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  await expect(menuLinks(page).nth(1)).toBeFocused();
  await expect.poll(() => color(0)).toBe("rgba(0, 0, 0, 0)");
  expect(await color(1)).not.toBe("rgba(0, 0, 0, 0)");
});

test("pointing at a drop in the menu lights up TRABAJO and the drop link opens its page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es");
  await openMenu(page);
  const drop = menuPanel(page).getByRole("link", { name: "andERP" });
  await expect(drop).toHaveAttribute("href", "/es/drops/anderp");
  const color = (n: number) => menuLinks(page).nth(n).evaluate((el) => getComputedStyle(el).color);
  await drop.hover();
  await expect.poll(() => color(1)).toBe("rgba(0, 0, 0, 0)");
  expect(await color(0)).toBe("rgb(241, 235, 245)");
  await drop.click();
  await expect(page).toHaveURL(/\/es\/drops\/anderp$/);
});

test("the about and contact notes light up their words too", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es");
  await openMenu(page);
  const color = (n: number) => menuLinks(page).nth(n).evaluate((el) => getComputedStyle(el).color);
  const about = menuPanel(page).locator('nav li > span a[href="#about"]');
  await expect(about).toHaveAttribute("tabindex", "-1");
  await about.hover();
  await expect.poll(() => color(0)).toBe("rgba(0, 0, 0, 0)");
  expect(await color(1)).toBe("rgb(241, 235, 245)");
  const email = menuPanel(page).getByRole("link", { name: "bayrol.dev@gmail.com" });
  await expect(email).toHaveAttribute("href", "mailto:bayrol.dev@gmail.com");
  await email.hover();
  await expect.poll(() => color(1)).toBe("rgba(0, 0, 0, 0)");
  expect(await color(2)).toBe("rgb(241, 235, 245)");
});

test("the menu poster speaks English on /en", async ({ page }) => {
  await page.goto("/en");
  await openMenu(page);
  await expect(menuPanel(page)).toContainText("who is behind the API");
});

for (const [width, height] of [
  [1024, 768],
  [1280, 720],
  [800, 1100],
]) {
  test(`the menu notes clear the top controls and each other at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/es");
    await openMenu(page);
    await page.waitForTimeout(900); // the entrance
    const boxes = await page.evaluate(() => {
      const r = (el: Element) => el.getBoundingClientRect();
      const visible = (el: Element) => getComputedStyle(el).display !== "none";
      const bar = r(document.querySelector("[data-menu-button]")!.parentElement!);
      const notes = [...document.querySelectorAll("[data-menu-panel] nav li > span")].map(r);
      const blocks = [...document.querySelectorAll("[data-menu-panel] > p")].filter(visible).map(r);
      return { bar, notes, blocks };
    });
    type B = { left: number; right: number; top: number; bottom: number };
    const hit = (a: B, b: B) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    for (const n of boxes.notes) {
      expect(hit(n, boxes.bar)).toBe(false);
      for (const b of boxes.blocks) expect(hit(n, b)).toBe(false);
    }
    // Wherever a note lands on the cloud, it keeps a solid ground (AA over the bright core).
    const grounds = await menuPanel(page)
      .locator("nav li > span")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor));
    for (const g of grounds) expect(g).toBe("rgb(17, 1, 12)");
  });
}

test("the menu words fit the screen on phones @mobile", async ({ page }) => {
  await page.goto("/es");
  await openMenu(page);
  const width = page.viewportSize()!.width;
  for (const link of await menuLinks(page).all()) {
    const box = (await link.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(width);
  }
  // The vertical strip is in the markup but hidden on phones.
  const strip = menuPanel(page).getByText("EDICIÓN 2026", { exact: true });
  await expect(strip).toHaveCount(1);
  await expect(strip).toBeHidden();
});

test("section headings land below the menu controls", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await goViaMenu(page, "#about");
  const bottom = await controlsBottom(page);
  await expect
    .poll(async () => (await page.getByRole("heading", { level: 2, name: "03 ABOUT" }).boundingBox())!.y, { timeout: 5000 })
    .toBeGreaterThanOrEqual(bottom);
  await expect(page.getByRole("heading", { level: 2, name: "03 ABOUT" })).toBeInViewport({ ratio: 1 });
});

test("the docked drops bar shares the menu controls' row without touching them, and the stack starts below", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-drops])")).toHaveCount(1);
  await goViaMenu(page, "#work");
  await expect
    .poll(async () => page.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(4);
  const heading = (await page.getByRole("heading", { level: 2, name: "01 DROPS" }).boundingBox())!;
  const index = (await page.locator("[data-drop-index]").last().boundingBox())!;
  const lang = (await page.locator("header").getByRole("link", { name: "ES", exact: true }).first().boundingBox())!;
  expect(heading.y).toBeGreaterThanOrEqual(0);
  expect(heading.x + heading.width).toBeLessThan(index.x);
  expect(index.x + index.width).toBeLessThan(lang.x);
  expect((await page.locator("[data-drop]").first().boundingBox())!.y).toBeGreaterThan(await controlsBottom(page));
});

// ---------- Footer ----------

test("the footer closes the page: END. wordmark, profile links, API docs and back to top", async ({ page }) => {
  await page.goto("/en");
  const footer = page.getByRole("contentinfo");
  await footer.scrollIntoViewIfNeeded();
  await expect(footer.locator("[data-footer-mark]")).toHaveText("END.");
  await expect(footer.locator("[data-footer-mark]")).toBeVisible();
  await expect(footer.locator('a[href^="mailto:"]')).toHaveCount(1);
  await expect(footer.locator('a[href="/cv/BM_CV_EN.pdf"]')).toHaveCount(1);
  await expect(footer.locator('a[href*="github.com"]')).toHaveCount(1);
  await expect(footer.locator('a[href*="linkedin.com"]')).toHaveCount(1);
  const api = footer.getByRole("link", { name: /See this portfolio's API/ });
  await expect(api).toHaveAttribute("href", /\/docs$/);
  await expect(api).toContainText("API · /docs");
  // One API link, no duplicated label.
  await expect(footer.locator('a[href$="/docs"]')).toHaveCount(1);
  // The dictionary sentence only completes the link's accessible name (visually hidden), it is not a second label.
  await expect(footer.getByText(/See this portfolio's API/)).toHaveCount(1);
  expect(await api.evaluate((el) => el.firstChild?.textContent)).toBe("API · /docs");

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await footer.getByRole("link", { name: /Back to top/ }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(2);
});

test("back to top also works without Lenis @reduced", async ({ page }) => {
  await page.goto("/es");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  await page.getByRole("contentinfo").getByRole("link", { name: /Volver arriba/ }).click();
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeLessThan(2);
});

// ---------- 404 ----------

for (const [lang, home] of [
  ["en", "Back to home"],
  ["es", "Volver al inicio"],
] as const) {
  test(`${lang}: the 404 has the menu, the footer and the API-style error body`, async ({ page }) => {
    const path = `/${lang}/drops/does-not-exist`;
    const r = await page.goto(path);
    expect(r?.status()).toBe(404);
    await expect(menuButton(page)).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeAttached();
    await expect(page.getByRole("contentinfo").locator("[data-footer-mark]")).toHaveText("END.");
    // Off the home page the section links go back to the locale's home, and none is current.
    expect(await menuLinks(page).evaluateAll((els) => els.map((a) => a.getAttribute("href")))).toEqual([
      `/${lang}#work`,
      `/${lang}#about`,
      `/${lang}#contact`,
    ]);
    await expect(menuPanel(page).locator("a[aria-current='location']")).toHaveCount(0);
    const json = page.locator("[data-error-json]");
    await expect(json).toContainText('"statusCode": 404');
    await expect(json).toContainText(`"path": "${path}"`);
    await expect(json).toContainText(/"timestamp": "\d{4}-\d\d-\d\dT/);
    await expect(page.getByText(`curl -i ${path}`)).toBeVisible();
    await expect(page.getByRole("link", { name: home })).toHaveAttribute("href", `/${lang}`);
    await expect(page.locator(`main a[href="/${lang}#work"]`)).toBeVisible();
    await expect(page.locator(`main a[href="/${lang}#contact"]`)).toBeVisible();
  });
}

test("the 404 is a two-column composition on wide screens", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en/drops/does-not-exist");
  const label = (await page.getByText("ERROR 404 · PAGE NOT FOUND").boundingBox())!;
  const card = (await page.locator("[data-error-card]").boundingBox())!;
  expect(label.y).toBeGreaterThan(await controlsBottom(page));
  expect(card.x).toBeGreaterThan(label.x + 1920 * 0.3);
  expect(await page.locator("[data-error-code]").evaluate((el) => getComputedStyle(el).webkitTextStrokeColor)).toBe(
    "rgb(201, 160, 138)",
  );
});

test("an unknown path also gets the menu and footer", async ({ page }) => {
  const r = await page.goto("/en/nope");
  expect(r?.status()).toBe(404);
  await expect(menuButton(page)).toBeVisible();
  await expect(page.locator("[data-error-json]")).toContainText('"path": "/en/nope"');
});

// ---------- Case study ----------

test("case study: back link clears the menu controls and the spec card carries the drop's facts @fixtures", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en/drops/fixture-drop");
  const back = (await page.getByRole("link", { name: /All drops/ }).boundingBox())!;
  expect(back.y).toBeGreaterThanOrEqual(await controlsBottom(page));

  const spec = page.locator("[data-spec-card]");
  await expect(spec).toContainText("DROP 04");
  await expect(spec).toContainText("-63%");
  for (const t of ["NestJS", "PostgreSQL", "Redis"]) await expect(spec).toContainText(t);
  await expect(spec.getByRole("link", { name: /Repository/ })).toHaveAttribute("href", "https://github.com/example/fixture-drop");
  await expect(spec.getByRole("link", { name: /Live demo/ })).toHaveAttribute("href", "https://example.com/fixture-drop");
  // Two columns: title left, spec card right.
  const title = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  const card = (await spec.boundingBox())!;
  expect(card.x).toBeGreaterThan(title.x + 1920 * 0.4);
});

test("case study: the TOC lists the sections and follows the one in view @fixtures", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en/drops/fixture-drop");
  const toc = page.getByRole("navigation", { name: "On this page" });
  const names = ["Problem", "Architecture", "Decisions & trade-offs", "Results", "Stack", "Links"];
  expect(await toc.getByRole("link").allTextContents()).toEqual(names);
  expect(await toc.getByRole("link").evaluateAll((els) => els.map((a) => a.getAttribute("href")))).toEqual([
    "#problem",
    "#architecture",
    "#decisions-trade-offs",
    "#results",
    "#stack",
    "#links",
  ]);

  for (const name of ["Results", "Architecture"]) {
    await toc.getByRole("link", { name, exact: true }).click();
    const heading = page.getByRole("heading", { level: 2, name, exact: true });
    const bottom = await controlsBottom(page);
    await expect
      .poll(async () => (await heading.boundingBox())!.y, { timeout: 5000 })
      .toBeGreaterThanOrEqual(bottom);
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect(toc.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "location");
    await expect(toc.locator("[aria-current]")).toHaveCount(1);
  }
  // The TOC stays on screen while reading (sticky), clear of the menu controls.
  const tocBox = (await toc.boundingBox())!;
  expect(tocBox.y).toBeGreaterThanOrEqual(await controlsBottom(page));
});
