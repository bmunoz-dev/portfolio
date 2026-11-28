import { expect, test } from "@playwright/test";

test("root redirects by Accept-Language", async ({ browser }) => {
  const ctx = await browser.newContext({ locale: "es-CO" });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/es$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await ctx.close();
});

test("unmatched Accept-Language falls back to en", async ({ browser }) => {
  const ctx = await browser.newContext({ locale: "fr-FR" });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await ctx.close();
});

test("unknown locale segment is 404", async ({ page }) => {
  const r = await page.goto("/fr");
  expect(r?.status()).toBe(404);
});

test("body uses the dark background token", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("main")).toBeAttached();
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe("rgb(10, 10, 12)");
});
