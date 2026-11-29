import { expect, test, type Page } from "@playwright/test";

const dropsPin = (page: Page) => page.locator(".pin-spacer:has([data-drops])");

const progress = (page: Page) =>
  page.locator("[data-progress]").evaluateAll((els) => els.map((el) => Number(el.getAttribute("data-progress"))));

/** Scrolls (natively) to a fraction of the drops pin and lets Lenis and the scrub settle. */
async function scrollIntoPin(page: Page, fraction: number) {
  const target = await dropsPin(page).evaluate((spacer: HTMLElement, f) => {
    const top = spacer.getBoundingClientRect().top + window.scrollY;
    const section = spacer.querySelector<HTMLElement>("[data-drops]")!;
    return top + (spacer.offsetHeight - section.offsetHeight) * f;
  }, fraction);
  await page.evaluate((y) => window.scrollTo(0, y), target);
  await page.waitForTimeout(1200);
}

test("progress bars fill as you scroll through the stack", async ({ page }) => {
  await page.goto("/en");
  await page.locator("#work").scrollIntoViewIfNeeded();
  const first = page.locator("[data-progress]").first();
  const before = Number(await first.getAttribute("data-progress"));
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(500);
  expect(Number(await first.getAttribute("data-progress"))).toBeGreaterThan(before);
});

test("desktop pins the drops once, with one decorative bar per card", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  const cards = page.locator("[data-drop]");
  await expect(cards).toHaveCount(3);
  await expect(page.locator("#work [data-progress]")).toHaveCount(3);
  await expect(page.locator("#work [aria-hidden='true']:has([data-progress])")).toHaveCount(1);
  expect(await progress(page)).toEqual([0, 0, 0]);
});

test("cards stack like stories: each new card covers the previous one", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await page.mouse.move(640, 300);

  // ~55% in (second story, slide done): the second card covers the first, which shrinks and dims.
  await scrollIntoPin(page, 0.55);
  const mid = await progress(page);
  expect(mid[0]).toBe(1);
  expect(mid[1]).toBeGreaterThan(0);
  expect(mid[1]).toBeLessThan(1);
  expect(mid[2]).toBe(0);
  const [c1, c2] = [page.locator("[data-drop]").nth(0), page.locator("[data-drop]").nth(1)];
  await expect(c2).toBeInViewport({ ratio: 1 });
  const b1 = (await c1.boundingBox())!;
  const b2 = (await c2.boundingBox())!;
  expect(b1.width / b2.width).toBeCloseTo(0.94, 2);
  expect(b1.y).toBeLessThan(b2.y); // the covered card peeks out above the top one
  expect(await c1.evaluate((el) => getComputedStyle(el).filter)).toContain("brightness(0.6)");
  // The section heading stays on screen for the whole pin.
  await expect(page.getByRole("heading", { level: 2, name: "01 DROPS" })).toBeInViewport({ ratio: 1 });

  // The counter on the left follows the card on top.
  await expect(page.locator("[data-drops-current]")).toHaveText("02");
  await expect(page.locator("[data-drops-kind]")).toHaveText("SIDE PROJECT");

  // ~85% in: the last card is on top and its bar is filling.
  await scrollIntoPin(page, 0.85);
  const late = await progress(page);
  expect(late[0]).toBe(1);
  expect(late[1]).toBe(1);
  expect(late[2]).toBeGreaterThan(0);
  await expect(page.locator("[data-drop]").nth(2)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { level: 2, name: "01 DROPS" })).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-drops-current]")).toHaveText("03");
  await expect(page.locator("[data-drops-kind]")).toHaveText("COMING SOON");
});

test("the pinned stack is a two-column composition: heading and counter left, cards right", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await scrollIntoPin(page, 0.1);
  const heading = (await page.getByRole("heading", { level: 2, name: "01 DROPS" }).boundingBox())!;
  const counter = (await page.locator("[data-drops-counter]").boundingBox())!;
  const card = (await page.locator("[data-drop]").first().boundingBox())!;
  await expect(page.locator("[data-drops-current]")).toHaveText("01");
  // Cards start right of the left column and use most of the remaining width.
  expect(card.x).toBeGreaterThan(heading.x + heading.width);
  expect(card.width).toBeGreaterThan(1920 * 0.5);
  // The counter sits in the left column, below the heading, fully on screen.
  expect(counter.x + counter.width).toBeLessThan(card.x);
  expect(counter.y).toBeGreaterThan(heading.y + heading.height);
  await expect(page.locator("[data-drops-counter]")).toBeInViewport({ ratio: 1 });
});

test("the Work nav link lands on the start of the drops stack", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await expect(dropsPin(page)).toHaveCount(1);
  await page.locator('header nav a[href="#work"]').click();
  await expect
    .poll(async () => page.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(4);
  await page.waitForTimeout(800);
  for (const p of await progress(page)) expect(p).toBeLessThan(0.05);
  await expect(page.locator("[data-drop]").first()).toBeInViewport({ ratio: 1 });
});

test("reverts to the plain grid when the viewport narrows, and stacks again when it widens", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await page.setViewportSize({ width: 700, height: 720 });
  await expect(dropsPin(page)).toHaveCount(0);
  await expect(page.locator("[data-progress]")).toHaveCount(0);
  const styles = await page
    .locator("[data-drop]")
    .evaluateAll((els) => els.map((el) => (el as HTMLElement).style.transform + (el as HTMLElement).style.filter));
  expect(styles).toEqual(["", "", ""]);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(dropsPin(page)).toHaveCount(1);
  await expect(page.locator("[data-progress]")).toHaveCount(3);
});

test("plain list without pin on mobile @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has(#work)")).toHaveCount(0);
  await expect(page.locator("[data-progress]")).toHaveCount(0);
  for (const card of await page.locator("[data-drop]").all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card).toBeVisible();
  }
});

test("all drops visible without pin @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-drop]")).toHaveCount(3);
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
});

test("the Work nav link lands on the first card even when clicked from below the stack", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  await page.locator('header nav a[href="#work"]').click();
  await expect
    .poll(async () => page.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(4);
  // Coming back from the end, the scrubbed playhead needs a moment to settle on the first story.
  await expect.poll(async () => Math.max(...(await progress(page))), { timeout: 5000 }).toBeLessThan(0.05);
  await expect(page.locator("[data-drops-current]")).toHaveText("01");
});
