import { expect, test, type Page } from "@playwright/test";

async function focusPublishedCard(page: Page) {
  const link = page.locator('[data-drop][data-status="published"] a');
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    if (await link.evaluate((el) => el === document.activeElement)) break;
  }
  await expect(link).toBeFocused();
  return link;
}

test("published drop renders its case study @fixtures", async ({ page }) => {
  await page.goto("/en/drops/fixture-drop");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/fixture/i);
  await expect(page.getByRole("heading", { level: 2, name: /architecture|arquitectura/i })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Architecture" })).toHaveAttribute("id", "architecture");
  await expect(page.getByText("-63%")).toBeVisible();
  const repo = page.getByRole("link", { name: /repo/i }).first();
  await expect(repo).toHaveAttribute("target", "_blank");
  await expect(repo).toHaveAttribute("rel", /noopener/);
});

test("the Spanish case study renders its localized body @fixtures", async ({ page }) => {
  await page.goto("/es/drops/fixture-drop");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("heading", { level: 2, name: "Arquitectura" })).toBeVisible();
});

test("the home card of a published drop links to its case study @fixtures", async ({ page }) => {
  await page.goto("/en");
  const link = page.locator('[data-drop][data-status="published"] a');
  await expect(link).toHaveAttribute("href", "/en/drops/fixture-drop");
  await expect(link).toHaveAttribute("data-cursor", "viewDrop");
});

test("keyboard focus on a published drop card brings it on top of the stack @fixtures", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator(".pin-spacer:has([data-drops])")).toHaveCount(1);
  const link = await focusPublishedCard(page);
  // Let the deferred scroll, Lenis and the scrub settle.
  await page.waitForTimeout(1500);
  // The card sits fully inside the viewport (the browser's own scroll-into-view must not have won)...
  await expect(page.locator('[data-drop][data-status="published"]')).toBeInViewport({ ratio: 1 });
  // ...and it is the top-most element at its own centre, i.e. no other card covers it.
  const onTop = await link.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && el.contains(hit);
  });
  expect(onTop).toBe(true);
});

test("the language switch keeps the current case study @fixtures", async ({ page }) => {
  await page.goto("/en/drops/fixture-drop");
  await page.getByRole("list", { name: "Language" }).getByRole("link", { name: "ES" }).click();
  await expect(page).toHaveURL(/\/es\/drops\/fixture-drop$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.getByRole("list", { name: "Idioma" }).getByRole("link", { name: "EN" })).toHaveAttribute("href", "/en/drops/fixture-drop");
});

test("coming-soon and unknown slugs are styled 404s @fixtures", async ({ page }) => {
  for (const s of ["drop-03", "does-not-exist"]) {
    const r = await page.goto(`/en/drops/${s}`);
    expect(r?.status()).toBe(404);
    // The big outlined 404 (the JSON body in the terminal card also prints the 404 status code).
    await expect(page.locator("[data-error-code]")).toHaveText("404");
    await expect(page.locator("[data-error-code]")).toBeVisible();
    await expect(page.getByText("ERROR 404 · PAGE NOT FOUND")).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/en");
  }
});

const REAL_CASES = [
  {
    path: "/en/drops/portfolio",
    title: "Portfolio + API",
    number: "DROP 01",
    kind: "CASE STUDY",
    facts: ["100", "Lighthouse accessibility", "Astro", "NestJS"],
    toc: ["Problem", "Architecture", "Decisions & trade-offs", "Results", "Stack", "Links", "GitHub activity"],
    repo: null,
  },
  {
    path: "/es/drops/anderp",
    title: "andERP",
    number: "DROP 02",
    kind: "SIDE PROJECT",
    facts: ["NestJS", "Drizzle ORM", "PostgreSQL"],
    toc: ["Problema", "Arquitectura", "Decisiones y trade-offs", "Resultados", "Stack", "Links", "Actividad en GitHub"],
    repo: "https://github.com/bmunoz-dev/andERP",
  },
];

for (const c of REAL_CASES) {
  test(`real content: ${c.path} renders its title, spec card and table of contents`, async ({ page }) => {
    const r = await page.goto(c.path);
    expect(r?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(c.title);
    const spec = page.locator("[data-spec-card]");
    await expect(spec).toContainText(c.number);
    await expect(spec).toContainText(c.kind);
    for (const t of c.facts) await expect(spec).toContainText(t);
    const repo = spec.locator('a[href^="https://github.com"]');
    if (c.repo) {
      await expect(repo).toHaveAttribute("href", c.repo);
      await expect(repo).toHaveAttribute("target", "_blank");
    } else {
      await expect(repo).toHaveCount(0);
    }
    const lang = c.path.slice(1, 3);
    const toc = page.getByRole("navigation", { name: lang === "es" ? "En esta página" : "On this page" });
    expect(await toc.getByRole("link").allTextContents()).toEqual(c.toc);
    for (const name of c.toc) await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeAttached();
  });
}

test("an unknown path under a locale renders the styled 404", async ({ page }) => {
  const r = await page.goto("/en/nope");
  expect(r?.status()).toBe(404);
  await expect(page.getByText("ERROR 404 · PAGE NOT FOUND")).toBeVisible();
});

test("the Spanish 404 is localized", async ({ page }) => {
  const r = await page.goto("/es/drops/does-not-exist");
  expect(r?.status()).toBe(404);
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toBeVisible();
});

test("the first load skips the reveal; a client-side navigation plays it and keeps the cursor @fixtures", async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { __reveals: string[] };
    w.__reveals = [];
    new MutationObserver((list) => {
      for (const m of list) {
        const v = (m.target as Element).getAttribute("data-reveal");
        if (v) w.__reveals.push(v);
      }
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-reveal"] });
  });
  await page.goto("/en");
  const reveals = () => page.evaluate(() => (window as unknown as { __reveals: string[] }).__reveals);
  await page.waitForTimeout(300);
  expect(await reveals()).toEqual([]);
  const cursor = page.getByTestId("cursor");
  await page.evaluate(() => document.querySelector("[data-testid=\"cursor\"]")?.setAttribute("data-keep", "1"));
  // The card sits at the end of the pinned stack: reach it by keyboard, as a visitor would.
  await focusPublishedCard(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/en\/drops\/fixture-drop$/);
  await expect.poll(reveals).toEqual(["clip"]);
  await expect(cursor).toHaveAttribute("data-keep", "1");
});

test("client-side navigation under reduced motion fades instead of clipping @fixtures", async ({ browser }) => {
  const ctx = await browser.newContext({ reducedMotion: "reduce", baseURL: "http://localhost:3100" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    const w = window as unknown as { __reveals: string[] };
    w.__reveals = [];
    new MutationObserver((list) => {
      for (const m of list) {
        const v = (m.target as Element).getAttribute("data-reveal");
        if (v) w.__reveals.push(v);
      }
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-reveal"] });
  });
  await page.goto("/en");
  await focusPublishedCard(page);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/fixture-drop$/);
  await expect.poll(() => page.evaluate(() => (window as unknown as { __reveals: string[] }).__reveals)).toEqual(["fade"]);
  await ctx.close();
});
