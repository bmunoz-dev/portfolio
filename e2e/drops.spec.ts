import { expect, test, type Page } from "@playwright/test";
import { goViaMenu, openMenu } from "./menu";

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

test("cards stack like stories: each new card covers the previous one, and its info shows on the left", async ({ page }) => {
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
  // Dimmed by a black shade at 40% (looks like brightness(0.6), but only opacity moves).
  expect(Number(await c1.locator(":scope > [data-drop-shade]").evaluate((el) => getComputedStyle(el).opacity))).toBeCloseTo(0.4, 2);
  // The left column shows the info of the card on top, in place of the first one's.
  const infos = page.locator("[data-drop-info]");
  await expect(infos.nth(1)).toHaveAttribute("data-active", "");
  await expect.poll(() => infos.nth(1).evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(1);
  await expect.poll(() => infos.nth(0).evaluate((el) => Number(getComputedStyle(el).opacity))).toBe(0);
  // The section heading stays on screen for the whole pin, and the counter follows the card on top.
  await expect(page.getByRole("heading", { level: 2, name: "01 DROPS" })).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-drops-current]")).toHaveText("02");
  await expect(page.locator("[data-drops-kind]")).toHaveText("SIDE PROJECT");

  // ~85% in: the last card is on top and its bar is filling.
  await scrollIntoPin(page, 0.85);
  const late = await progress(page);
  expect(late[0]).toBe(1);
  expect(late[1]).toBe(1);
  expect(late[2]).toBeGreaterThan(0);
  await expect(page.locator("[data-drop]").nth(2)).toBeInViewport({ ratio: 1 });
  await expect(infos.nth(2)).toHaveAttribute("data-active", "");
  await expect(page.getByRole("heading", { level: 2, name: "01 DROPS" })).toBeInViewport({ ratio: 1 });
  await expect(page.locator("[data-drops-current]")).toHaveText("03");
  await expect(page.locator("[data-drops-kind]")).toHaveText("CASE STUDY");
});

test("the hero is not pinned: it scrolls away before the drops pin", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await expect(page.locator(".pin-spacer:has([data-hero])")).toHaveCount(0);
  const vh = page.viewportSize()!.height;
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(vh / 2));
  await page.waitForTimeout(800);
  // Half way the hero has moved up with the page, and the drops section starts right below it.
  const heroBox = (await page.locator("[data-hero]").boundingBox())!;
  expect(heroBox.y).toBeLessThan(-vh * 0.4);
  const top = await page.locator("#work").evaluate((el) => el.getBoundingClientRect().top);
  expect(Math.abs(top - (heroBox.y + heroBox.height))).toBeLessThan(2);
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

test("the Work menu link lands on the start of the drops stack", async ({ page }) => {
  await page.goto("/en");
  await expect(page.locator("html")).toHaveClass(/lenis/);
  await expect(dropsPin(page)).toHaveCount(1);
  await goViaMenu(page, "#work");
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

test("the Work menu link lands on the first card even when clicked from below the stack", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  await goViaMenu(page, "#work");
  await expect
    .poll(async () => page.locator("#work").evaluate((el) => Math.abs(el.getBoundingClientRect().top)), { timeout: 5000 })
    .toBeLessThan(4);
  // Coming back from the end, the scrubbed playhead needs a moment to settle on the first story.
  await expect.poll(async () => Math.max(...(await progress(page))), { timeout: 5000 }).toBeLessThan(0.05);
  await expect(page.locator("[data-drops-current]")).toHaveText("01");
});

/**
 * How much of its box each row of a card's name fills (row width / rows-box width), and whether any row runs past
 * its card. Waits until DropTitle has measured the name.
 */
async function rowFill(page: Page, index: number) {
  const card = page.locator("[data-drop]").nth(index);
  await expect(card.locator("h3[data-fit]")).toHaveCount(1);
  return card.evaluate((article) => {
    const box = article.querySelector<HTMLElement>("[data-rows]")!.getBoundingClientRect();
    const a = article.getBoundingClientRect();
    const rows = [...article.querySelectorAll<HTMLElement>("[data-row]")].map((r) => r.getBoundingClientRect());
    const wd = [...article.querySelectorAll<HTMLElement>("[data-row]")].map((r) => Number(r.style.getPropertyValue("--wd")));
    return {
      wd,
      fill: rows.map((r) => r.width / box.width),
      spills: rows.some((r) => r.right > a.right + 0.5 || r.left < a.left - 0.5 || r.top < box.top - 0.5),
    };
  });
}

/** Each row runs edge to edge, unless it is already as wide as Anybody goes (a short row when the height binds). */
const expectFilled = ({ fill, spills, wd }: { fill: number[]; spills: boolean; wd: number[] }) => {
  expect(spills).toBe(false);
  fill.forEach((f, i) => {
    expect(f).toBeLessThanOrEqual(1.001);
    if (wd[i] < 150) expect(f).toBeGreaterThan(0.95);
  });
};

test("the card on top sets its name edge to edge; the covered one is drawn in outline", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es");
  await expect(dropsPin(page)).toHaveCount(1);
  await scrollIntoPin(page, 0.05);
  expectFilled(await rowFill(page, 0));
  await scrollIntoPin(page, 0.55);
  const [c1, c2] = [page.locator("[data-drop]").nth(0), page.locator("[data-drop]").nth(1)];
  await expect(c1).toHaveAttribute("data-covered", "");
  await expect(c2).not.toHaveAttribute("data-covered");
  expect(await c1.locator("[data-row]").first().evaluate((r) => getComputedStyle(r).color)).toBe("rgba(0, 0, 0, 0)");
  expectFilled(await rowFill(page, 1));
});

