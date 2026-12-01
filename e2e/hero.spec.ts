import { expect, test, type Page, type Route } from "@playwright/test";
import hero from "../content/en/hero.json";

const HEADERS = { "access-control-allow-origin": "*", "content-type": "application/json" };

/** The local copy of every route the mock answers with, unless a test says otherwise. */
const LOCAL: Record<string, string[]> = {
  whoami: hero.whoami.headline,
  stack: hero.stack.headline,
  availability: hero.availability.headline,
  drops: ["Drops", "Shipped."],
};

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
const liveHeadline = (page: Page) => page.locator("[data-hero-headline-live]");
/** The polite live region that announces a settled answer to a route the user picked. */
const announcer = (page: Page) => page.locator("[data-hero-announce]");
const tab = (page: Page, name: string) => page.getByRole("tab", { name: `/${name}` });
const wand = (page: Page) => page.locator("[data-wand] svg");
/** The wand itself, inside its SVG: in the pinned hero it fades as the hero descends, while the light's ring stays. */
const wandBody = (page: Page) => page.locator("[data-wand] [data-wand-body]");
/** The revealed layer: the element the wand writes its light into. */
const xray = (page: Page) => page.locator('[data-hero] [style*="--lumos-r"]');
const lumosRadius = (page: Page) =>
  xray(page).evaluate((el) => parseFloat((el as HTMLElement).style.getPropertyValue("--lumos-r")));
/** How far the light reaches past the stage's farthest corner from its origin (> 0: it covers the whole stage). */
const lightPastFarthestCorner = (page: Page) =>
  xray(page).evaluate((el) => {
    const style = (el as HTMLElement).style;
    const [x, y, r] = ["--lumos-x", "--lumos-y", "--lumos-r"].map((p) => parseFloat(style.getPropertyValue(p)));
    const stage = el.closest("[data-hero]")!.getBoundingClientRect();
    return r - Math.hypot(Math.max(x, stage.width - x), Math.max(y, stage.height - y));
  });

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

test("mid-pin the light covers the hero with the foot readable above it, and closes on scroll back", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  await expect(status(page)).toContainText("200 OK");
  await expect(wandBody(page)).toHaveCSS("opacity", "1");
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.6);
  // Half way down the pin the light has opened past the stage's farthest corner and the wand has faded.
  await expect.poll(() => lightPastFarthestCorner(page), { timeout: 5000 }).toBeGreaterThan(0);
  await expect(wandBody(page)).toHaveCSS("opacity", "0");
  await expect(page.locator("[data-wand]")).toHaveAttribute("data-wand-hidden", "");
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/Bayrol Muñoz/);
  await expect(page.locator("[data-hero-foot]")).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-status-foot]")).toBeVisible();
  await expect(page.locator("[data-hero-foot]")).toHaveCSS("opacity", "1");

  await page.mouse.wheel(0, -vh * 3);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBe(0);
  await expect.poll(() => lumosRadius(page), { timeout: 5000 }).toBeLessThan(300);
  await expect(wandBody(page)).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-wand]")).not.toHaveAttribute("data-wand-hidden");
  const surface = await page
    .locator("[data-hero-surface]")
    .evaluateAll((els) => els.map((el) => Number(getComputedStyle(el).opacity)));
  expect(surface).toHaveLength(4);
  for (const o of surface) expect(o).toBeGreaterThan(0.99);
});

test("switching to /stack paints the API headline and a real 200", async ({ page }) => {
  await mockProfile(page, { section: "stack", headline: ["Mock", "Stack."] });
  await page.goto("/en");
  await tab(page, "stack").click();
  await expect(tab(page, "stack")).toHaveAttribute("aria-selected", "true");
  await expect(liveHeadline(page)).toHaveText("Mock Stack.");
  await expect(status(page)).toContainText("200 OK");
  await expect(status(page)).toContainText("ms");
  await expect(announcer(page)).toHaveText(/^200 OK · (\d+ ms|cached) · application\/json$/);
});

test("nothing is announced on page load, even once the first request settles", async ({ page }) => {
  await page.goto("/en");
  await expect(status(page)).toContainText("200 OK");
  await expect(status(page)).not.toHaveAttribute("aria-live");
  await expect(announcer(page)).toHaveText("");
  await expect(liveHeadline(page)).toHaveText("");
});

