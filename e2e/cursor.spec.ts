import { type Locator, expect, test } from "@playwright/test";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";
import { menuLinks, openMenu } from "./menu";
import { mockStatus } from "./mock-status";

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

test("shows SCROLL over the hero and a verb over its buttons", async ({ page }) => {
  await page.goto("/en");
  const cursor = page.getByTestId("cursor");
  await expect(cursor).toHaveCount(1);
  // A visitor who has not scrolled yet: move the mouse, never locator.hover(). Its scroll-into-view can jump the
  // page while the drops pin is being set up, which spends the scroll hint for the visit. All of this is on screen.
  const pointAt = async (locator: Locator) => {
    const box = (await locator.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  };
  await pointAt(page.getByRole("link", { name: en.hero.cv }));
  await expect(cursor).toHaveText(en.cursor.cv);
  await expect(cursor).toHaveCSS("opacity", "1");
  // Resting over the name, the hero hints at a scroll. The blank label before the rest and after a move lasts only
  // HINT_REST_MS, too short to assert from here under load: Cursor.test.tsx checks it with fake timers.
  await pointAt(page.locator("h1"));
  await expect(cursor).toHaveText(en.cursor.scroll);
  await page.mouse.move(310, 310);
  await expect(cursor).toHaveCSS("opacity", "1");
  await pointAt(page.getByRole("link", { name: en.hero.projects }));
  await expect(cursor).toHaveText(en.cursor.open);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test("the scroll hint is spent once the page has scrolled, even back over the hero", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-drops][data-stack]")).toHaveCount(1);
  const heading = page.getByRole("heading", { level: 2, name: "01 DROPS" });
  await heading.scrollIntoViewIfNeeded();
  await heading.hover();
  await page.waitForTimeout(2000);
  await expect(page.getByTestId("cursor")).toHaveText("");
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.locator("h1").hover();
  await page.waitForTimeout(2000);
  await expect(page.getByTestId("cursor")).toHaveText("");
});

const SECTION_VERBS = [
  ["material", "02 MATERIAL", "explore"],
  ["about", "03 ABOUT", "meet"],
  ["contact", "04 CONTACT", "write"],
] as const;

for (const [id, heading, key] of SECTION_VERBS) {
  test(`shows a verb over #${id} once the pointer rests`, async ({ page }) => {
    await page.goto("/en");
    const h = page.locator(`#${id}`).getByRole("heading", { level: 2, name: heading });
    await h.scrollIntoViewIfNeeded();
    await h.hover();
    // A zone's word is quiet: nothing at first, the word once the pointer rests.
    await expect(page.getByTestId("cursor")).toHaveText("");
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
  const cv = page.getByRole("link", { name: en.hero.cv });
  await cv.hover();
  await expect(cursor).toHaveText(en.cursor.cv);
  await expect(cursor).toHaveCSS("opacity", "1");
  const overCv = await cv.evaluate((el) => [getComputedStyle(document.body).cursor, getComputedStyle(el).cursor]);
  for (const c of overCv) expect(c).not.toBe("none");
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
    .toMatch(new RegExp(`^(${en.cursor.comingSoon}|${en.cursor.viewDrop})?$`));
  await expect(cursor).toHaveCSS("opacity", "1");
});

test("native cursor stays over form fields", async ({ page }) => {
  await mockStatus(page, "online");
  await page.goto("/en");
  const field = page.locator("#contact-form-slot").getByRole("textbox", { name: "Name" });
  await field.scrollIntoViewIfNeeded();
  await field.hover();
  await expect(page.getByTestId("cursor")).toHaveCSS("opacity", "0");
  expect(await field.evaluate((el) => getComputedStyle(el).cursor)).not.toBe("none");
});

test("no custom cursor on touch devices @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(page.getByTestId("cursor")).toHaveCount(0);
});

test("the label keeps a ground of its own over the menu's white words", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await openMenu(page);
  await menuLinks(page).filter({ hasText: "Contact" }).hover();
  const label = page.getByTestId("cursor").locator("span");
  await expect(label).toHaveText("OPEN");
  // Without a ground, the light label vanishes where it crosses a glyph ("OPEN" read as "EN").
  expect(await label.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgb(17, 1, 12)");
});
