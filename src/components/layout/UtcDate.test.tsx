import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UtcDate } from "./UtcDate";

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

async function hydrateAcross(part: "date" | "year", built: string, visited: string) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(built));
  const container = document.createElement("div");
  // As in Next: the server component passes its render time, and the client hydrates with the same prop.
  const props = { part, built: new Date().toISOString() };
  container.innerHTML = renderToString(<UtcDate {...props} />);
  document.body.appendChild(container);
  const before = container.textContent;
  vi.setSystemTime(new Date(visited));
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  await act(async () => {
    hydrateRoot(container, <UtcDate {...props} />);
  });
  const hydrationErrors = errors.mock.calls.length;
  errors.mockRestore();
  return { before, after: container.textContent, hydrationErrors };
}

describe("UtcDate", () => {
  it("server-renders the build date, then shows today's UTC date on the client", async () => {
    const r = await hydrateAcross("date", "2026-11-27T12:00:00Z", "2027-03-05T23:30:00-05:00");
    expect(r.before).toBe("2026.11.27");
    expect(r.after).toBe("2027.03.06"); // UTC, not local time
    expect(r.hydrationErrors).toBe(0);
  });

  it("does the same for the year", async () => {
    const r = await hydrateAcross("year", "2026-12-31T12:00:00Z", "2027-01-01T00:00:01Z");
    expect(r.before).toBe("2026");
    expect(r.after).toBe("2027");
    expect(r.hydrationErrors).toBe(0);
  });
});
