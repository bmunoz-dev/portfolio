import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { ApiError, type Activity } from "@/lib/api";

const getActivity = vi.fn();
let status = "checking";
vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), getActivity: () => getActivity() }));
vi.mock("./StatusProvider", () => ({ useSystemStatus: () => status }));
import { ActivityPanel } from "./ActivityPanel";

const data = (stale = false): Activity => ({
  username: "x",
  totalContributions: 7,
  days: Array.from({ length: 112 }, (_, i) => ({ date: `d${i}`, count: i === 0 ? 7 : 0, level: i === 0 ? 3 : 0 })),
  fetchedAt: "t",
  stale,
});

let observe: ((e: Partial<IntersectionObserverEntry>[]) => void) | undefined;
beforeEach(() => {
  getActivity.mockReset();
  status = "checking";
  observe = undefined;
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(cb: (e: Partial<IntersectionObserverEntry>[]) => void) {
        observe = cb;
      }
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => vi.unstubAllGlobals());

describe("ActivityPanel", () => {
  it("does not fetch until scrolled into view, then fetches once", async () => {
    getActivity.mockResolvedValue(data());
    render(<ActivityPanel dict={en} />);
    expect(getActivity).not.toHaveBeenCalled();
    await act(async () => observe!([{ isIntersecting: true }]));
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(getActivity).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll("[data-cell]")).toHaveLength(112);
    expect(screen.getByText("7 contributions · last 16 weeks")).toBeInTheDocument();
    expect(screen.queryByText("CACHED")).toBeNull();
  });

  it("shows CACHED when stale", async () => {
    getActivity.mockResolvedValue(data(true));
    render(<ActivityPanel dict={en} />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(screen.getByText(en.activity.cached)).toBeInTheDocument();
  });

  it("shows the offline note on error", async () => {
    getActivity.mockRejectedValue(new ApiError(503));
    render(<ActivityPanel dict={en} />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(screen.getByText("ACTIVITY FEED OFFLINE")).toBeInTheDocument();
  });

  it("re-fetches once when the backend recovers after a failed fetch", async () => {
    getActivity.mockRejectedValueOnce(new ApiError("network")).mockRejectedValueOnce(new ApiError("network")).mockResolvedValue(data());
    status = "offline";
    const { rerender } = render(<ActivityPanel dict={en} />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(screen.getByText("ACTIVITY FEED OFFLINE")).toBeInTheDocument();
    expect(getActivity).toHaveBeenCalledTimes(1);
    // Recovery: one retry, which fails again -> stays offline, no loop.
    status = "online";
    await act(async () => void rerender(<ActivityPanel dict={en} />));
    expect(getActivity).toHaveBeenCalledTimes(2);
    await act(async () => void rerender(<ActivityPanel dict={en} />));
    expect(getActivity).toHaveBeenCalledTimes(2);
    expect(screen.getByText("ACTIVITY FEED OFFLINE")).toBeInTheDocument();
    // The next recovery (offline -> degraded) retries once more and succeeds.
    status = "offline";
    await act(async () => void rerender(<ActivityPanel dict={en} />));
    status = "degraded";
    await act(async () => void rerender(<ActivityPanel dict={en} />));
    expect(getActivity).toHaveBeenCalledTimes(3);
    expect(screen.getByText("7 contributions · last 16 weeks")).toBeInTheDocument();
    // Once it has data, later status changes never refetch.
    status = "offline";
    await act(async () => void rerender(<ActivityPanel dict={en} />));
    status = "online";
    await act(async () => void rerender(<ActivityPanel dict={en} />));
    expect(getActivity).toHaveBeenCalledTimes(3);
  });

  it("does not fetch on a status change before it has been scrolled into view", async () => {
    getActivity.mockResolvedValue(data());
    status = "offline";
    const { rerender } = render(<ActivityPanel dict={en} />);
    status = "online";
    await act(async () => void rerender(<ActivityPanel dict={en} />));
    expect(getActivity).not.toHaveBeenCalled();
  });

  it("fetches on mount when IntersectionObserver is unavailable", async () => {
    vi.stubGlobal("IntersectionObserver", undefined);
    getActivity.mockResolvedValue(data());
    await act(async () => void render(<ActivityPanel dict={en} />));
    expect(getActivity).toHaveBeenCalledTimes(1);
  });
});

describe("ActivityPanel i18n", () => {
  it("renders the localized cached tag", async () => {
    const es = (await import("@/i18n/dictionaries/es.json")).default;
    getActivity.mockResolvedValue(data(true));
    render(<ActivityPanel dict={es} />);
    await act(async () => observe!([{ isIntersecting: true }]));
    expect(screen.getByText("EN CACHÉ")).toBeInTheDocument();
  });
});
