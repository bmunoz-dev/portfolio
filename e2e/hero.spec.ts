import { expect, test, type Page, type Route } from "@playwright/test";
import hero from "../content/en/hero.json";
import en from "../src/i18n/dictionaries/en.json";

const HEADERS = { "access-control-allow-origin": "*", "content-type": "application/json" };

/** The local copy of every route the mock answers with, unless a test says otherwise. */
const LOCAL: Record<string, { headline: string[]; data: Record<string, unknown> }> = {
  whoami: hero.whoami,
  stack: hero.stack,
  availability: hero.availability,
  drops: { headline: ["Drops", "Shipped."], data: hero.drops.data },
};

function fulfil(route: Route, status: number, headline?: [string, string]) {
  const url = new URL(route.request().url());
  const section = url.pathname.split("/").at(-1)!;
  const lang = url.searchParams.get("lang") ?? "en";
  const local = LOCAL[section];
  const body =
    status === 200
      ? JSON.stringify({ section, lang, headline: headline ?? local.headline, data: local.data, updatedAt: "2026-12-01T00:00:00.000Z" })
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
const signal = (page: Page) => page.locator("[data-hero] canvas[data-signal]");
/** How many pixels of the point cloud are lit (a cheap fingerprint of the frame). */
const litPixels = (page: Page) =>
  signal(page).evaluate((c) => {
    const canvas = c as HTMLCanvasElement;
    const d = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 0) n++;
    return n;
  });
/** A hash of the point cloud's pixels: two equal frames give the same number. */
const frameHash = (page: Page) =>
  signal(page).evaluate((c) => {
    const canvas = c as HTMLCanvasElement;
    const d = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0;
    return h;
  });

// Every hero test runs against a mocked API: a real one on NEXT_PUBLIC_API_URL may or may not be up.
test.beforeEach(async ({ page }) => {
  await mockProfile(page);
});

const opacityOf = (page: Page, selector: string) =>
  page.locator(selector).first().evaluate((el) => Number(getComputedStyle(el).opacity));

test("desktop pins the hero for one viewport, then releases into the drops", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 1.3);
  await expect(page.locator("#work")).toBeInViewport();
});

test("mid-pin the cloud scatters and the text fades, and it all comes back on scroll up", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeGreaterThan(500);
  const gathered = await litPixels(page);
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.7);
  await expect.poll(() => opacityOf(page, "[data-hero-brief]"), { timeout: 5000 }).toBeLessThan(0.05);
  await expect.poll(() => opacityOf(page, "[data-hero-title]"), { timeout: 5000 }).toBeLessThan(0.9);
  // Still pinned: the hero fills the viewport while it scatters.
  await expect(page.locator("[data-hero]")).toBeInViewport({ ratio: 0.9 });
  // The points flew out past the frame's edges and faded: fewer of them are drawn.
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeLessThan(gathered);
  await expect(page.getByRole("heading", { level: 1 })).toHaveAccessibleName(/Bayrol Muñoz/);

  await page.mouse.wheel(0, -vh * 3);
  await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBe(0);
  await expect.poll(() => opacityOf(page, "[data-hero-brief]"), { timeout: 5000 }).toBeGreaterThan(0.99);
  await expect.poll(() => opacityOf(page, "[data-hero-title]"), { timeout: 5000 }).toBeGreaterThan(0.99);
});

test("narrowing to a phone layout half way down undoes the pin and the scatter", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(1);
  const vh = page.viewportSize()!.height;
  await page.mouse.move(640, 300);
  await page.mouse.wheel(0, vh * 0.6);
  await expect.poll(() => opacityOf(page, "[data-hero-brief]"), { timeout: 5000 }).toBeLessThan(0.5);
  await page.setViewportSize({ width: 700, height: 720 });
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(0);
  expect(await opacityOf(page, "[data-hero-brief]")).toBe(1);
  expect(await opacityOf(page, "[data-hero-title]")).toBe(1);
});

