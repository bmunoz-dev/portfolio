import type { Page } from "@playwright/test";

const statusCors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" };

/** The API up (an open form) or down (the closure plate). */
export async function mockStatus(page: Page, api: "online" | "offline") {
  await page.route("**/status", (route) =>
    api === "offline"
      ? route.abort()
      : route.fulfill({
          status: 200,
          contentType: "application/json",
          headers: statusCors,
          body: JSON.stringify({
            status: "ONLINE",
            version: "t",
            uptimeSeconds: 1,
            timestamp: new Date().toISOString(),
            dependencies: { database: { status: "up", latencyMs: 1 }, github: { status: "up", lastSyncAt: null } },
          }),
        }),
  );
}
