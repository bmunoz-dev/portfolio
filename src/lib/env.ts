/**
 * The one place that reads URL env vars. `||` (not `??`) so an empty value also falls back; trailing slashes
 * are trimmed so callers can append paths. NEXT_PUBLIC_* are read literally so Next inlines them on the client.
 */
const trim = (url: string) => url.replace(/\/+$/, "");

/** Canonical site origin (metadata, sitemap, robots, OG). Server-side only: the Vercel fallback is not public. */
export function siteUrl(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return trim(process.env.NEXT_PUBLIC_SITE_URL || (vercel ? `https://${vercel}` : "") || "http://localhost:3000");
}

/** Base URL of the companion API. */
export function apiUrl(): string {
  return trim(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001");
}

/** Fails a Vercel production build that would otherwise ship live widgets pointing at localhost. */
export function assertProductionEnv(env: Record<string, string | undefined> = process.env): void {
  if (env.VERCEL_ENV === "production" && !env.NEXT_PUBLIC_API_URL) {
    throw new Error(
      "NEXT_PUBLIC_API_URL is not set for this production build (VERCEL_ENV=production). " +
        "Set it to the deployed companion API URL; without it the live widgets would call http://localhost:3001.",
    );
  }
}
