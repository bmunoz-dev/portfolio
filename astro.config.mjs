import { globSync } from "node:fs";
import node from "@astrojs/node";
import react from "@astrojs/react";
import vercel from "@astrojs/vercel";
import { defineConfig } from "astro/config";
import { loadEnv } from "vite";
import { assertProductionEnv } from "./src/lib/env";

const env = loadEnv(process.argv.includes("dev") ? "development" : "production", process.cwd(), "");
assertProductionEnv(env);

export default defineConfig({
  adapter: process.env.VERCEL === "1"
    ? vercel({ includeFiles: globSync("content/**/*.{json,mdx}") })
    : node({ mode: "standalone" }),
  integrations: [react()],
  server: { port: 3000 },
  trailingSlash: "never",
  vite: {
    envPrefix: ["PUBLIC_", "NEXT_PUBLIC_"],
    ssr: { noExternal: ["gsap"] },
  },
});
