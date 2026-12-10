/** Empty values fall back. Trim trailing slashes so callers can safely append paths. */
const trim = (url: string) => url.replace(/\/+$/, "");

/** Canonical origin for metadata, sitemap and robots. */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return trim(import.meta.env.PUBLIC_SITE_URL || import.meta.env.NEXT_PUBLIC_SITE_URL ||
    (vercel ? `https://${vercel}` : "") || "http://localhost:3000");
}

/** Astro inlines public values at build time. Existing deployments can keep the legacy name. */
export function apiUrl(): string {
  return trim(import.meta.env.PUBLIC_API_URL || import.meta.env.NEXT_PUBLIC_API_URL || "http://localhost:3001");
}

/** Rejects a Vercel production build that would ship live widgets pointing at localhost. */
export function assertProductionEnv(env: Record<string, string | undefined> = process.env): void {
  if (env.VERCEL_ENV === "production" && !env.PUBLIC_API_URL && !env.NEXT_PUBLIC_API_URL) {
    throw new Error("PUBLIC_API_URL is required for Vercel production builds. Set it to the deployed companion API URL.");
  }
}
