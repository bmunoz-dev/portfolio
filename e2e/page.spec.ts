import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { getProfile } from "@/content/read";
import { linkLabel } from "@/lib/link-label";

const SECTIONS = ["work", "changelog", "material", "about", "contact"] as const;
const HEADERS = ["01 DROPS", "02 CHANGELOG", "03 MATERIAL", "04 ABOUT", "05 CONTACT"];

for (const lang of ["es", "en"]) {
  test(`${lang}: all five sections render`, async ({ page }) => {
    await page.goto(`/${lang}`);
    for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toBeVisible();
    for (const name of HEADERS) await expect(page.getByRole("heading", { level: 2, name })).toBeVisible();
    await expect(page.locator("[data-drop]")).toHaveCount(3);
    await expect(page.locator("[data-drop]").nth(0)).toContainText("DROP 01 · CASE STUDY");
    await expect(page.locator("[data-drop]").nth(1)).toContainText("DROP 02 · SIDE PROJECT");
    await expect(page.locator('[data-drop][data-status="coming-soon"]').first()).toContainText(
      "DROP 03 · COMING SOON",
    );
    await expect(page.locator("[data-changelog] [data-changelog-entry]").first()).toBeVisible();
    await expect(page.locator("#about #activity-slot")).toBeAttached();
    await expect(page.locator("#contact #contact-form-slot")).toBeAttached();
  });
}

const NAV = {
  es: ["Trabajo", "Experiencia", "Sobre mí", "Contacto"],
  en: ["Work", "Experience", "About", "Contact"],
};

for (const lang of ["es", "en"] as const) {
  test(`${lang}: nav links map to the right sections`, async ({ page }) => {
    await page.goto(`/${lang}`);
    const links = page.locator('header nav a[href^="#"]');
    const got = await links.evaluateAll((els) =>
      els.map((a) => [a.textContent?.trim(), a.getAttribute("href")]),
    );
    const hrefs = ["#work", "#changelog", "#about", "#contact"];
    expect(got).toEqual(NAV[lang].map((label, i) => [label, hrefs[i]]));
  });
}

test("coming-soon drops are not links", async ({ page }) => {
  await page.goto("/en");
  const soon = page.locator('[data-drop][data-status="coming-soon"]');
  await expect(soon).toHaveCount(1);
  await expect(soon.first()).toBeVisible();
  await expect(soon.locator("a")).toHaveCount(0);
  await expect(soon).toHaveAttribute("data-cursor", "comingSoon");
});

for (const lang of ["es", "en"] as const) {
  test(`${lang}: published drop cards link to their case studies`, async ({ page }) => {
    await page.goto(`/${lang}`);
    const published = page.locator('[data-drop][data-status="published"]');
    await expect(published).toHaveCount(2);
    const links = published.locator("a");
    expect(await links.evaluateAll((els) => els.map((a) => a.getAttribute("href")))).toEqual([
      `/${lang}/drops/portfolio`,
      `/${lang}/drops/anderp`,
    ]);
    for (const link of await links.all()) await expect(link).toHaveAttribute("data-cursor", "viewDrop");
    // The card itself carries no cursor label: the link inside does.
    for (const card of await published.all()) expect(await card.getAttribute("data-cursor")).toBeNull();
  });
}

test("nav shows the checking status and the hero foot is present", async ({ page }) => {
  await page.route("**/status", () => {}); // never fulfil: stays in checking
  await page.goto("/es");
  await expect(page.locator("nav [data-status-dot]")).toBeAttached();
  await expect(page.locator("header")).toContainText("VERIFICANDO");
  await expect(page.locator("[data-hero-foot] [data-status-foot]")).toHaveText("VERIFICANDO SISTEMAS…");
});

