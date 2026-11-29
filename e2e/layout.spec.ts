import { expect, test, type Page } from "@playwright/test";

const banner = (page: Page) => page.getByRole("banner");
const navLinks = (page: Page) => banner(page).getByRole("navigation").getByRole("list").first().getByRole("link");

// ---------- Nav ----------

test("the nav stays fixed at the top after scrolling on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await page.evaluate(() => window.scrollTo(0, 4000));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(3000);
  const box = (await banner(page).boundingBox())!;
  expect(Math.abs(box.y)).toBeLessThan(1);
  expect(box.width).toBe(1920);
  await expect(banner(page)).toBeInViewport({ ratio: 1 });
  expect(await banner(page).evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
});

test("the nav scrolls away with the page on phones @mobile", async ({ page }) => {
  await page.goto("/en");
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(1000);
  const box = (await banner(page).boundingBox())!;
  expect(box.y + box.height).toBeLessThan(0);
});

test("the nav marks the section in view, and none over the hero", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await expect(banner(page).locator("a[aria-current='location']")).toHaveCount(0);
  await page.locator('header nav a[href="#changelog"]').click();
  const experience = navLinks(page).filter({ hasText: "Experience" });
  await expect(experience).toHaveAttribute("aria-current", "location");
  await expect(banner(page).locator("a[aria-current='location']")).toHaveCount(1);
  expect(await experience.evaluate((el) => getComputedStyle(el).color)).toBe("rgb(237, 237, 240)");
  expect(await navLinks(page).filter({ hasText: "About" }).evaluate((el) => getComputedStyle(el).color)).toBe(
    "rgb(154, 154, 160)",
  );

  // Let Lenis finish the anchor scroll (it would carry on past a scroll issued mid-flight), then go back up.
  const nav = (await banner(page).boundingBox())!;
  await expect
    .poll(() => page.locator("#changelog").evaluate((el) => Math.round(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBe(Math.round(nav.y + nav.height));
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(banner(page).locator("a[aria-current='location']")).toHaveCount(0);
});

test("section headings land below the fixed nav", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.locator('header nav a[href="#about"]').click();
  const nav = (await banner(page).boundingBox())!;
  await expect
    .poll(async () => (await page.getByRole("heading", { level: 2, name: "04 ABOUT" }).boundingBox())!.y, { timeout: 5000 })
    .toBeGreaterThanOrEqual(nav.y + nav.height);
  await expect(page.getByRole("heading", { level: 2, name: "04 ABOUT" })).toBeInViewport({ ratio: 1 });
});

test("the pinned drops heading clears the fixed nav", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-drops])")).toHaveCount(1);
  await page.locator('header nav a[href="#work"]').click();
  await expect
    .poll(async () => page.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(4);
  const nav = (await banner(page).boundingBox())!;
  const heading = (await page.getByRole("heading", { level: 2, name: "01 DROPS" }).boundingBox())!;
  expect(heading.y).toBeGreaterThan(nav.y + nav.height);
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
  test(`${lang}: the 404 has the nav, the footer and the API-style error body`, async ({ page }) => {
    const path = `/${lang}/drops/does-not-exist`;
    const r = await page.goto(path);
    expect(r?.status()).toBe(404);
    await expect(banner(page)).toBeVisible();
    await expect(page.getByRole("contentinfo")).toBeAttached();
    await expect(page.getByRole("contentinfo").locator("[data-footer-mark]")).toHaveText("END.");
    // Off the home page the section links go back to the locale's home, and none is current.
    expect(await navLinks(page).evaluateAll((els) => els.map((a) => a.getAttribute("href")))).toEqual([
      `/${lang}#work`,
      `/${lang}#changelog`,
      `/${lang}#about`,
      `/${lang}#contact`,
    ]);
    await expect(banner(page).locator("a[aria-current='location']")).toHaveCount(0);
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
  const nav = (await banner(page).boundingBox())!;
  const label = (await page.getByText("ERROR 404 · PAGE NOT FOUND").boundingBox())!;
  const card = (await page.locator("[data-error-card]").boundingBox())!;
  expect(label.y).toBeGreaterThan(nav.y + nav.height);
  expect(card.x).toBeGreaterThan(label.x + 1920 * 0.3);
  expect(await page.locator("[data-error-code]").evaluate((el) => getComputedStyle(el).webkitTextStrokeColor)).toBe(
    "rgb(155, 107, 255)",
  );
});

test("an unknown path also gets the nav and footer", async ({ page }) => {
  const r = await page.goto("/en/nope");
  expect(r?.status()).toBe(404);
  await expect(banner(page)).toBeVisible();
  await expect(page.locator("[data-error-json]")).toContainText('"path": "/en/nope"');
});

// ---------- Case study ----------

test("case study: back link clears the nav and the spec card carries the drop's facts @fixtures", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en/drops/fixture-drop");
  const nav = (await banner(page).boundingBox())!;
  const back = (await page.getByRole("link", { name: /All drops/ }).boundingBox())!;
  expect(back.y).toBeGreaterThanOrEqual(nav.y + nav.height);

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
    const nav = (await banner(page).boundingBox())!;
    await expect
      .poll(async () => (await heading.boundingBox())!.y, { timeout: 5000 })
      .toBeGreaterThanOrEqual(nav.y + nav.height);
    await expect(heading).toBeInViewport({ ratio: 1 });
    await expect(toc.getByRole("link", { name, exact: true })).toHaveAttribute("aria-current", "location");
    await expect(toc.locator("[aria-current]")).toHaveCount(1);
  }
  // The TOC stays on screen while reading (sticky), clear of the nav.
  const tocBox = (await toc.boundingBox())!;
  const nav = (await banner(page).boundingBox())!;
  expect(tocBox.y).toBeGreaterThanOrEqual(nav.y + nav.height);
});
