import { expect, test } from "@playwright/test";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";

test("shows VIEW DROP over a published drop", async ({ page }) => {
  await page.goto("/en");
  await page.locator('[data-drop][data-status="published"]').first().hover();
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.viewDrop);
});

test("shows COMING SOON over a coming-soon drop @fixtures", async ({ page }) => {
  // Below 768px the stack is a plain list (no pin), so the last card can be scrolled to and hovered directly;
  // the custom cursor only needs a fine pointer, which this desktop profile keeps.
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/en");
  const soon = page.locator('[data-drop][data-status="coming-soon"]').first();
  await soon.scrollIntoViewIfNeeded();
  await soon.hover();
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.comingSoon);
});

test("shows SCROLL over the hero and SEND over a route tab", async ({ page }) => {
  await page.goto("/en");
  const cursor = page.getByTestId("cursor");
  await expect(cursor).toHaveCount(1);
  const tab = page.getByRole("tab", { name: "/stack" });
  await tab.hover();
  await expect(cursor).toHaveText(en.cursor.send);
  await expect(cursor).toHaveCSS("opacity", "1");
  // Over the headline the hero invites a scroll.
  await page.locator("h1").hover();
  await expect(cursor).toHaveText(en.cursor.scroll);
  await expect(cursor).toHaveCSS("opacity", "1");
  await tab.hover();
  await expect(cursor).toHaveText(en.cursor.send);
  await expect(cursor).toHaveCSS("opacity", "1");
});

test("keeps SCROLL over the pinned drops stack, outside the cards", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-drops][data-stack]")).toHaveCount(1);
  const heading = page.getByRole("heading", { level: 2, name: "01 DROPS" });
  await heading.scrollIntoViewIfNeeded();
  await heading.hover();
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.scroll);
});

const SECTION_VERBS = [
  ["changelog", "02 CHANGELOG", "read"],
  ["material", "03 MATERIAL", "explore"],
  ["about", "04 ABOUT", "meet"],
  ["contact", "05 CONTACT", "write"],
] as const;

for (const [id, heading, key] of SECTION_VERBS) {
  test(`shows a verb instead of the idle square over #${id}`, async ({ page }) => {
    await page.goto("/en");
    const h = page.locator(`#${id}`).getByRole("heading", { level: 2, name: heading });
    await h.scrollIntoViewIfNeeded();
    await h.hover();
    await expect(page.getByTestId("cursor")).toHaveText(en.cursor[key]);
  });
}

test("the footer and its END. mark have their own words", async ({ page }) => {
  await page.goto("/en");
  const mark = page.locator("[data-footer-mark]");
  await mark.scrollIntoViewIfNeeded();
  await mark.hover();
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.thanks);
  await page.locator("footer").getByText(/BM® STUDIO/).hover();
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.connect);
  await page.locator("footer").getByRole("link", { name: "GITHUB" }).hover();
  await expect(page.getByTestId("cursor")).toHaveText(en.cursor.open);
});

test("section verbs are localized", async ({ page }) => {
  await page.goto("/es");
  const h = page.locator("#contact").getByRole("heading", { level: 2 });
  await h.scrollIntoViewIfNeeded();
  await h.hover();
  await expect(page.getByTestId("cursor")).toHaveText(es.cursor.write);
});

test("the native pointer is never hidden while the custom cursor shows", async ({ page }) => {
  await page.goto("/en");
  const cursor = page.getByTestId("cursor");
  await expect(cursor).toHaveCount(1);
  const tab = page.getByRole("tab", { name: "/stack" });
  await tab.hover();
  await expect(cursor).toHaveText(en.cursor.send);
  await expect(cursor).toHaveCSS("opacity", "1");
  const overTab = await tab.evaluate((el) => [getComputedStyle(document.body).cursor, getComputedStyle(el).cursor]);
  for (const c of overTab) expect(c).not.toBe("none");
  // Over the hero the label reads SCROLL, and the native pointer stays.
  await page.mouse.move(300, 300);
  await expect(cursor).toHaveText(en.cursor.scroll);
  const native = () =>
    page.evaluate(() => [getComputedStyle(document.body).cursor, getComputedStyle(document.elementFromPoint(300, 300)!).cursor]);
  for (const c of await native()) expect(c).not.toBe("none");
  const drop = page.locator("[data-drop]").first();
  await drop.hover();
  await expect(cursor).toHaveText(en.cursor.viewDrop);
  const hovered = await drop.evaluate((el) => [getComputedStyle(document.body).cursor, getComputedStyle(el).cursor]);
  for (const c of hovered) expect(c).not.toBe("none");
});

test("the label re-resolves on wheel scroll without moving the mouse", async ({ page }) => {
  await page.goto("/en");
  const cursor = page.getByTestId("cursor");
  await expect(cursor).toHaveCount(1);
  await page.mouse.move(300, 300);
  await expect(cursor).toHaveText(en.cursor.scroll);
  // Scroll just past the hero into the drops; the mouse never moves.
  const outOfHero = () => page.evaluate(() => !document.elementFromPoint(300, 300)?.closest("[data-hero]"));
  for (let i = 0; i < 12 && !(await outOfHero()); i++) {
    await page.mouse.wheel(0, 250);
    await page.waitForTimeout(150);
  }
  await expect.poll(outOfHero, { timeout: 5000 }).toBe(true);
  await expect
    .poll(() => cursor.textContent(), { timeout: 1000 })
    .toMatch(new RegExp(`^(${en.cursor.comingSoon}|${en.cursor.viewDrop}|${en.cursor.scroll})$`));
  await expect(cursor).toHaveCSS("opacity", "1");
});

test("native cursor stays over form fields", async ({ page }) => {
  await page.goto("/en");
  const field = page.locator("input, textarea").first();
  await field.scrollIntoViewIfNeeded();
  await field.hover();
  await expect(page.getByTestId("cursor")).toHaveCSS("opacity", "0");
  expect(await field.evaluate((el) => getComputedStyle(el).cursor)).not.toBe("none");
});

test("no custom cursor on touch devices @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByTestId("cursor")).toHaveCount(0);
});
