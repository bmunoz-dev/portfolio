import { expect, test } from "@playwright/test";
import en from "@/i18n/dictionaries/en.json";

test("shows COMING SOON over a placeholder drop", async ({ page }) => {
  await page.goto("/en");
  await page.locator("[data-drop]").first().hover();
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.comingSoon);
});

test("shows SCROLL over the hero", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByTestId("cursor")).toHaveCount(1);
  await page.mouse.move(300, 300);
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.scroll);
});

test("native cursor stays over form fields", async ({ page }) => {
  await page.goto("/en");
  const field = page.locator("input, textarea").first();
  await field.scrollIntoViewIfNeeded();
  await field.hover();
  await expect(page.getByTestId("cursor")).toHaveCSS("opacity", "0");
});

test("no custom cursor on touch devices @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByTestId("cursor")).toHaveCount(0);
});
