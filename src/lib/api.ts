import type * as z from "zod/mini";
import { type Activity, activitySchema, type SystemStatus, systemStatusSchema } from "./api-schemas";

export type { Activity, SystemStatus };

export type ContactBody = { name: string; email: string; message: string; website?: string };

export class ApiError extends Error {
  constructor(
    /** `invalid`: a 2xx whose body is not the contracted shape; callers treat it like `network`. */
    public status: number | "timeout" | "network" | "invalid",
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
    if (!text) return undefined as T;
    try {
      return JSON.parse(text) as T;
    } catch {
      throw new ApiError("invalid");
    }
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(timedOut ? "timeout" : "network");
  } finally {
    clearTimeout(timer);
  }
}

async function fetchParsed<T>(path: string, schema: z.ZodMiniType<T>): Promise<T> {
  const parsed = schema.safeParse(await fetchJson<unknown>(path));
  if (!parsed.success) throw new ApiError("invalid");
  return parsed.data;
}

export const getStatus = (): Promise<SystemStatus> => fetchParsed("/status", systemStatusSchema);

export const getActivity = (): Promise<Activity> => fetchParsed("/activity", activitySchema);

export async function postContact(body: ContactBody): Promise<void> {
  await fetchJson("/contact", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
