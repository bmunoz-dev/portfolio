import { expect, test, type Locator } from "@playwright/test";
import { getChangelog } from "@/content/read";

const opacity = (l: Locator) => l.evaluate((el) => Number(getComputedStyle(el).opacity));
const translateX = (l: Locator) => l.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);

test("entry text is in the DOM before animating", async ({ page }) => {
  await page.goto("/en");
  const text = getChangelog("en")[0].summary;
  await expect(page.locator("[data-changelog-entry]").first()).toContainText(text);
});

test("entries wait off to the right, then slide in and type their summary", async ({ page }) => {
  await page.goto("/en");
  const entry = page.locator("[data-changelog-entry]").first();
  const summary = entry.locator("[data-changelog-summary]");
  // Waiting below the fold: shifted right and transparent, but the text is already there for readers.
  await expect.poll(() => translateX(entry)).toBeGreaterThan(20);
  expect(await opacity(entry)).toBe(0);
  await expect(summary).toHaveText(getChangelog("en")[0].summary);

  await page.mouse.move(640, 300);
  await entry.scrollIntoViewIfNeeded();
  // Mid-type: some characters already in, some still hidden.
  await expect
    .poll(
      () =>
        summary.locator(".char").evaluateAll((els) => {
          const o = els.map((el) => Number(getComputedStyle(el).opacity));
          return o.some((v) => v > 0.99) && o.some((v) => v < 0.01);
        }),
      { timeout: 3000, intervals: [16] },
    )
    .toBe(true);
  // Settled: in place, opaque, and the summary is plain text again (no per-char spans left behind).
  await expect.poll(() => opacity(entry)).toBe(1);
  await expect.poll(() => translateX(entry)).toBe(0);
  await expect(summary.locator(".char")).toHaveCount(0);
  await expect(summary).toHaveText(getChangelog("en")[0].summary);
});

test("no horizontal overflow from entries waiting off to the right @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect.poll(() => translateX(page.locator("[data-changelog-entry]").last())).toBeGreaterThan(20);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const entry = page.locator("[data-changelog-entry]").first();
  await entry.scrollIntoViewIfNeeded();
  await expect.poll(() => opacity(entry)).toBe(1);
});

test("static changelog under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await page.waitForTimeout(500);
  const entry = page.locator("[data-changelog-entry]").first();
  expect(await opacity(entry)).toBe(1);
  expect(await translateX(entry)).toBe(0);
  await expect(page.locator("[data-changelog] .char")).toHaveCount(0);
  await expect(entry).toContainText(getChangelog("en")[0].summary);
});

test("on wide screens each entry is a full-width row: version, details, impact", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  const entry = page.locator("[data-changelog-entry]").first();
  await entry.scrollIntoViewIfNeeded();
  await expect.poll(() => translateX(entry)).toBe(0);
  const row = (await entry.boundingBox())!;
  const version = (await entry.locator("[data-changelog-version]").boundingBox())!;
  const summary = (await entry.locator("[data-changelog-summary]").boundingBox())!;
  const impact = (await entry.locator("[data-changelog-impact]").boundingBox())!;
  // The row spans the page between the gutters, like the other sections.
  expect(row.width).toBeGreaterThan(1920 * 0.9);
  // Three columns, left to right, top-aligned.
  expect(version.x + version.width).toBeLessThan(summary.x);
  expect(summary.x + summary.width).toBeLessThan(impact.x);
  expect(Math.abs(impact.y - version.y)).toBeLessThan(40);
});
