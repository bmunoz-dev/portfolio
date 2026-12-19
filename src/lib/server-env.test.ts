import { afterEach, describe, expect, it, vi } from "vitest";
import { contentDir } from "./server-env";

afterEach(() => vi.unstubAllEnvs());

describe("contentDir", () => {
  it("uses CONTENT_DIR when set", () => {
    vi.stubEnv("CONTENT_DIR", "/tmp/fixtures/content");
    expect(contentDir()).toBe("/tmp/fixtures/content");
  });

  it("falls back to content/ under the working directory", () => {
    vi.stubEnv("CONTENT_DIR", "");
    expect(contentDir()).toBe(`${process.cwd()}/content`);
  });
});
