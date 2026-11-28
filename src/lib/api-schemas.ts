import * as z from "zod/mini";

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

export const activitySchema = z.object({
  username: z.string(),
  totalContributions: z.number(),
  days: z.array(z.object({ date: z.string(), count: z.number(), level: z.literal([0, 1, 2, 3, 4]) })),
  fetchedAt: z.string(),
  stale: z.boolean(),
});

export type SystemStatus = z.infer<typeof systemStatusSchema>;
export type Activity = z.infer<typeof activitySchema>;
