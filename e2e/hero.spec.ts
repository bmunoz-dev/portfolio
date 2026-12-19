import { expect, test, type Page } from "@playwright/test";
import en from "../src/i18n/dictionaries/en.json";
import { menuButton, openMenu } from "./menu";

const stars = (page: Page) => page.locator("[data-hero] canvas[data-stars]");
const name = (page: Page) => page.locator("[data-hero-name]");
/** A hash of the particle field's pixels: two equal frames give the same number. */
const frameHash = (page: Page) =>
  stars(page).evaluate((c) => {
    // The field draws in a worker (an OffscreenCanvas): copy what is on screen into a canvas we can read.
    const canvas = c as HTMLCanvasElement;
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    const g = copy.getContext("2d")!;
    g.drawImage(canvas, 0, 0);
    const d = g.getImageData(0, 0, copy.width, copy.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0;
    return h;
  });
/** How many pixels of the field are lit above the background. */
const litPixels = (page: Page) =>
  stars(page).evaluate((c) => {
    // The field draws in a worker (an OffscreenCanvas): copy what is on screen into a canvas we can read.
    const canvas = c as HTMLCanvasElement;
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    const g = copy.getContext("2d")!;
    g.drawImage(canvas, 0, 0);
    const d = g.getImageData(0, 0, copy.width, copy.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 40) n++;
    return n;
  });
/** Each letter's vertical scale, read from its transform. */
const scales = (page: Page) =>
  page.locator("[data-hero-name] [data-cell]").evaluateAll((els) =>
    els.map((el) => Number(/scaleY\(([\d.]+)\)/.exec((el as HTMLElement).style.transform)?.[1] ?? NaN)),
  );

test("the hero is one screen: role line, a button on each edge and the name across the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en");
  const hero = (await page.locator("[data-hero]").boundingBox())!;
  expect(hero.height).toBe(900);
  await expect(page.locator("[data-hero-tag]")).toHaveText(/Backend developer · Medellín, CO · Available on-site, hybrid or remote/);
  const projects = (await page.getByRole("link", { name: en.hero.projects }).boundingBox())!;
  const cv = (await page.getByRole("link", { name: en.hero.cv }).boundingBox())!;
  const mark = (await name(page).boundingBox())!;
  // Left button on the left content edge, right button on the right one, both just above the name.
  expect(Math.round(projects.x)).toBe(Math.round(mark.x));
  expect(Math.round(cv.x + cv.width)).toBe(Math.round(mark.x + mark.width));
  expect(projects.y + projects.height).toBeLessThanOrEqual(mark.y);
  expect(mark.y + mark.height).toBeLessThanOrEqual(hero.y + hero.height);
});

test("the name fills the width and every letter stays inside it", async ({ page }) => {
  await page.goto("/en");
  await expect(name(page)).toHaveAttribute("data-ready", "");
  const mark = (await name(page).boundingBox())!;
  const cells = await page.locator("[data-hero-name] [data-cell]").evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { l: r.left, r: r.right, t: r.top, b: r.bottom };
    }),
  );
  expect(cells).toHaveLength(11);
  for (const c of cells) {
    expect(c.l).toBeGreaterThanOrEqual(mark.x - 1);
    expect(c.r).toBeLessThanOrEqual(mark.x + mark.width + 1);
    expect(c.t).toBeGreaterThanOrEqual(mark.y - 1);
    expect(c.b).toBeLessThanOrEqual(mark.y + mark.height + 1);
  }
  // The last letter of each row ends on the right edge.
  expect(Math.max(...cells.slice(0, 6).map((c) => c.r))).toBeCloseTo(mark.x + mark.width, -1);
  expect(Math.max(...cells.slice(6).map((c) => c.r))).toBeCloseTo(mark.x + mark.width, -1);
});

test("the name moves only while the pointer hovers it, and settles back after", async ({ page }) => {
  await page.goto("/en");
  await expect(name(page)).toHaveAttribute("data-ready", "");
  await page.mouse.move(10, 300);
  await page.waitForTimeout(1300);
  const rest = await scales(page);
  await page.waitForTimeout(400);
  expect(await scales(page)).toEqual(rest);

  const mark = (await name(page).boundingBox())!;
  await page.mouse.move(mark.x + mark.width * 0.2, mark.y + mark.height / 2, { steps: 4 });
  await expect.poll(async () => (await scales(page))[1] - rest[1], { timeout: 3000 }).toBeGreaterThan(0.05);
  // The rise is soft: no letter more than a third taller or shorter than at rest.
  const hovered = await scales(page);
  hovered.forEach((s, i) => expect(Math.abs(s / rest[i] - 1)).toBeLessThan(0.34));

  await page.mouse.move(10, 300);
  await expect.poll(() => scales(page), { timeout: 5000 }).toEqual(rest);
});

