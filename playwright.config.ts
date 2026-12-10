import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  // Own port, so a running `pnpm dev` on :3000 is never reused by mistake.
  use: { baseURL: "http://localhost:3300" },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"] },
      grepInvert: /@mobile|@reduced|@fixtures/,
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      grep: /@mobile/,
    },
    {
      name: "reduced",
      use: {
        ...devices["Desktop Chrome"],
        contextOptions: { reducedMotion: "reduce" },
      },
      grep: /@reduced/,
    },
    {
      name: "fixtures",
      use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:3100" },
      grep: /@fixtures/,
    },
  ],
  webServer: [
    {
      // CI builds in an earlier step; locally the e2e run builds for itself.
      command: process.env.CI ? "pnpm exec astro preview --port 3300" : "pnpm build && pnpm exec astro preview --port 3300",
      url: "http://localhost:3300",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      // Astro prerenders the published pages, so the fixture server has its own build output.
      command: "pnpm build:fixtures && pnpm start:fixtures",
      url: "http://localhost:3100",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