test("the name is fitted again after the window is resized", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/es");
  await expect(dropsPin(page)).toHaveCount(1);
  await scrollIntoPin(page, 0.05);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(600);
  await scrollIntoPin(page, 0.05);
  expectFilled(await rowFill(page, 0));
});

test("on a phone every card's name fills its box, fully open @mobile", async ({ page }) => {
  await page.goto("/es");
  await page.locator("#work-title").scrollIntoViewIfNeeded();
  for (let i = 0; i < 3; i++) expectFilled(await rowFill(page, i));
});

test("with reduced motion every card's name fills its box, fully open @reduced", async ({ page }) => {
  await page.goto("/es");
  for (let i = 0; i < 3; i++) expectFilled(await rowFill(page, i));
});

test("shrinking the window mid-stack keeps every card inside the stage and every name inside its card", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 850 });
  await page.goto("/es");
  await expect(dropsPin(page)).toHaveCount(1);
  await scrollIntoPin(page, 0.85); // the first two cards are covered (scaled down) during the resize
  await page.setViewportSize({ width: 1000, height: 760 });
  await page.waitForTimeout(1000);
  const sizes = await page.locator("[data-drop]").evaluateAll((cards) =>
    cards.map((c) => {
      const box = c.querySelector<HTMLElement>("[data-rows]")!;
      const rows = [...c.querySelectorAll<HTMLElement>("[data-row]")];
      return { card: (c as HTMLElement).offsetWidth, box: box.clientWidth, widest: Math.max(...rows.map((r) => r.offsetWidth)) };
    }),
  );
  for (const s of sizes) {
    expect(s.card).toBeLessThanOrEqual(1000);
    expect(s.widest).toBeLessThanOrEqual(s.box + 1);
  }
  // Back to the first card: now on top at full scale, its name still fits.
  await scrollIntoPin(page, 0.05);
  expectFilled(await rowFill(page, 0));
});

for (const width of [375, 1000]) {
  test(`before it is measured (no JS) the name already fits its box at ${width}px`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto("/es");
    const over = await page.locator("[data-drop]").evaluateAll((cards) =>
      cards.flatMap((c) => {
        const box = c.querySelector<HTMLElement>("[data-rows]")!;
        const rows = [...c.querySelectorAll<HTMLElement>("[data-row]")];
        const tall = rows.reduce((h, r) => h + r.offsetHeight, 0);
        return rows.filter((r) => r.offsetWidth > box.clientWidth + 1).length || tall > box.clientHeight + 1 ? [c.textContent] : [];
      }),
    );
    expect(over).toEqual([]);
    await context.close();
  });
}

