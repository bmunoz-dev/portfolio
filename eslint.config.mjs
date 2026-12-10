import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import astro from "eslint-plugin-astro";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores([
    ".astro/**", "dist/**", "dist-fixtures/**", ".vercel/**",
    ".next*/**", "next-env.d.ts", ".agents/**", ".claude/**", ".superpowers/**",
    "**/.taste-skill/**", ".lighthouseci/**", "playwright-report/**", "test-results/**",
  ]),
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  { files: ["scripts/build-cv.mjs"], languageOptions: { globals: globals.browser } },
  { files: ["**/*.{ts,tsx,mts}"], extends: [tseslint.configs.recommended] },
  {
    files: ["src/**/*.tsx"],
    plugins: { "react-hooks": reactHooks },
    rules: {
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "warn",
    },
  },
  ...astro.configs.recommended,
]);