test("the particle field keeps moving and is never the largest paint", async ({ page }) => {
  await page.goto("/en");
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeGreaterThan(500);
  const first = await frameHash(page);
  await expect.poll(() => frameHash(page), { timeout: 3000 }).not.toBe(first);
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

test("the menu shows Medellín's local time", async ({ page }) => {
  await page.goto("/en");
  await openMenu(page);
  await expect(page.locator("[data-menu-panel] [data-clock]")).toHaveText(/^\d{2}:\d{2}$/);
});

test("the field holds still and the name never waves under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(name(page)).toHaveAttribute("data-ready", "");
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeGreaterThan(500);
  const first = await frameHash(page);
  const rest = await scales(page);
  const mark = (await name(page).boundingBox())!;
  await page.mouse.move(mark.x + mark.width * 0.2, mark.y + mark.height / 2, { steps: 4 });
  await page.waitForTimeout(800);
  expect(await frameHash(page)).toBe(first);
  expect(await scales(page)).toEqual(rest);
});

test("on phones the hero fits the width and the buttons share one row @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(name(page)).toHaveAttribute("data-ready", "");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  const projects = (await page.getByRole("link", { name: en.hero.projects }).boundingBox())!;
  const cv = (await page.getByRole("link", { name: en.hero.cv }).boundingBox())!;
  expect(Math.abs(projects.y - cv.y)).toBeLessThan(2);
  expect(cv.x).toBeGreaterThan(projects.x + projects.width);
  // The hero fills the first screen, name included; MENÚ floats over its top right, clear of the role line.
  const hero = (await page.locator("[data-hero]").boundingBox())!;
  const vh = page.viewportSize()!.height;
  expect(Math.abs(hero.y)).toBeLessThan(1);
  expect(Math.abs(hero.height - vh)).toBeLessThan(2);
  const tag = (await page.locator("[data-hero-tag]").boundingBox())!;
  const menu = (await menuButton(page).boundingBox())!;
  expect(tag.x + tag.width).toBeLessThanOrEqual(menu.x);
  const mark = (await name(page).boundingBox())!;
  expect(mark.y + mark.height).toBeLessThanOrEqual(vh);
});

/** How many pixels of the field are well into the glow (red channel past 90). */
const brightPixels = (page: Page) =>
  stars(page).evaluate((c) => {
    // The field draws in a worker (an OffscreenCanvas): copy what is on screen into a canvas we can read.
    const canvas = c as HTMLCanvasElement;
    const copy = document.createElement("canvas");
    copy.width = canvas.width;
    copy.height = canvas.height;
    const g = copy.getContext("2d")!;
    g.drawImage(canvas, 0, 0);
    const d = g.getImageData(0, 0, copy.width, copy.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 90) n++;
    return n;
  });

/** Scrolls (natively) to `y` and lets Lenis settle. */
async function scrollTo(page: Page, y: number) {
  await page.evaluate((top) => window.scrollTo(0, top), y);
  await page.waitForFunction((top) => Math.abs(window.scrollY - top) < 2, y);
  await page.waitForTimeout(200);
}

test("scrolling flies the camera into the cloud, which stays in view while the hero's text scrolls away", async ({
  page,
}) => {
  await page.goto("/en");
  await expect.poll(() => litPixels(page), { timeout: 5000 }).toBeGreaterThan(500);
  const host = page.locator("[data-hero] [data-stars-host]");
  await expect(host).toHaveAttribute("data-flying", "");
  const rest = await brightPixels(page);

  // Three quarters of the way in (the flight ends once 45 % of the hero has gone): the glow has grown around us.
  const vh = page.viewportSize()!.height;
  await scrollTo(page, Math.round(vh * 0.3));
  await expect.poll(() => brightPixels(page), { timeout: 3000 }).toBeGreaterThan(rest * 2);
  // The field stays put in the viewport while the name has risen with the page.
  expect((await stars(page).boundingBox())!.y).toBe(0);
  expect((await name(page).boundingBox())!.y).toBeLessThan(vh * 0.62 - vh * 0.3 + 2);
  // The hero still cuts it at its bottom edge, where the drops begin.
  expect(await page.locator("[data-hero]").evaluate((el) => getComputedStyle(el).clipPath)).toBe("inset(0px)");

  // Back at the top the cloud is where it started.
  await scrollTo(page, 0);
  await expect.poll(() => brightPixels(page), { timeout: 3000 }).toBeLessThan(rest * 1.5);
});

test("the field never flies under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  const host = page.locator("[data-hero] [data-stars-host]");
  await expect(host).not.toHaveAttribute("data-flying");
  expect(await host.evaluate((el) => getComputedStyle(el).position)).toBe("absolute");
});

test("on phones the field scrolls with the hero instead of flying @mobile", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("[data-hero] [data-stars-host]")).not.toHaveAttribute("data-flying");
});