test("the keyboard ring on a drop card stands clear of the card's accent border", async ({ page }) => {
  await page.goto("/es");
  const link = page.locator("[data-drop] a").first();
  for (let i = 0; i < 40 && !(await link.evaluate((a) => a === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
  const offset = await link.evaluate((a) => parseFloat(getComputedStyle(a).outlineOffset));
  expect(offset).toBeGreaterThanOrEqual(6);
});

const bar = (page: Page) => page.locator("[data-drops-bar]");
const index = (page: Page) => bar(page).getByRole("link");

test("the bar rides up with the page and stays docked on top for the whole stack, clear of the nav", async ({ page }) => {
  for (const width of [1440, 1024]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/es");
    await expect(dropsPin(page)).toHaveCount(1);
    await expect(index(page)).toHaveText(["Portafolio + API", "andERP", "Nexus Soft"]);
    for (const [f, current] of [[0.05, 0], [0.55, 1], [0.95, 2]] as const) {
      await scrollIntoPin(page, f);
      const b = (await bar(page).boundingBox())!;
      expect(b.y).toBeGreaterThanOrEqual(0);
      expect(b.y).toBeLessThan(2);
      await expect(bar(page).locator("[data-drop-index][data-active]")).toHaveCount(1);
      await expect(index(page).nth(current)).toHaveAttribute("data-active", "");
    }
    const last = (await index(page).last().boundingBox())!;
    const lang = (await page.locator("header").getByRole("link", { name: /^(ES|Español)/i }).first().boundingBox())!;
    expect(last.x + last.width).toBeLessThan(lang.x);
    // The covered cards that peek out above the top one stay below the bar.
    const b = (await bar(page).boundingBox())!;
    expect((await page.locator("[data-drop]").first().boundingBox())!.y).toBeGreaterThan(b.y + b.height);
  }
});

test("an index entry brings its card on top, from the hero and from below the stack", async ({ page }) => {
  await page.goto("/es");
  await expect(dropsPin(page)).toHaveCount(1);
  await index(page).nth(1).click();
  await expect(page.locator("[data-drops-current]")).toHaveText("02", { timeout: 5000 });
  await expect(page.locator("[data-drop]").nth(1)).toBeInViewport({ ratio: 1 });
  await index(page).nth(2).click();
  await expect(page.locator("[data-drops-current]")).toHaveText("03", { timeout: 5000 });
  await index(page).nth(0).click();
  await expect(page.locator("[data-drops-current]")).toHaveText("01", { timeout: 5000 });
  await expect.poll(async () => (await bar(page).boundingBox())!.y, { timeout: 5000 }).toBeLessThan(2);

  // After the pin has played the section's own top sits at the end of its spacer: the link must not land there.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(800);
  await index(page).nth(1).dispatchEvent("click", { detail: 1 });
  await expect(page.locator("[data-drops-current]")).toHaveText("02", { timeout: 5000 });
  await expect(page.locator("[data-drop]").nth(1)).toBeInViewport({ ratio: 1 });
});

test("Enter on an index entry moves the focus to its card", async ({ page }) => {
  await page.goto("/es");
  await expect(dropsPin(page)).toHaveCount(1);
  await page.keyboard.press("Tab");
  await index(page).nth(2).focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("[data-drop]").nth(2).getByRole("link")).toBeFocused();
  await expect(page.locator("[data-drops-current]")).toHaveText("03", { timeout: 5000 });
  await expect(page.locator("[data-drop]").nth(2)).toBeInViewport({ ratio: 1 });
});

test("without the stack an index entry is a plain anchor to its card @reduced", async ({ page }) => {
  await page.goto("/es");
  await index(page).nth(2).click();
  await expect(page).toHaveURL(/#drop-nexus-soft$/);
  await expect(page.locator("[data-drop]").nth(2)).toBeInViewport({ ratio: 1 });
});

/** How far the bar has put itself together: its line's share of the width, and the heading's offset in pixels. */
const assembly = (page: Page) =>
  bar(page).evaluate((el) => {
    const matrix = (t: string) => new DOMMatrix(t === "none" ? undefined : t);
    return {
      line: matrix(getComputedStyle(el, "::after").transform).a,
      heading: Math.round(matrix(getComputedStyle(el.querySelector("h2")!).transform).f),
      open: Number(document.querySelector<HTMLElement>("[data-drop]")!.style.getPropertyValue("--open") || 1),
    };
  });

test("nothing of the drops shows on the first screen; the section puts itself together with the scroll", async ({ page }) => {
  await page.goto("/es");
  await expect(dropsPin(page)).toHaveCount(1);
  await expect(page.locator("#work")).not.toBeInViewport();
  const vh = page.viewportSize()!.height;
  const at = async (f: number) => {
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(vh * f));
    await page.waitForTimeout(500);
    return assembly(page);
  };
  expect(await at(0)).toEqual({ line: 0, heading: 76, open: 0 });
  const mid = await at(0.4);
  expect(mid.line).toBeGreaterThan(0.4);
  expect(mid.line).toBeLessThan(1);
  expect(mid.open).toBeLessThan(0.5);
  expect(await at(0.85)).toEqual({ line: 1, heading: 0, open: 1 });
  expect(await at(0)).toEqual({ line: 0, heading: 76, open: 0 });
});

test("with reduced motion the bar is whole from the start @reduced", async ({ page }) => {
  await page.goto("/es");
  expect(await assembly(page)).toEqual({ line: 1, heading: 0, open: 1 });
});

test("on a phone the bar is the heading alone, drawn by the scroll, and goes away with the page @mobile", async ({ page }) => {
  await page.goto("/es");
  await expect(bar(page)).not.toBeInViewport();
  expect((await assembly(page)).line).toBe(0);
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 0.8));
  await expect.poll(() => assembly(page)).toEqual({ line: 1, heading: 0, open: 1 });
  await expect(bar(page)).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("heading", { level: 2, name: "01 DROPS" })).toBeVisible();
  await expect(bar(page).getByRole("navigation")).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2));
  await expect(bar(page)).not.toBeInViewport();
});

