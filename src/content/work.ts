import fs from "node:fs";
import path from "node:path";
import type { z } from "zod";
import type { Locale } from "@/i18n/config";
import { type Work, type WorkGroupStats, workSchema, workStatsSchema } from "./schemas";

export type WorkView = Omit<Work, "groups"> & {
  generatedAt: string;
  groups: (Work["groups"][number] & { stats: WorkGroupStats })[];
};

// Read at call time, like read.ts, so tests and the e2e build can point it elsewhere.
const contentDir = () => process.env.CONTENT_DIR ?? path.join(process.cwd(), "content");

function readParsed<T extends z.ZodType>(schema: T, file: string): z.infer<T> {
  const label = path.relative(process.cwd(), file);
  let json: unknown;
  try {
    json = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (e) {
    throw new Error(`Cannot read ${label}: ${(e as Error).message}`);
  }
  const result = schema.safeParse(json);
  if (result.success) return result.data;
  const issues = result.error.issues.map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
  throw new Error(`Invalid content in ${label}:\n${issues}`);
}

/** The job block of About: the text in the page's language joined, by id, with the numbers of the last snapshot. */
export function getWork(lang: Locale): WorkView {
  const textFile = path.join(contentDir(), lang, "work.json");
  const statsFile = path.join(contentDir(), "work-stats.json");
  const work = readParsed(workSchema, textFile);
  const stats = readParsed(workStatsSchema, statsFile);
  const byId = new Map(stats.groups.map((g) => [g.id, g]));
  const textIds = new Set(work.groups.map((g) => g.id));
  for (const g of work.groups) {
    if (!byId.has(g.id)) throw new Error(`${lang}/work.json: group "${g.id}" has no numbers in work-stats.json`);
  }
  for (const g of stats.groups) {
    if (!textIds.has(g.id)) throw new Error(`work-stats.json: group "${g.id}" has no text in ${lang}/work.json`);
  }
  return {
    ...work,
    generatedAt: stats.generatedAt,
    groups: work.groups.map((g) => ({ ...g, stats: byId.get(g.id)! })),
  };
}
