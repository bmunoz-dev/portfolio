import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("a work row in About opens the area's own page @fixtures", async ({ page }) => {
  await page.goto("/en");
  await page.locator('#experience a[href="/en/work/identity"]').click();
  await expect(page).toHaveURL(/\/en\/work\/identity$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Identity and access");
  await expect(page.getByRole("complementary", { name: "Work details" })).toContainText("WORK 01");
  await expect(page.getByRole("link", { name: /About/ }).first()).toHaveAttribute("href", "/en#work-identity");
});

test("the back link of a work area lands on its row, past the pinned drops @fixtures", async ({ page }) => {
  // The real path: home, the area's page, back. Back is a client-side navigation, where the pin-spacer only gets its
  // height after the browser has already scrolled to the anchor.
  await page.goto("/en");
  await expect(page.locator("#work[data-stack]")).toBeAttached();
  await page.locator('#experience a[href="/en/work/identity"]').click();
  await expect(page).toHaveURL(/\/en\/work\/identity$/);
  await page.getByRole("link", { name: /About/ }).first().click();
  await expect(page).toHaveURL(/\/en#work-identity$/);
  const row = page.locator("#work-identity");
  // The drops' pin-spacer appears after the first scroll to the anchor; the page must land on the row again.
  await expect(async () => {
    const box = (await row.boundingBox())!;
    const height = page.viewportSize()!.height;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeLessThan(height / 2);
  }).toPass();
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

test("a work area with written text reads like a drop: contents, text, how it works, figures @fixtures", async ({ page }) => {
  await page.goto("/en/work/identity");
  const toc = page.getByRole("navigation", { name: "On this page" });
  await expect(toc.getByRole("link")).toHaveText(["Problem", "What I did", "How it works now", "How it looks now"]);
  await expect(page.getByText("Fixture text: the problem of the identity area.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "How it works now" })).toBeAttached();
  await expect(page.getByRole("list", { name: "Numbers" })).toContainText("40 commits");
});

test("the walkthroughs of a work area switch by tab, by click and by keyboard @fixtures", async ({ page }) => {
  await page.goto("/en/work/identity");
  const panel = page.getByRole("tabpanel");
  await expect(panel).toContainText("The user signs in");
  await page.getByRole("tab", { name: "Looking up by email" }).click();
  await expect(panel).toContainText("A service asks");
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("tab", { name: "Signing in" })).toBeFocused();
  await expect(panel).toContainText("The user signs in");
});

test("without JavaScript every walkthrough of a work area is there to read, stacked under its title @fixtures", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/en/work/identity");
  await expect(page.getByRole("tab")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Signing in", "Looking up by email"]);
  await expect(page.getByText("The user signs in")).toBeVisible();
  await expect(page.getByText("A service asks")).toBeVisible();
  await context.close();
});

test("a work area's annotated screen pins each change to its note @fixtures", async ({ page }) => {
  await page.goto("/en/work/identity");
  const shot = page.getByRole("group", { name: "The deal" });
  await expect(shot.getByRole("figure")).toContainText("Sample deal");
  await expect(shot.locator("[data-pin]")).toHaveText(["Note 1", "Note 2"]);
  await expect(shot.locator("[data-notes] li")).toHaveCount(2);
});

test("a work area without text or walkthroughs keeps the header and its figures @fixtures", async ({ page }) => {
  await page.goto("/en/work/erp");
  await expect(page.getByRole("navigation", { name: "On this page" })).toHaveCount(0);
  await expect(page.locator("[data-flows]")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Numbers" })).toBeVisible();
});
