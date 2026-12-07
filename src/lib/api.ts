import type * as z from "zod/mini";
import type { Locale } from "../i18n/config";
import {
  type ProfileSectionResponse,
  type ProjectActivity,
  type ProjectStats,
  projectActivitySchema,
  profileSectionSchema,
  type SystemStatus,
  systemStatusSchema,
} from "./api-schemas";
import { apiUrl } from "./env";
import type { ProfileSection } from "./profile-sections";

export type { ProjectActivity, ProjectStats, SystemStatus };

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

/** A parsed 2xx body and the real status code it came with. */
export type ApiResponse<T> = { body: T; status: number };

async function request<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<ApiResponse<T>> {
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
    if (!text) return { body: undefined as T, status: res.status };
    try {
      return { body: JSON.parse(text) as T, status: res.status };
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

export async function fetchJson<T>(path: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  return (await request<T>(path, init)).body;
}

/** Like `fetchJson`, but the body must match `schema` (else `ApiError("invalid")`); keeps the real status code. */
async function fetchParsedWithStatus<T>(
  path: string,
  schema: z.ZodMiniType<T>,
  init?: RequestInit & { timeoutMs?: number },
): Promise<ApiResponse<T>> {
  const { body, status } = await request<unknown>(path, init);
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new ApiError("invalid");
  return { body: parsed.data, status };
}

async function fetchParsed<T>(
  path: string,
  schema: z.ZodMiniType<T>,
  init?: RequestInit & { timeoutMs?: number },
): Promise<T> {
  return (await fetchParsedWithStatus(path, schema, init)).body;
}

export const getStatus = (): Promise<SystemStatus> => fetchParsed("/status", systemStatusSchema);

/** My commits per project for the About section; never carries a commit message. */
export const getProjectActivity = (): Promise<ProjectActivity> => fetchParsed("/activity/projects", projectActivitySchema);

export const profilePath = (section: ProfileSection, lang: Locale): string => `/profile/${section}?lang=${lang}`;

/**
 * The hero's request bar waits out a cold start, like the contact form. Resolves with the real status code too:
 * the status line shows the code the API actually sent.
 */
export const getProfileSection = (
  section: ProfileSection,
  lang: Locale,
  timeoutMs = CONTACT_TIMEOUT_MS,
): Promise<ApiResponse<ProfileSectionResponse>> =>
  fetchParsedWithStatus(profilePath(section, lang), profileSectionSchema, { timeoutMs });

export async function postContact(body: ContactBody): Promise<void> {
  await fetchJson("/contact", {
    timeoutMs: CONTACT_TIMEOUT_MS,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
