import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError, fetchJson, getActivity, getStatus, postContact } from "./api";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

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
    await expect(getActivity()).rejects.toMatchObject({ status: 503 });
  });

  it("returns parsed JSON and uses the base URL fallback", async () => {
    const f = vi.fn().mockResolvedValue(new Response(JSON.stringify({ status: "ONLINE" }), { status: 200 }));
    vi.stubGlobal("fetch", f);
    await expect(getStatus()).resolves.toEqual({ status: "ONLINE" });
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

describe("ApiError details", () => {
  it("exposes the message array of a 400 response", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(JSON.stringify({ message: ["email must be an email"] }), { status: 400 })));
    await expect(postContact({ name: "a", email: "b", message: "c" })).rejects.toMatchObject({ status: 400, details: ["email must be an email"] });
  });
});
