import * as z from "zod/mini";
import { PROFILE_SECTIONS } from "./profile-sections";

// Shapes from the API contract (api-contract.md). zod/mini keeps the client bundle small.

export const systemStatusSchema = z.object({
  status: z.enum(["ONLINE", "DEGRADED"]),
  version: z.string(),
  uptimeSeconds: z.number(),
  timestamp: z.string(),
  dependencies: z.object({
    database: z.object({ status: z.enum(["up", "down"]), latencyMs: z.nullable(z.number()) }),
    github: z.object({ status: z.enum(["up", "down", "unknown"]), lastSyncAt: z.nullable(z.string()) }),
  }),
});

export const projectActivitySchema = z.object({
  windowDays: z.number(),
  projects: z.array(
    z.object({
      id: z.string(),
      repo: z.string(),
      commits: z.number(),
      lastCommitAt: z.nullable(z.string()),
      additions: z.number(),
      deletions: z.number(),
      days: z.array(z.object({ date: z.string(), count: z.number(), level: z.literal([0, 1, 2, 3, 4]) })),
      types: z.object({ feat: z.number(), fix: z.number(), docs: z.number(), test: z.number(), other: z.number() }),
      areas: z.object({ code: z.number(), tests: z.number(), docs: z.number(), styles: z.number(), config: z.number() }),
      languages: z.array(z.object({ ext: z.string(), lines: z.number() })),
      detailedCommits: z.number(),
    }),
  ),
  fetchedAt: z.string(),
  stale: z.boolean(),
});

export type SystemStatus = z.infer<typeof systemStatusSchema>;
export type ProjectActivity = z.infer<typeof projectActivitySchema>;
export type ProjectStats = ProjectActivity["projects"][number];

export const profileSectionSchema = z.object({
  section: z.enum(PROFILE_SECTIONS),
  lang: z.enum(["es", "en"]),
  headline: z.tuple([z.string().check(z.minLength(1)), z.string().check(z.minLength(1))]),
  data: z.record(z.string(), z.unknown()),
  updatedAt: z.string(),
});

export type ProfileSectionResponse = z.infer<typeof profileSectionSchema>;
