import { expect, type Page, test } from "@playwright/test";

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };

const days = Array.from({ length: 112 }, (_, i) => ({ date: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`, count: i % 5, level: i % 5 }));
const project = (id: string, commits: number) => ({
  id,
  repo: `me/${id}`,
  commits,
  lastCommitAt: new Date().toISOString(),
  additions: 1200,
  deletions: 300,
  days,
  types: { feat: 1, fix: 1, docs: 1, test: 1, other: 1 },
  areas: { code: 60, tests: 30, docs: 10, styles: 0, config: 0 },
  languages: [{ ext: "ts", lines: 100 }],
  detailedCommits: commits,
});
const projects = {
  windowDays: 112,
  projects: [project("nexus-soft", 123), project("anderp", 45), project("portfolio", 6), project("portfolio-api", 7)],
  fetchedAt: new Date().toISOString(),
  stale: false,
};


async function showProjects(page: Page, text: string) {
  const activity = page.getByRole("region", { name: "GitHub activity" });
  await activity.scrollIntoViewIfNeeded();
  await expect(activity).toContainText(text);
  return activity;
}

test("submits and shows the sent state", async ({ page }) => {
  let posted: Record<string, string> | undefined;
  await page.route("**/status", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: cors,
      body: JSON.stringify({
        status: "ONLINE",
        version: "t",
        uptimeSeconds: 1,
        timestamp: new Date().toISOString(),
        dependencies: { database: { status: "up", latencyMs: 1 }, github: { status: "up", lastSyncAt: null } },
      }),
    }),
  );
  await page.route("**/contact", (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    posted = route.request().postDataJSON();
    return route.fulfill({ status: 202, contentType: "application/json", headers: cors, body: JSON.stringify({ received: true }) });
  });
  await page.goto("/en");
  const slot = page.locator("#contact-form-slot");
  await slot.getByLabel("Name", { exact: true }).fill("Ada Lovelace");
  await slot.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await slot.getByLabel("Message", { exact: true }).fill("Hello, I like your portfolio");
  await slot.getByRole("button", { name: "Send message" }).click();
  await expect(slot.getByRole("status")).toHaveText("Message sent. Thanks, I'll be in touch.");
  expect(posted).toMatchObject({ name: "Ada Lovelace", email: "ada@example.com", website: "" });
});

for (const [locale, title, action] of [
  ["en", "OUT OF SERVICE", "Write to me by email"],
  ["es", "FUERA DE SERVICIO", "Escríbeme por correo"],
] as const) {
  test(`shows the closure plate with a direct email link in ${locale}`, async ({ page }) => {
    await page.route("**/status", (r) => r.abort());
    await page.goto(`/${locale}`);
    const slot = page.locator("#contact-form-slot");
    await expect(slot.getByRole("heading", { name: title })).toBeVisible();
    await expect(slot.getByRole("link", { name: action })).toHaveAttribute("href", "mailto:bayrol.dev@gmail.com");
    await expect(slot.getByRole("textbox")).toHaveCount(0);
    await expect(slot.getByRole("button")).toHaveCount(0);
  });
}

test("a drop links to its case and only the matching repositories have activity", async ({ page }) => {
  let calls = 0;
  await page.route("**/activity/projects", (r) => {
    calls++;
    return r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(projects) });
  });
  await page.setViewportSize({ width: 700, height: 900 }); // Unpinned cards.
  await page.goto("/en#about");
  await expect(page.locator("#about [data-project]")).toHaveCount(0);
  expect(calls).toBe(0);

  await page.locator('[data-drop] a[href="/en/drops/portfolio"]').click();
  await expect(page).toHaveURL(/\/en\/drops\/portfolio$/);
  const activity = await showProjects(page, "+1.2k");
  await expect(activity.locator("[data-project]")).toHaveCount(2);
  await expect(activity.locator('[data-project="portfolio"]')).toContainText("6 commits");
  await expect(activity.locator('[data-project="portfolio-api"]')).toContainText("7 commits");
  await expect(activity.locator("[data-cell]")).toHaveCount(2 * 112);
  expect(calls).toBe(1);
});

test("case activity shows an offline note on 503", async ({ page }) => {
  await page.route("**/activity/projects", (r) => r.fulfill({ status: 503, headers: cors, body: "" }));
  await page.goto("/en/drops/nexus-soft");
  await showProjects(page, "API OFFLINE");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Nexus Soft");
});

test("case activity keeps its height when offline", async ({ page }) => {
  const height = async (status: number) => {
    await page.unroute("**/activity/projects").catch(() => {});
    await page.route("**/activity/projects", (r) =>
      status === 200
        ? r.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(projects) })
        : r.fulfill({ status, headers: cors, body: "" }),
    );
    await page.goto("/en/drops/nexus-soft");
    const activity = await showProjects(page, status === 200 ? "+1.2k" : "API OFFLINE");
    return (await activity.boundingBox())!.height;
  };
  const ready = await height(200);
  const offline = await height(503);
  expect(Math.abs(ready - offline)).toBeLessThanOrEqual(1);
});

test("recovers from a cold API: retries soon after failures, then goes online", async ({ page }) => {
  // Record every state the status foot goes through after the server-rendered CHECKING.
  await page.addInitScript(() => {
    const w = window as unknown as { __foot: string[] };
    w.__foot = [];
    new MutationObserver((list) => {
      for (const m of list) {
        const el = m.target as Element;
        const v = el.getAttribute("data-state");
        if (el.hasAttribute("data-status-foot") && v && w.__foot.at(-1) !== v) w.__foot.push(v);
      }
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ["data-state"] });
  });
  let statusCalls = 0;
  await page.route("**/status", (route) => {
    statusCalls++;
    if (statusCalls <= 2) return route.abort();
    return route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: cors,
      body: JSON.stringify({
        status: "ONLINE",
        version: "t",
        uptimeSeconds: 1,
        timestamp: new Date().toISOString(),
        dependencies: { database: { status: "up", latencyMs: 1 }, github: { status: "up", lastSyncAt: null } },
      }),
    });
  });
  let projectCalls = 0;
  await page.route("**/activity/projects", (route) => {
    projectCalls++;
    return projectCalls === 1
      ? route.fulfill({ status: 503, headers: cors, body: "" })
      : route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(projects) });
  });

  const res = await page.goto("/en/drops/nexus-soft");
  expect(await res!.text()).toContain("CHECKING SYSTEMS…");
  const foot = page.locator("[data-status-foot]");
  const activity = await showProjects(page, "API OFFLINE");
  await expect(foot).toHaveText("BACKEND UNREACHABLE");

  const started = Date.now();
  await expect(foot).toHaveText("ALL SYSTEMS NOMINAL", { timeout: 13_000 });
  expect(Date.now() - started).toBeLessThan(13_000);
  expect(await page.evaluate(() => (window as unknown as { __foot: string[] }).__foot)).toEqual(["offline", "online"]);
  await expect(activity).not.toContainText("API OFFLINE");
  await expect(activity.locator('[data-project="nexus-soft"]')).toContainText("123 commits");
  expect(statusCalls).toBe(3);
  expect(projectCalls).toBe(2);
});

test("a 200 {} from /activity/projects shows the offline note and keeps the page", async ({ page }) => {
  await page.route("**/activity/projects", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: "{}" }));
  await page.goto("/en/drops/nexus-soft");
  await showProjects(page, "API OFFLINE");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Architecture" })).toBeVisible();
});

test("a 200 {} from /status reads BACKEND UNREACHABLE, not CHECKING forever", async ({ page }) => {
  await page.route("**/status", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: "{}" }));
  await page.goto("/en");
  await expect(page.locator("[data-status-foot]")).toHaveText("BACKEND UNREACHABLE");
  await expect(page.locator("[data-status-dot]")).toHaveAttribute("data-state", "offline");
});

// ---------- Contact · Sello: the word fills while the message goes out ----------
const letters = (page: Page) => page.locator("[data-contact-word] [data-letter]");
const INK = "rgb(241, 235, 245)";
const EMPTY = "rgba(0, 0, 0, 0)";

async function sendContact(page: Page, contactStatus: number) {
  await page.route("**/status", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: cors,
      body: JSON.stringify({
        status: "ONLINE",
        version: "t",
        uptimeSeconds: 1,
        timestamp: new Date().toISOString(),
        dependencies: { database: { status: "up", latencyMs: 1 }, github: { status: "up", lastSyncAt: null } },
      }),
    }),
  );
  await page.route("**/contact", (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    return route.fulfill({ status: contactStatus, contentType: "application/json", headers: cors, body: JSON.stringify({ received: contactStatus < 300 }) });
  });
  await page.goto("/en");
  const slot = page.locator("#contact-form-slot");
  await slot.getByLabel("Name", { exact: true }).fill("Ada Lovelace");
  await slot.getByLabel("Email", { exact: true }).fill("ada@example.com");
  await slot.getByLabel("Message", { exact: true }).fill("Hello, I like your portfolio");
  await slot.getByRole("button", { name: "Send message" }).click();
  return slot;
}

test("the word fills while the message goes out and stays filled when it lands", async ({ page }) => {
  await sendContact(page, 202);
  await expect(letters(page).last()).toHaveCSS("color", INK);
  await expect(letters(page).first()).toHaveCSS("color", INK);
});

test("the word empties again when the send fails", async ({ page }) => {
  const slot = await sendContact(page, 500);
  await expect(slot.getByRole("status")).toHaveText("Something went wrong. Please try again.");
  await expect(letters(page).first()).toHaveCSS("color", EMPTY);
});

test("the word stays outlined while the API is down", async ({ page }) => {
  await page.route("**/status", (r) => r.abort());
  await page.goto("/en");
  await expect(page.locator("#contact-form-slot").getByRole("heading", { name: "OUT OF SERVICE" })).toBeVisible();
  await expect(letters(page).first()).toHaveCSS("color", EMPTY);
});

test("letters change at once under reduced motion @reduced", async ({ page }) => {
  await page.goto("/en");
  await expect(letters(page).first()).toHaveCSS("transition-duration", "0s");
});