test("the point cloud draws the route and spins once the reader moves", async ({ page }) => {
  await page.goto("/en");
  await expect(signal(page)).toHaveCount(1);
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeGreaterThan(500);
  const first = await frameHash(page);
  await page.mouse.move(400, 400);
  await page.mouse.move(420, 380);
  await expect.poll(() => frameHash(page), { timeout: 2000 }).not.toBe(first);
});

test("switching to /stack paints the API headline, a real 200 and the stack's brief", async ({ page }) => {
  await mockProfile(page, { section: "stack", headline: ["Mock", "Stack."] });
  await page.goto("/en");
  await tab(page, "stack").click();
  await expect(tab(page, "stack")).toHaveAttribute("aria-selected", "true");
  await expect(liveHeadline(page)).toHaveText("Mock Stack.");
  await expect(status(page)).toContainText("200 OK");
  await expect(status(page)).toContainText("ms");
  await expect(announcer(page)).toHaveText(/^200 OK · (\d+ ms|cache) · application\/json$/);
  await expect(page.locator("[data-hero-prompt]")).toContainText(en.hero.copy.stack.qStrong);
  await expect(page.locator("[data-hero-facts]")).toContainText("TypeScript, SQL");
  await expect(page.locator("[data-hero-cta]")).toHaveText(en.hero.copy.stack.cta);
  await expect(page.locator("[data-hero-cta]")).toHaveAttribute("href", "#material");
});

test("every route has its own prompt, button and facts", async ({ page }) => {
  await page.goto("/en");
  const seen = new Set<string>();
  for (const r of ["whoami", "stack", "availability", "drops"] as const) {
    await tab(page, r).click();
    await expect(page.locator("[data-hero-cta]")).toHaveText(en.hero.copy[r].cta);
    await expect(page.locator("[data-hero-prompt]")).toContainText(en.hero.copy[r].qStrong);
    await expect(page.locator("[data-hero-facts] dd")).toHaveCount(3);
    seen.add((await page.locator("[data-hero-brief]").textContent()) ?? "");
  }
  expect(seen.size).toBe(4);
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
  // The local copy still has the stack's facts.
  await expect(page.locator("[data-hero-facts]")).toContainText("PostgreSQL");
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

  test("the hero is complete and the status line says offline local data", async ({ page }) => {
    await page.goto("/en");
    await expect(page.locator("[data-hero-status-nojs]")).toBeVisible();
    await expect(page.locator("[data-hero-status-nojs]")).toHaveText("offline · local data");
    await expect(status(page)).toBeHidden();
    await expect(page.locator("h1")).toHaveAccessibleName(/Bayrol Muñoz/);
    await expect(page.locator("[data-hero-cta]")).toHaveText(en.hero.copy.whoami.cta);
    await expect(page.locator("[data-hero-facts] dd")).toHaveCount(3);
  });
});

test("the largest contentful paint is text, never the point cloud", async ({ page }) => {
  await page.goto("/en");
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeGreaterThan(500);
  await page.waitForTimeout(500);
  const lcp = await page.evaluate(
    () =>
      new Promise<{ found: boolean; tag: string; html: string }>((resolve) => {
        new PerformanceObserver((list) => {
          const entry = list.getEntries().at(-1) as (PerformanceEntry & { element: Element | null }) | undefined;
          const el = entry?.element ?? null;
          resolve({ found: !!el, tag: el?.tagName ?? "", html: el?.outerHTML.slice(0, 120) ?? "" });
        }).observe({ type: "largest-contentful-paint", buffered: true });
      }),
  );
  expect(lcp.found, "an LCP entry with its element").toBe(true);
  expect(lcp.tag, `LCP element: ${lcp.html}`).not.toBe("CANVAS");
});

test("the header shows Medellín's local time", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("header [data-clock]")).toHaveText(/^\d{2}:\d{2}$/);
});

test("the point cloud holds still under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator(".pin-spacer")).toHaveCount(0);
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeGreaterThan(500);
  const first = await frameHash(page);
  await page.waitForTimeout(500);
  expect(await frameHash(page)).toBe(first);
  // A new route is one new still frame.
  await tab(page, "stack").click();
  await expect.poll(() => frameHash(page)).not.toBe(first);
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
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});
