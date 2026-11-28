import { expect, test } from "@playwright/test";

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };

const days = Array.from({ length: 112 }, (_, i) => ({ date: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`, count: i % 5, level: i % 5 }));
const activity = { username: "x", totalContributions: 123, days, fetchedAt: new Date().toISOString(), stale: false };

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

test("activity renders 112 cells", async ({ page }) => {
  await page.route("**/activity", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(activity) }));
  await page.goto("/en");
  await page.locator("#activity-slot").scrollIntoViewIfNeeded();
  await expect(page.locator("#activity-slot [data-cell]")).toHaveCount(112);
  await expect(page.locator("#activity-slot")).toContainText("123 contributions · last 16 weeks");
});

test("activity shows an offline note on 503", async ({ page }) => {
  await page.route("**/activity", (r) => r.fulfill({ status: 503, headers: cors, body: "" }));
  await page.goto("/en");
  await page.locator("#activity-slot").scrollIntoViewIfNeeded();
  await expect(page.locator("#activity-slot")).toContainText("ACTIVITY FEED OFFLINE");
});

test("activity panel keeps the same height when offline", async ({ page }) => {
  const height = async (status: number) => {
    await page.unroute("**/activity").catch(() => {});
    await page.route("**/activity", (r) =>
      status === 200
        ? r.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(activity) })
        : r.fulfill({ status, headers: cors, body: "" }),
    );
    await page.goto("/en");
    await page.locator("#activity-slot").scrollIntoViewIfNeeded();
    await expect(page.locator("#activity-slot")).toContainText(status === 200 ? "contributions" : "ACTIVITY FEED OFFLINE");
    return (await page.locator("#activity-slot > div").boundingBox())!.height;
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
  let activityCalls = 0;
  await page.route("**/activity", (route) => {
    activityCalls++;
    return activityCalls === 1
      ? route.fulfill({ status: 503, headers: cors, body: "" })
      : route.fulfill({ status: 200, contentType: "application/json", headers: cors, body: JSON.stringify(activity) });
  });

  const res = await page.goto("/en");
  expect(await res!.text()).toContain("CHECKING SYSTEMS…");
  const foot = page.locator("[data-status-foot]");
  const email = page.locator('#contact-form-slot input[name="email"]');
  await page.locator("#activity-slot").scrollIntoViewIfNeeded();
  await expect(foot).toHaveText("BACKEND UNREACHABLE");
  await expect(email).toBeDisabled();
  await expect(page.locator("#activity-slot")).toContainText("ACTIVITY FEED OFFLINE");

  const started = Date.now();
  await expect(foot).toHaveText("ALL SYSTEMS NOMINAL", { timeout: 13_000 });
  expect(Date.now() - started).toBeLessThan(13_000);
  expect(await page.evaluate(() => (window as unknown as { __foot: string[] }).__foot)).toEqual(["offline", "online"]);
  await expect(email).toBeEnabled();
  await expect(page.locator('#contact-form-slot a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator("#activity-slot")).toContainText("123 contributions · last 16 weeks");
  expect(statusCalls).toBe(3);
  expect(activityCalls).toBe(2);
});

test("a 200 {} from /activity shows the offline note and keeps the page", async ({ page }) => {
  await page.route("**/activity", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: "{}" }));
  await page.goto("/en");
  await page.locator("#activity-slot").scrollIntoViewIfNeeded();
  await expect(page.locator("#activity-slot")).toContainText("ACTIVITY FEED OFFLINE");
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.locator("#contact-form-slot form")).toBeVisible();
});

test("a 200 {} from /status reads BACKEND UNREACHABLE, not CHECKING forever", async ({ page }) => {
  await page.route("**/status", (r) => r.fulfill({ status: 200, contentType: "application/json", headers: cors, body: "{}" }));
  await page.goto("/en");
  await expect(page.locator("[data-status-foot]")).toHaveText("BACKEND UNREACHABLE");
  await expect(page.locator("[data-status-dot]")).toHaveAttribute("data-state", "offline");
});
