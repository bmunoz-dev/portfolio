import { afterEach, describe, expect, it, vi } from "vitest";
import { apiUrl, assertProductionEnv, siteUrl } from "./env";

afterEach(() => vi.unstubAllEnvs());

describe("siteUrl", () => {
  it("uses NEXT_PUBLIC_SITE_URL without trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://bm.example.com//");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "ignored.vercel.app");
    expect(siteUrl()).toBe("https://bm.example.com");
  });

  it("falls back to the Vercel production domain when the site URL is unset or empty", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "portfolio.vercel.app");
    expect(siteUrl()).toBe("https://portfolio.vercel.app");
  });

  it("falls back to localhost:3000 when nothing is set", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "");
    vi.stubEnv("VERCEL_PROJECT_PRODUCTION_URL", "");
    expect(siteUrl()).toBe("http://localhost:3000");
  });
});

describe("apiUrl", () => {
  it("uses NEXT_PUBLIC_API_URL without trailing slashes", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "https://api.example.com/");
    expect(apiUrl()).toBe("https://api.example.com");
  });

  it("falls back to localhost:3001 when unset or empty", () => {
    vi.stubEnv("NEXT_PUBLIC_API_URL", "");
    expect(apiUrl()).toBe("http://localhost:3001");
  });
});

describe("assertProductionEnv", () => {
  it("throws on a Vercel production build without NEXT_PUBLIC_API_URL", () => {
    expect(() => assertProductionEnv({ VERCEL_ENV: "production" })).toThrow(/NEXT_PUBLIC_API_URL/);
    expect(() => assertProductionEnv({ VERCEL_ENV: "production", NEXT_PUBLIC_API_URL: "" })).toThrow(/NEXT_PUBLIC_API_URL/);
  });

  it("passes when the API URL is set, or outside Vercel production", () => {
    expect(() => assertProductionEnv({ VERCEL_ENV: "production", NEXT_PUBLIC_API_URL: "https://api.example.com" })).not.toThrow();
    expect(() => assertProductionEnv({ VERCEL_ENV: "preview" })).not.toThrow();
    expect(() => assertProductionEnv({})).not.toThrow();
  });
});
