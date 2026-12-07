import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchJson, getProfileSection, getProjectActivity, getStatus, postContact } from "./api";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const validStatus = {
  status: "ONLINE",
  version: "1.0.0",
  uptimeSeconds: 12,
  timestamp: "2026-11-27T10:00:00.000Z",
  dependencies: { database: { status: "up", latencyMs: 3 }, github: { status: "unknown", lastSyncAt: null } },
};
const validProjects = {
  windowDays: 112,
  projects: [
    {
      id: "anderp",
      repo: "bmunoz-dev/andERP",
      commits: 3,
      lastCommitAt: "2026-11-27T10:00:00.000Z",
      additions: 10,
      deletions: 2,
      days: [{ date: "2026-11-27", count: 3, level: 2 }],
      types: { feat: 2, fix: 1, docs: 0, test: 0, other: 0 },
      areas: { code: 8, tests: 2, docs: 0, styles: 0, config: 0 },
      languages: [{ ext: "ts", lines: 10 }],
      detailedCommits: 3,
    },
  ],
  fetchedAt: "2026-11-27T10:00:00.000Z",
  stale: false,
};
const ok = (body: string) => vi.fn().mockResolvedValue(new Response(body, { status: 200 }));

const hanging = () =>
  vi.fn(
    (_: unknown, i?: RequestInit) =>
      new Promise((_res, rej) => {
        i!.signal!.addEventListener("abort", () => rej(new DOMException("", "AbortError")));
      }),
  );

describe("api client", () => {
  it("rejects with timeout after 2500 ms", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", hanging());
    const p = getStatus();
    const assertion = expect(p).rejects.toMatchObject({ status: "timeout" });
    await vi.advanceTimersByTimeAsync(2500);
    await assertion;
  });

  it("does not time out before 2500 ms", async () => {
    vi.useFakeTimers();
    const f = hanging();
    vi.stubGlobal("fetch", f);
    let settled = false;
    getStatus().catch(() => {}).finally(() => (settled = true));
    await vi.advanceTimersByTimeAsync(2499);
    expect(settled).toBe(false);
  });

  it("honours a custom timeoutMs", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", hanging());
    const assertion = expect(fetchJson("/x", { timeoutMs: 100 })).rejects.toMatchObject({ status: "timeout" });
    await vi.advanceTimersByTimeAsync(100);
    await assertion;
  });

  it("maps network failures to ApiError('network')", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const err = await getStatus().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe("network");
  });

  it("maps non-2xx to ApiError(status)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 503 })));
    await expect(getProjectActivity()).rejects.toMatchObject({ status: 503 });
  });

  it("returns parsed JSON and uses the base URL fallback", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify(validStatus), { status: 200 }));
    vi.stubGlobal("fetch", f);
    await expect(getStatus()).resolves.toEqual(validStatus);
    expect(String(f.mock.calls[0][0])).toMatch(/\/status$/);
    expect(String(f.mock.calls[0][0])).toMatch(/^http:\/\/localhost:3001/);
  });

  it("postContact POSTs JSON and resolves on 202", async () => {
    const f = vi.fn().mockResolvedValue(new Response('{"received":true}', { status: 202 }));
    vi.stubGlobal("fetch", f);
    await expect(postContact({ name: "a", email: "a@b.co", message: "hello there" })).resolves.toBeUndefined();
    const [url, init] = f.mock.calls[0];
    expect(String(url)).toMatch(/\/contact$/);
    expect(init.method).toBe("POST");
    expect(init.headers).toMatchObject({ "Content-Type": "application/json" });
    expect(JSON.parse(init.body)).toMatchObject({ name: "a" });
  });
});

