import { expect, test, type Page, type Route } from "@playwright/test";
import hero from "../content/en/hero.json";

const HEADERS = { "access-control-allow-origin": "*", "content-type": "application/json" };

/** The local copy of every route the mock answers with, unless a test says otherwise. */
const LOCAL: Record<string, string[]> = { ...hero, drops: ["Drops", "Shipped."] };

function fulfil(route: Route, status: number, headline?: [string, string]) {
  const url = new URL(route.request().url());
  const section = url.pathname.split("/").at(-1)!;
  const lang = url.searchParams.get("lang") ?? "en";
  const body =
    status === 200
      ? JSON.stringify({ section, lang, headline: headline ?? LOCAL[section], data: { section }, updatedAt: "2026-12-01T00:00:00.000Z" })
      : "";
  return route.fulfill({ status, headers: HEADERS, body });
}

/** Answers one route (or every route) of `GET /profile/:section`; later calls win over earlier ones. */
async function mockProfile(page: Page, opts: { section?: string; status?: number; headline?: [string, string] } = {}) {
  const pattern = opts.section ? (url: URL) => url.pathname.endsWith(`/profile/${opts.section}`) : "**/profile/**";
  await page.route(pattern, (route) => fulfil(route, opts.status ?? 200, opts.headline));
}

const status = (page: Page) => page.locator("[data-hero-status]");
const liveHeadline = (page: Page) => page.locator('[data-hero] p.visually-hidden[aria-live="polite"]');
const tab = (page: Page, name: string) => page.getByRole("tab", { name: `/${name}` });
const wand = (page: Page) => page.locator("[data-wand] svg");
/** The revealed layer: the element the wand writes its light into. */
const xray = (page: Page) => page.locator('[data-hero] [style*="--lumos-r"]');
const lumosRadius = (page: Page) =>
  xray(page).evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue("--lumos-r")));

// Every hero test runs against a mocked API: a real one on NEXT_PUBLIC_API_URL may or may not be up.
test.beforeEach(async ({ page }) => {
  await mockProfile(page);
});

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
  await expect(status(page)).toContainText("200 OK");
  const firstChar = page.locator('[data-kinetic="L1"] .char').first();
  const rest = (await firstChar.boundingBox())!;
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.6);
  await page.waitForTimeout(800);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/Bayrol Muñoz/);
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
  expect(opacities).toHaveLength(19);
  for (const o of opacities) expect(o).toBeGreaterThan(0.99);
});

test("switching to /stack paints the API headline and a real 200", async ({ page }) => {
  await mockProfile(page, { section: "stack", headline: ["Mock", "Stack."] });
  await page.goto("/en");
  await tab(page, "stack").click();
  await expect(tab(page, "stack")).toHaveAttribute("aria-selected", "true");
  await expect(liveHeadline(page)).toHaveText("Mock Stack.");
  await expect(status(page)).toContainText("200 OK");
  await expect(status(page)).toContainText("ms");
});

test("a 500 falls back to local data and says so", async ({ page }) => {
  await mockProfile(page, { section: "stack", status: 500 });
  await page.goto("/en");
  await tab(page, "stack").click();
  await expect(status(page)).toContainText("500");
  await expect(status(page)).toContainText("local data");
  await expect(liveHeadline(page)).toHaveText(hero.stack.join(" "));
});

test("a hanging API shows waking, then offline local data", async ({ page }) => {
  await page.route("**/profile/**", () => {}); // never fulfil
  await page.goto("/en");
  await expect(status(page)).toContainText("waking the API", { timeout: 4000 });
  await expect(status(page)).toContainText("offline", { timeout: 10_000 });
  await expect(status(page)).toContainText("local data");
  await expect(liveHeadline(page)).toHaveText(hero.whoami.join(" "));
});

test("the wand hides on scroll and returns at the top, and the pin survives a route switch", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  await tab(page, "stack").click();
  await expect(status(page)).toContainText("200 OK");
  await expect(liveHeadline(page)).toHaveText(hero.stack.join(" "));
  await expect(wand(page)).toHaveCSS("opacity", "1");

  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, vh * 0.6);
  await expect(wand(page)).toHaveCSS("opacity", "0", { timeout: 5000 });

  await page.mouse.wheel(0, -vh * 3);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBe(0);
  await expect(wand(page)).toHaveCSS("opacity", "1", { timeout: 5000 });
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
});

test("clicking the stage casts lumos maxima", async ({ page }) => {
  await page.goto("/en");
  await expect(wand(page)).toHaveCount(1);
  // The layer starts transparent (so it is never the LCP element) and the wand fades it in.
  await expect(xray(page)).toHaveCSS("opacity", "1");
  const rest = await lumosRadius(page);
  expect(rest).toBeLessThan(1000);
  await page.locator("h1").click();
  await expect.poll(() => lumosRadius(page), { timeout: 1200, intervals: [50] }).toBeGreaterThan(1000);
});

test("no pin and a still wand under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("h1")).toBeVisible();
  await expect(wand(page)).toHaveCount(1);
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  const pose = () =>
    wand(page).evaluate((svg) => [...svg.querySelectorAll("[transform]")].map((el) => el.getAttribute("transform")).join("|"));
  // The first frame has been drawn once the wand is posed somewhere.
  await expect.poll(pose).toMatch(/translate\(/);
  const first = await pose();
  await page.waitForTimeout(500);
  expect(await pose()).toBe(first);
});

test("no pin on phones, letters settle in place @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-kinetic] .char")).toHaveCount(19);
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
  await expect(page.locator("[data-kinetic] .char")).toHaveCount(19);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  await expect(page.locator("[data-kinetic] .char")).toHaveCount(19);
});