test("a drop's back link lands on that drop's story in the stack", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await index(page).nth(1).click();
  await expect(page.locator("[data-drops-current]")).toHaveText("02", { timeout: 5000 });
  const card = page.locator("[data-drop]").nth(1);
  const slug = (await card.getAttribute("id"))!.replace(/^drop-/, "");
  await card.locator("a").first().click();
  await expect(page).toHaveURL(new RegExp(`/en/drops/${slug}$`));
  // Back is a client-side navigation: the pin-spacer only gets its height after the browser scrolled to the anchor.
  await page.getByRole("link", { name: /All drops/ }).click();
  await expect(page).toHaveURL(new RegExp(`/en#drop-${slug}$`));
  await expect(page.locator("[data-drops-current]")).toHaveText("02", { timeout: 5000 });
  await expect(page.locator("[data-drop]").nth(1)).toBeInViewport({ ratio: 1 });
});

test("the language switch opens the other locale on the drop on top", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  await index(page).nth(1).click();
  await expect(page.locator("[data-drops-current]")).toHaveText("02", { timeout: 5000 });
  const slug = (await page.locator("[data-drop]").nth(1).getAttribute("id"))!;
  await page.getByRole("list", { name: "Language" }).first().getByRole("link", { name: "ES" }).click();
  await expect(page).toHaveURL(new RegExp(`/es#${slug}$`));
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("[data-drops-current]")).toHaveText("02", { timeout: 5000 });
  await expect(page.locator("[data-drop]").nth(1)).toBeInViewport({ ratio: 1 });
});

test("the language switch keeps the menu open and the drop on top under it", async ({ page }) => {
  await page.goto("/en");
  await expect(dropsPin(page)).toHaveCount(1);
  // Scrolled there by hand, not through the index.
  await scrollIntoPin(page, 0.92);
  await expect(page.locator("[data-drops-current]")).toHaveText("03", { timeout: 5000 });
  const slug = (await page.locator("[data-drop]").nth(2).getAttribute("id"))!;
  await openMenu(page);
  await page.getByRole("list", { name: "Language" }).first().getByRole("link", { name: "ES" }).click();
  await expect(page).toHaveURL(new RegExp(`/es#${slug}$`));
  // The menu stays open on the Spanish page; the drop is on top under it.
  await expect(page.locator("[data-menu-button]")).toHaveAttribute("aria-expanded", "true");
  await page.locator("[data-menu-button]").click();
  await expect(page.locator("[data-drops-current]")).toHaveText("03", { timeout: 5000 });
  await expect(page.locator("[data-drop]").nth(2)).toBeInViewport({ ratio: 1 });
});

test("the anchor a page opened on is not landed on again after a resize", async ({ page }) => {
  await page.goto("/en#contact");
  await expect(dropsPin(page)).toHaveCount(1);
  await scrollIntoPin(page, 0.5);
  // Narrow (the pin is taken down) and wide again (it is set up anew).
  await page.setViewportSize({ width: 700, height: 720 });
  await expect(dropsPin(page)).toHaveCount(0);
  await page.setViewportSize({ width: 1280, height: 720 });
  await expect(dropsPin(page)).toHaveCount(1);
  await page.waitForTimeout(800);
  const contact = await page.locator("#contact").evaluate((el) => el.getBoundingClientRect().top);
  expect(contact).toBeGreaterThan(720);
});

test("on a phone the menu band lets a tap through to the drop page's back link @mobile", async ({ page }) => {
  await page.goto("/en/drops/anderp");
  const back = page.locator('a[data-cursor="back"]').first();
  const box = (await back.boundingBox())!;
  // The back link sits inside the band's 64px; a tap on it must reach it, not the band.
  expect(box.y).toBeLessThan(64);
  await page.touchscreen.tap(box.x + 4, box.y + box.height / 2);
  await expect(page).toHaveURL(/\/en#drop-anderp$/);
});