describe("response validation", () => {
  it("getProjectActivity resolves a valid body", async () => {
    vi.stubGlobal("fetch", ok(JSON.stringify(validProjects)));
    await expect(getProjectActivity()).resolves.toEqual(validProjects);
  });

  it("getProjectActivity rejects a 200 {} with ApiError('invalid')", async () => {
    vi.stubGlobal("fetch", ok("{}"));
    const err = await getProjectActivity().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe("invalid");
  });

  it("getProjectActivity rejects a day with an out-of-range level", async () => {
    const bad = { ...validProjects.projects[0], days: [{ date: "d", count: 1, level: 7 }] };
    vi.stubGlobal("fetch", ok(JSON.stringify({ ...validProjects, projects: [bad] })));
    await expect(getProjectActivity()).rejects.toMatchObject({ status: "invalid" });
  });

  it("getStatus rejects an unknown status value", async () => {
    vi.stubGlobal("fetch", ok(JSON.stringify({ ...validStatus, status: "WEIRD" })));
    await expect(getStatus()).rejects.toMatchObject({ status: "invalid" });
  });

  it("getStatus rejects { status: 'WEIRD' } alone", async () => {
    vi.stubGlobal("fetch", ok(JSON.stringify({ status: "WEIRD" })));
    await expect(getStatus()).rejects.toMatchObject({ status: "invalid" });
  });

  it("rejects an empty 200 body", async () => {
    vi.stubGlobal("fetch", ok(""));
    await expect(getStatus()).rejects.toMatchObject({ status: "invalid" });
    vi.stubGlobal("fetch", ok(""));
    await expect(getProjectActivity()).rejects.toMatchObject({ status: "invalid" });
  });

  it("rejects a 200 body that is not JSON", async () => {
    vi.stubGlobal("fetch", ok("<html>cold start</html>"));
    await expect(getStatus()).rejects.toMatchObject({ status: "invalid" });
  });
});

describe("postContact timeout", () => {
  it("waits 8000 ms (a cold API) before timing out, unlike the 2500 ms GETs", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", hanging());
    let settled = false;
    const p = postContact({ name: "a", email: "a@b.co", message: "hello there" });
    const assertion = expect(p).rejects.toMatchObject({ status: "timeout" });
    p.catch(() => {}).finally(() => (settled = true));
    await vi.advanceTimersByTimeAsync(7_999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await assertion;
  });
});

describe("ApiError details", () => {
  it("exposes the message array of a 400 response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: ["email must be an email"] }), { status: 400 })));
    await expect(postContact({ name: "a", email: "b", message: "c" })).rejects.toMatchObject({ status: 400, details: ["email must be an email"] });
  });
});

describe("getProfileSection", () => {
  const body = {
    section: "stack",
    lang: "es",
    headline: ["uno", "dos"],
    data: { a: 1 },
    updatedAt: "2026-12-01T10:00:00.000Z",
  };

  it("requests /profile/:section?lang= and returns the parsed body with its status", async () => {
    const f = ok(JSON.stringify(body));
    vi.stubGlobal("fetch", f);
    await expect(getProfileSection("stack", "es")).resolves.toEqual({ body, status: 200 });
    expect(String(f.mock.calls[0][0])).toMatch(/\/profile\/stack\?lang=es$/);
  });

  it("returns the real 2xx code, not an assumed 200", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status: 203 })));
    await expect(getProfileSection("stack", "es")).resolves.toMatchObject({ status: 203 });
  });

  it("times out at exactly 8000 ms", async () => {
    vi.useFakeTimers();
    vi.stubGlobal("fetch", hanging());
    let settled = false;
    const p = getProfileSection("stack", "es");
    const assertion = expect(p).rejects.toMatchObject({ status: "timeout" });
    p.catch(() => {}).finally(() => (settled = true));
    await vi.advanceTimersByTimeAsync(7999);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    await assertion;
  });

  it("rejects a three-line headline as invalid", async () => {
    vi.stubGlobal("fetch", ok(JSON.stringify({ ...body, headline: ["a", "b", "c"] })));
    await expect(getProfileSection("stack", "es")).rejects.toMatchObject({ status: "invalid" });
  });

  it("rejects a 429 with its status", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("{}", { status: 429 })));
    await expect(getProfileSection("stack", "es")).rejects.toMatchObject({ status: 429 });
  });
});
