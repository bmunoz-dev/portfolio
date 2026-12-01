import type * as z from "zod/mini";
import type { Locale } from "../i18n/config";
import {
  type Activity,
  activitySchema,
  type ProfileSectionResponse,
  profileSectionSchema,
  type SystemStatus,
  systemStatusSchema,
} from "./api-schemas";
import { apiUrl } from "./env";
import type { ProfileSection } from "./profile-sections";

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
/** Sending a message is worth waiting out a cold start for; the GETs stay at the short default. */
const CONTACT_TIMEOUT_MS = 8000;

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
    const res = await fetch(`${apiUrl()}${path}`, { ...rest, signal: controller.signal });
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

async function fetchParsed<T>(
  path: string,
  schema: z.ZodMiniType<T>,
  init?: RequestInit & { timeoutMs?: number },
): Promise<T> {
  const parsed = schema.safeParse(await fetchJson<unknown>(path, init));
  if (!parsed.success) throw new ApiError("invalid");
  return parsed.data;
}

export const getStatus = (): Promise<SystemStatus> => fetchParsed("/status", systemStatusSchema);

export const getActivity = (): Promise<Activity> => fetchParsed("/activity", activitySchema);

export const profilePath = (section: ProfileSection, lang: Locale): string => `/profile/${section}?lang=${lang}`;

/** The hero's request bar waits out a cold start, like the contact form. */
export const getProfileSection = (
  section: ProfileSection,
  lang: Locale,
  timeoutMs = CONTACT_TIMEOUT_MS,
): Promise<ProfileSectionResponse> => fetchParsed(profilePath(section, lang), profileSectionSchema, { timeoutMs });

export async function postContact(body: ContactBody): Promise<void> {
  await fetchJson("/contact", {
    timeoutMs: CONTACT_TIMEOUT_MS,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
