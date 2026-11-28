import type { SystemStatus } from "./api";

export type StatusView = "checking" | "online" | "degraded" | "offline";

export function toStatusView(s: SystemStatus | null, error: boolean): StatusView {
  if (error) return "offline";
  if (!s) return "checking";
  return s.status === "ONLINE" ? "online" : "degraded";
}
