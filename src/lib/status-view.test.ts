import { describe, expect, it } from "vitest";
import type { SystemStatus } from "./api";
import { toStatusView } from "./status-view";

const ok = (status: SystemStatus["status"]): SystemStatus => ({
  status,
  version: "1.0.0",
  uptimeSeconds: 10,
  timestamp: "2026-11-27T00:00:00.000Z",
  dependencies: {
    database: { status: "up", latencyMs: 3 },
    github: { status: "up", lastSyncAt: null },
  },
});

describe("toStatusView", () => {
  it("is checking before any answer", () => expect(toStatusView(null, false)).toBe("checking"));
  it("is offline on error", () => expect(toStatusView(null, true)).toBe("offline"));
  it("is offline when an error follows a previous answer", () => expect(toStatusView(ok("ONLINE"), true)).toBe("offline"));
  it("maps ONLINE and DEGRADED", () => {
    expect(toStatusView(ok("ONLINE"), false)).toBe("online");
    expect(toStatusView(ok("DEGRADED"), false)).toBe("degraded");
  });
});
