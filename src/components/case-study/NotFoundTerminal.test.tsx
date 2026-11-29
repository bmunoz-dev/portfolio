import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/en/drops/does-not-exist" }));

import { NotFoundTerminal } from "./NotFoundTerminal";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

const props = { message: "This page doesn't exist or isn't out yet.", label: "Error response" };

describe("NotFoundTerminal", () => {
  it("server-renders a stable placeholder, then fills in the path and the time after hydration", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-29T10:00:00.000Z"));
    const container = document.createElement("div");
    container.innerHTML = renderToString(<NotFoundTerminal {...props} />);
    document.body.appendChild(container);
    const server = container.textContent ?? "";
    expect(server).toContain('"statusCode": 404');
    expect(server).not.toContain("2026-11-29T10:00:00.000Z");

    vi.setSystemTime(new Date("2026-11-29T10:00:05.000Z"));
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    await act(async () => {
      hydrateRoot(container, <NotFoundTerminal {...props} />);
    });
    const hydrationErrors = errors.mock.calls.length;
    errors.mockRestore();
    expect(hydrationErrors).toBe(0);

    const text = container.textContent ?? "";
    expect(text).toContain("curl -i /en/drops/does-not-exist");
    expect(text).toContain("HTTP/1.1 404 Not Found");
    expect(text).toContain('"path": "/en/drops/does-not-exist"');
    expect(text).toContain('"timestamp": "2026-11-29T10:00:05.000Z"');
  });

  it("prints a body in the API's error shape, as valid JSON", async () => {
    const container = document.createElement("div");
    document.body.appendChild(container);
    const { createRoot } = await import("react-dom/client");
    await act(async () => {
      createRoot(container).render(<NotFoundTerminal {...props} />);
    });
    const json = JSON.parse(container.querySelector("[data-error-json]")!.textContent!);
    expect(Object.keys(json)).toEqual(["statusCode", "error", "message", "path", "timestamp"]);
    expect(json).toMatchObject({ statusCode: 404, error: "Not Found", message: props.message, path: "/en/drops/does-not-exist" });
    expect(new Date(json.timestamp).toISOString()).toBe(json.timestamp);
  });
});