test("a 500 falls back to local data and says so", async ({ page }) => {
  await mockProfile(page, { section: "stack", status: 500 });
  await page.goto("/en");
  await tab(page, "stack").click();
  await expect(status(page)).toContainText("500");
  await expect(status(page)).toContainText("local data");
  await expect(liveHeadline(page)).toHaveText(hero.stack.headline.join(" "));
  await expect(announcer(page)).toHaveText("500 · local data");
});

test("a hanging API shows waking, then offline local data", async ({ page }) => {
  await page.route("**/profile/**", () => {}); // never fulfil
  await page.goto("/en");
  await expect(status(page)).toContainText("waking the API", { timeout: 4000 });
  await expect(status(page)).toContainText("offline", { timeout: 10_000 });
  await expect(status(page)).toContainText("local data");
  await expect(page.locator('[data-kinetic="L1"]')).toHaveText(hero.whoami.headline[0]);
  await expect(page.locator('[data-kinetic="L2"]')).toHaveText(hero.whoami.headline[1]);
  // The page loaded on its own: nothing is read out.
  await expect(announcer(page)).toHaveText("");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("the status line says offline local data instead of checking forever", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("[data-hero-status-nojs]")).toBeVisible();
    await expect(page.locator("[data-hero-status-nojs]")).toHaveText("offline · local data");
    await expect(status(page)).toBeHidden();
  });
});

test("the largest contentful paint is never inside the revealed layer", async ({ page }) => {
  await page.goto("/en");
  // Let the wand mount and fade the layer in: a late LCP candidate would show up by then.
  await expect(xray(page)).toHaveCSS("opacity", "1");
  await page.waitForTimeout(500);
  const lcp = await page.evaluate(
    () =>
      new Promise<{ found: boolean; inXray: boolean; html: string }>((resolve) => {
        new PerformanceObserver((list) => {
          const entry = list.getEntries().at(-1) as (PerformanceEntry & { element: Element | null }) | undefined;
          const el = entry?.element ?? null;
          const layer = document.querySelector('[data-hero] [style*="--lumos-r"]');
          resolve({ found: !!el, inXray: !!el && !!layer?.contains(el), html: el?.outerHTML.slice(0, 120) ?? "" });
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
  expect(lcp.found, "an LCP entry with its element").toBe(true);
  expect(lcp.inXray, `LCP element: ${lcp.html}`).toBe(false);
});

test("after a route switch there is still one pin and the hero descends under the light", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  await tab(page, "stack").click();
  await expect(status(page)).toContainText("200 OK");
  await expect(liveHeadline(page)).toHaveText(hero.stack.headline.join(" "));
  await expect(wandBody(page)).toHaveCSS("opacity", "1");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);

  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, vh * 0.6);
  await expect.poll(() => lightPastFarthestCorner(page), { timeout: 5000 }).toBeGreaterThan(0);
  await expect(wandBody(page)).toHaveCSS("opacity", "0");

  await page.mouse.wheel(0, -vh * 3);
  await expect
    .poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 })
    .toBe(0);
  await expect(wandBody(page)).toHaveCSS("opacity", "1", { timeout: 5000 });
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

test("narrowing to the simplified mode half way down undoes the descent", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.6);
  await expect(wandBody(page)).toHaveCSS("opacity", "0", { timeout: 5000 });
  await page.setViewportSize({ width: 700, height: 720 });
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(0);
  await expect(wandBody(page)).toHaveCSS("opacity", "1");
  await expect(page.locator("[data-lumos-ring]")).toHaveAttribute("opacity", "0");
  const surface = await page
    .locator("[data-hero-surface]")
    .evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
  expect(surface).toEqual(["1", "1", "1", "1"]);
});

test("resizing the window deep in the descent keeps the light over the whole hero", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.9);
  await expect.poll(() => lightPastFarthestCorner(page), { timeout: 5000 }).toBeGreaterThan(0);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await expect.poll(() => lightPastFarthestCorner(page), { timeout: 5000 }).toBeGreaterThan(0);
});

test("reloading half way down the pin restores the descent to match the scroll", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.75);
  await expect(wandBody(page)).toHaveCSS("opacity", "0", { timeout: 5000 });
  await page.waitForTimeout(800);
  await page.reload();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(vh * 0.5);
  await expect.poll(() => lightPastFarthestCorner(page), { timeout: 5000 }).toBeGreaterThan(0);
  await expect(wandBody(page)).toHaveCSS("opacity", "0");
  await expect(page.locator("[data-wand]")).toHaveAttribute("data-wand-hidden", "");
});
