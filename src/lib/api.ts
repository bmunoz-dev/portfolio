export type SystemStatus = {
  status: "ONLINE" | "DEGRADED";
  version: string;
  uptimeSeconds: number;
  timestamp: string;
  dependencies: {
    database: { status: "up" | "down"; latencyMs: number | null };
    github: { status: "up" | "down" | "unknown"; lastSyncAt: string | null };
  };
};

export type Activity = {
  username: string;
  totalContributions: number;
  days: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[];
  fetchedAt: string;
  stale: boolean;
};

export type ContactBody = { name: string; email: string; message: string; website?: string };

export class ApiError extends Error {
  constructor(
    public status: number | "timeout" | "network",
    public details?: string[],
  ) {
    super(`API error: ${status}`);
    this.name = "ApiError";
  }
}

const DEFAULT_TIMEOUT_MS = 2500;

const baseUrl = () => (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001").replace(/\/+$/, "");

async function readMessages(res: Response): Promise<string[] | undefined> {
  try {
    const { message } = (await res.json()) as { message?: unknown };
    if (Array.isArray(message) && message.every((m) => typeof m === "string")) return message;
    return typeof message === "string" ? [message] : undefined;
  } catch {
    return undefined;
  }
}

export async function fetchJson<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, ...rest } = init;
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  try {
    const res = await fetch(`${baseUrl()}${path}`, { ...rest, signal: controller.signal });
    if (!res.ok) throw new ApiError(res.status, res.status === 400 ? await readMessages(res) : undefined);
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(timedOut ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
  }
}

export const getStatus = () => fetchJson<SystemStatus>("/status");

export const getActivity = () => fetchJson<Activity>("/activity");

export async function postContact(body: ContactBody): Promise<void> {
  await fetchJson("/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
