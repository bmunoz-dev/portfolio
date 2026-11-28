import { expect, test } from "@playwright/test";

test("desktop pins the hero for ~1.2 viewports then releases", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 1.4);
  await page.waitForTimeout(800);
  await expect(page.locator("#work")).toBeInViewport();
});

test("hero keeps its accessible name and foot readable mid-pin, and restores on scroll back", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  const firstChar = page.locator('[data-kinetic="BACK"] .char').first();
  const rest = (await firstChar.boundingBox())!;
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.6);
  await page.waitForTimeout(800);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/back\s*end/i);
  await expect(page.locator("[data-hero-foot]")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-status-foot]")).toBeVisible();
  // Mid-pin the letters have actually moved on screen (the hero itself is pinned in place).
  const mid = (await firstChar.boundingBox())!;
  expect(Math.hypot(mid.x - rest.x, mid.y - rest.y)).toBeGreaterThan(40);

  await page.mouse.wheel(0, -vh * 3);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBe(0);
  await page.waitForTimeout(600);
  const opacities = await page
    .locator("[data-kinetic] .char")
    .evaluateAll((els) => els.map((el) => Number(getComputedStyle(el).opacity)));
  expect(opacities).toHaveLength(7);
  for (const o of opacities) expect(o).toBeGreaterThan(0.99);
});

test("no pin and readable hero under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await expect(page.locator("h1")).toBeVisible();
});

test("no pin on phones, letters settle in place @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-kinetic] .char")).toHaveCount(7);
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await page.waitForTimeout(900);
  const opacities = await page
    .locator("[data-kinetic] .char")
    .evaluateAll((els) => els.map((el) => Number(getComputedStyle(el).opacity)));
  for (const o of opacities) expect(o).toBeGreaterThan(0.99);
});

test("reverts the pin when the viewport narrows to the simplified mode, and pins again when it widens", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  await page.setViewportSize({ width: 700, height: 720 });
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(0);
  await expect(page.locator("[data-kinetic] .char")).toHaveCount(7);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  await expect(page.locator("[data-kinetic] .char")).toHaveCount(7);
});
