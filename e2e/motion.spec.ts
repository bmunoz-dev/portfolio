import { expect, test } from "@playwright/test";

test("Lenis active on desktop", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
});

test("nav anchor scrolls the target section into view with Lenis", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await page.locator('nav a[href="#about"]').click();
  await expect
    .poll(async () => page.locator("#about").evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(200);
  await expect(page.locator("#about")).toBeInViewport();
});

test("no Lenis under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
});
