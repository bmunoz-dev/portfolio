import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL: "http://localhost:3000" },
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
      command: process.env.CI ? "pnpm start" : "pnpm build && pnpm start",
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
    {
      // A Next build bakes the content in (SSG), so the fixture server has its own build output.
      command: "pnpm build:fixtures && pnpm start:fixtures",
      url: "http://localhost:3100",
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
