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


/**
 * Scrolls the project cards into view until they show `text`. The pinned hero adds height as it hydrates, which can
 * push About back out of view after a single scroll.
 */
async function showProjects(page: Page, text: string) {
  const slot = page.locator("#projects-slot");
  await expect(async () => {
    await slot.scrollIntoViewIfNeeded();
    await expect(slot).toContainText(text, { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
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

test("falls back to email when backend is offline", async ({ page }) => {
  await page.route("**/status", (r) => r.abort());
  await page.goto("/en");
  await expect(page.locator('#contact-form-slot input[name="email"]')).toBeDisabled();
  await expect(page.locator('#contact-form-slot a[href^="mailto:"]')).toBeVisible();
});

test("project cards fill in with each project's commits", async ({ page }) => {
  await page.route("**/activity/projects", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(projects) }));
  await page.goto("/en");
  await showProjects(page, "+1.2k");
  await expect(page.locator('#projects-slot [data-project="nexus-soft"]')).toContainText("123");
  await expect(page.locator("#projects-slot [data-cell]")).toHaveCount(4 * 112);
  await expect(page.locator('#projects-slot [data-project="anderp"] a')).toHaveAttribute("href", "/en/drops/anderp");
});

test("project cards show an offline note on 503", async ({ page }) => {
  await page.route("**/activity/projects", (r) => r.fulfill({ status: 503, headers: cors, body: "" }));
  await page.goto("/en");
  await showProjects(page, "API OFFLINE");
});

test("project cards keep the same height when offline", async ({ page }) => {
  const height = async (status: number) => {
    await page.unroute("**/activity/projects").catch(() => {});
    await page.route("**/activity/projects", (r) =>
      status === 200
        ? r.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(projects) })
        : r.fulfill({ status, headers: cors, body: "" }),
    );
    await page.goto("/en");
    await showProjects(page, status === 200 ? "+1.2k" : "API OFFLINE");
    return (await page.locator("#projects-slot > div").boundingBox())!.height;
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

  const res = await page.goto("/en");
  expect(await res!.text()).toContain("CHECKING SYSTEMS…");
  const foot = page.locator("[data-status-foot]");
  const email = page.locator('#contact-form-slot input[name="email"]');
  await showProjects(page, "API OFFLINE");
  await expect(foot).toHaveText("BACKEND UNREACHABLE");
  await expect(email).toBeDisabled();

  const started = Date.now();
  await expect(foot).toHaveText("ALL SYSTEMS NOMINAL", { timeout: 13_000 });
  expect(Date.now() - started).toBeLessThan(13_000);
  expect(await page.evaluate(() => (window as unknown as { __foot: string[] }).__foot)).toEqual(["offline", "online"]);
  await expect(email).toBeEnabled();
  await expect(page.locator('#contact-form-slot a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator('#projects-slot [data-project="nexus-soft"]')).toContainText("123");
  expect(statusCalls).toBe(3);
  expect(projectCalls).toBe(2);
});

test("a 200 {} from /activity/projects shows the offline note and keeps the page", async ({ page }) => {
  await page.route("**/activity/projects", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: "{}" }));
  await page.goto("/en");
  await showProjects(page, "API OFFLINE");
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator("#contact-form-slot form")).toBeVisible();
});

test("a 200 {} from /status reads BACKEND UNREACHABLE, not CHECKING forever", async ({ page }) => {
  await page.route("**/status", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: "{}" }));
  await page.goto("/en");
  await expect(page.locator("[data-status-foot]")).toHaveText("BACKEND UNREACHABLE");
  await expect(page.locator("[data-status-dot]")).toHaveAttribute("data-state", "offline");
});
