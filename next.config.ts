import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The e2e fixture build lives in its own directory so it never clobbers the regular build.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
};

export default nextConfig;
