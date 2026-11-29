import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    ".next-fixtures/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Local tooling, git-ignored: agent skills and throwaway probe builds.
    ".agents/**",
    ".claude/**",
    ".next-probe/**",
  ]),
]);

export default eslintConfig;
