import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a work row in About opens the area's own page @fixtures", async ({ page }) => {
  await page.goto("/en");
  await page.locator('#experience a[href="/en/work/identity"]').click();
  await expect(page).toHaveURL(/\/en\/work\/identity$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Identity and access");
  await expect(page.getByRole("complementary", { name: "Work details" })).toContainText("WORK 01");
  await expect(page.getByRole("link", { name: /About/ }).first()).toHaveAttribute("href", "/en#experience");
});

test("the language switch keeps the work area @fixtures", async ({ page }) => {
  await page.goto("/es/work/erp");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await page.getByRole("list", { name: "Idioma" }).getByRole("link", { name: "EN" }).click();
  await expect(page).toHaveURL(/\/en\/work\/erp$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("ERP on Odoo");
});

test("an unknown work area is a 404 @fixtures", async ({ page }) => {
  const r = await page.goto("/en/work/does-not-exist");
  expect(r?.status()).toBe(404);
});

test("a work page has no serious accessibility violations @fixtures", async ({ page }) => {
  await page.goto("/en/work/identity");
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact!))).toEqual([]);
});
