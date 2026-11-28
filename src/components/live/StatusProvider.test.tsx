import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StatusProvider, useSystemStatus } from "./StatusProvider";

const body = (status: string) => ({
  status,
  version: "1",
  uptimeSeconds: 1,
  timestamp: "x",
  dependencies: { database: { status: "up", latencyMs: 1 }, github: { status: "up", lastSyncAt: null } },
});

function Probe() {
  return <span data-testid="v">{useSystemStatus()}</span>;
}

function setHidden(h: boolean) {
  Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
  document.dispatchEvent(new Event("visibilitychange"));
}

let fetchMock: ReturnType<typeof vi.fn>;
beforeEach(() => {
  vi.useFakeTimers();
  fetchMock = vi.fn().mockImplementation(async () => new Response(JSON.stringify(body("ONLINE")), { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
  setHidden(false);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("useSystemStatus", () => {
  it("is checking by default (no provider)", () => {
    render(<Probe />);
    expect(screen.getByTestId("v")).toHaveTextContent("checking");
  });

  it("fetches on mount, goes online, and polls every 60 s with a single poller", async () => {
    render(
      <StatusProvider>
        <Probe />
        <Probe />
      </StatusProvider>,
    );
    expect(screen.getAllByTestId("v")[0]).toHaveTextContent("checking");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getAllByTestId("v")[0]).toHaveTextContent("online");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("goes offline when the request fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("x"));
    render(
      <StatusProvider>
        <Probe />
      </StatusProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByTestId("v")).toHaveTextContent("offline");
  });

  it("retries after a failure at 3, 6 and 12 s, then falls back to 60 s", async () => {
    fetchMock.mockRejectedValue(new TypeError("x"));
    render(
      <StatusProvider>
        <Probe />
      </StatusProvider>,
    );
    const at = async (ms: number, calls: number) => {
      await act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      });
      expect(fetchMock).toHaveBeenCalledTimes(calls);
    };
    await at(0, 1);
    expect(screen.getByTestId("v")).toHaveTextContent("offline");
    await at(2_999, 1);
    await at(1, 2); // +3 s
    await at(5_999, 2);
    await at(1, 3); // +6 s
    await at(11_999, 3);
    await at(1, 4); // +12 s
    await at(59_999, 4);
    await at(1, 5); // then the normal 60 s interval
    await at(60_000, 6);
    expect(screen.getByTestId("v")).toHaveTextContent("offline");
  });

  it("goes online only after a successful response and resets the backoff", async () => {
    fetchMock.mockRejectedValueOnce(new TypeError("x")).mockRejectedValueOnce(new TypeError("x"));
    render(
      <StatusProvider>
        <Probe />
      </StatusProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(screen.getByTestId("v")).toHaveTextContent("offline");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000); // 2nd request fails
    });
    expect(screen.getByTestId("v")).toHaveTextContent("offline");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(6_000); // 3rd request succeeds
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByTestId("v")).toHaveTextContent("online");
    // After a success the next poll is the normal 60 s one...
    fetchMock.mockRejectedValueOnce(new TypeError("x"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(59_999);
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(screen.getByTestId("v")).toHaveTextContent("offline");
    // ...and the backoff starts over at 3 s.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(5);
    expect(screen.getByTestId("v")).toHaveTextContent("online");
  });

  it("pauses while hidden and refetches immediately on becoming visible", async () => {
    render(
      <StatusProvider>
        <Probe />
      </StatusProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      setHidden(true);
      await vi.advanceTimersByTimeAsync(180_000);
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await act(async () => {
      setHidden(false);
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops polling on unmount", async () => {
    const { unmount } = render(
      <StatusProvider>
        <Probe />
      </StatusProvider>,
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    unmount();
    await vi.advanceTimersByTimeAsync(120_000);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
