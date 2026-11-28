import { expect, test, type Page } from "@playwright/test";

const body = (status: "ONLINE" | "DEGRADED") => ({
  status,
  version: "0.0.0-test",
  uptimeSeconds: 42,
  timestamp: new Date().toISOString(),
  dependencies: {
    database: { status: "up", latencyMs: 2 },
    github: { status: status === "ONLINE" ? "up" : "down", lastSyncAt: null },
  },
});

async function mockStatus(page: Page, status: "ONLINE" | "DEGRADED") {
  await page.route("**/status", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify(body(status)),
    }),
  );
}

test("shows ONLINE + ALL SYSTEMS NOMINAL", async ({ page }) => {
  await mockStatus(page, "ONLINE");
  await page.goto("/en");
  await expect(page.locator("[data-status-foot]")).toHaveText("ALL SYSTEMS NOMINAL");
  await expect(page.locator("[data-status-foot]")).toHaveAttribute("data-state", "online");
  await expect(page.locator("[data-status-dot]")).toHaveAttribute("data-state", "online");
  await expect(page.locator("[data-status-text]")).toHaveText("ONLINE");
});

test("shows PARTIAL OUTAGE when DEGRADED", async ({ page }) => {
  await mockStatus(page, "DEGRADED");
  await page.goto("/en");
  await expect(page.locator("[data-status-foot]")).toHaveText("PARTIAL OUTAGE");
  await expect(page.locator("[data-status-dot]")).toHaveAttribute("data-state", "degraded");
});

test("renders immediately and goes OFFLINE when the API hangs", async ({ page }) => {
  await page.route("**/status", () => {}); // never fulfil
  await page.goto("/en");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("[data-status-foot]")).toHaveText("CHECKING SYSTEMS…");
  await expect(page.locator("[data-status-dot]")).toHaveAttribute("data-state", "checking");
  await expect(page.locator("[data-status-foot]")).toHaveText("BACKEND UNREACHABLE", { timeout: 4000 });
  await expect(page.locator("[data-status-dot]")).toHaveAttribute("data-state", "offline");
});

test("goes OFFLINE when the API answers 500", async ({ page }) => {
  await page.route("**/status", (route) => route.fulfill({ status: 500, headers: { "access-control-allow-origin": "*" }, body: "" }));
  await page.goto("/en");
  await expect(page.locator("[data-status-foot]")).toHaveText("BACKEND UNREACHABLE");
});

test("degraded dot has no running animation under reduced motion @reduced", async ({ page }) => {
  await mockStatus(page, "DEGRADED");
  await page.goto("/en");
  const dot = page.locator("[data-status-dot]");
  await expect(dot).toHaveAttribute("data-state", "degraded");
  const info = await dot.evaluate((el) => ({
    name: getComputedStyle(el).animationName,
    running: el.getAnimations().length,
  }));
  expect(info.name).toBe("none");
  expect(info.running).toBe(0);
});
