import type { NextConfig } from "next";
import { assertProductionEnv } from "./src/lib/env";

// A Vercel production build without NEXT_PUBLIC_API_URL fails here instead of silently calling localhost.
assertProductionEnv();

const nextConfig: NextConfig = {
  // The e2e fixture build lives in its own directory so it never clobbers the regular build.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