test("CV links resolve to a PDF in both locales", async ({ page, request }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}`);
    const href = await page.locator('[data-cursor="cv"]').first().getAttribute("href");
    expect(href).toBe(`/cv/BM_CV_${lang.toUpperCase()}.pdf`);
    const r = await request.get(href!);
    expect(r.status()).toBe(200);
    expect(r.headers()["content-type"]).toContain("application/pdf");
  }
});

test("footer links to the API docs", async ({ page }) => {
  await page.goto("/en");
  const link = page.locator("footer").getByRole("link", { name: /See this portfolio's API/ });
  await expect(link).toHaveAttribute("href", /\/docs$/);
});

test("no serious accessibility violations", async ({ page }) => {
  await page.goto("/en");
  const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact!))).toEqual([]);
});

test("keyboard reaches nav, CV and contact links with visible focus", async ({ page }) => {
  await page.goto("/en");
  await page.keyboard.press("Tab");
  await expect(page.locator(":focus")).toHaveCSS("outline-color", "rgb(155, 107, 255)");

  const reached = new Set<string>();
  for (let i = 0; i < 40; i++) {
    const info = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return null;
      return {
        inNav: !!el.closest("nav"),
        inContact: !!el.closest("#contact"),
        cursor: el.dataset.cursor ?? "",
        outline: getComputedStyle(el).outlineColor,
      };
    });
    if (info) {
      expect(info.outline).toBe("rgb(155, 107, 255)");
      if (info.inNav) reached.add("nav");
      if (info.cursor === "cv") reached.add("cv");
      if (info.inContact) reached.add("contact");
    }
    if (reached.size === 3) break;
    await page.keyboard.press("Tab");
  }
  expect([...reached].sort()).toEqual(["contact", "cv", "nav"]);
});

test("@mobile: no horizontal overflow and all sections visible", async ({ page }) => {
  for (const lang of ["es", "en"]) {
    await page.goto(`/${lang}`);
    const { scrollWidth, innerWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(scrollWidth).toBeLessThanOrEqual(innerWidth);
    for (const id of SECTIONS) await expect(page.locator(`#${id}`)).toBeVisible();
  }
});

test("@mobile: holds up at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/es");
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
  // SPEC label sits below the headline on small screens.
  const h1 = await page.locator("h1").boundingBox();
  const label = await page.locator("[data-spec-label]").boundingBox();
  expect(label!.y).toBeGreaterThanOrEqual(h1!.y + h1!.height);
});

test("material cards say where each item was used, in their own column on wide screens", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/en");
  const group = page.locator("[data-material-group]").first();
  await group.scrollIntoViewIfNeeded();
  const item = group.locator("li").first();
  await expect(item.locator("[data-material-usage]")).toHaveText("INTERNSHIP · PROJECTS");
  // Every item says where it was used, never for how long.
  const usages = await page.locator("[data-material-usage]").allTextContents();
  expect(usages).toHaveLength(12);
  for (const u of usages) expect(u).toMatch(/^(INTERNSHIP|PROJECTS|SENA)( · (INTERNSHIP|PROJECTS|SENA))*$/);
  await expect(page.locator("#material")).not.toContainText(/\bYRS?\b|\d+\s*years?/i);
  const name = (await item.locator("span").first().boundingBox())!;
  const usage = (await item.locator("[data-material-usage]").boundingBox())!;
  const card = (await group.boundingBox())!;
  // The usage sits at the right edge of the card, clear of the name and context.
  expect(usage.x).toBeGreaterThan(name.x + name.width);
  expect(card.x + card.width - (usage.x + usage.width)).toBeLessThan(40);
});

test("material usage labels are localized", async ({ page }) => {
  await page.goto("/es");
  const first = page.locator("[data-material-group]").first().locator("[data-material-usage]");
  await expect(first.nth(0)).toHaveText("PRÁCTICAS · PROYECTOS");
  await expect(first.nth(1)).toHaveText("SENA · PROYECTOS");
});

test("contact card shows readable links and copies the email", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/en");
  const card = page.locator("[data-contact-card]");
  await card.scrollIntoViewIfNeeded();
  const profile = getProfile("en");
  await expect(card.locator('a[href^="https://www.linkedin.com"], a[href^="https://linkedin.com"]')).toHaveText(new RegExp(linkLabel(profile.links.linkedin)));
  await expect(card.locator('a[href^="https://github.com"]')).toHaveText(new RegExp(linkLabel(profile.links.github)));
  await expect(card).not.toContainText("%");
  await expect(card).not.toContainText("https://");
  await card.getByRole("button", { name: /copy/i }).click();
  await expect(card.getByRole("button", { name: /copy/i })).toContainText("COPIED");
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(profile.email);
});
