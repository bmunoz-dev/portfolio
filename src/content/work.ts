import fs from "node:fs";
import path from "node:path";
import type { z } from "zod";
import type { Locale } from "@/i18n/config";
import {
  type Work,
  type WorkFlow,
  type WorkGroupStats,
  type WorkScreen,
  workFlowsSchema,
  workSchema,
  workScreensSchema,
  workStatsSchema,
} from "./schemas";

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

/** A work area's id as work.json writes it: a plain slug, so it can never name another path. */
const PLAIN_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/**
 * The file of a work area's own page in `content/work/<lang>/`, or null for an id that is not a plain slug or a file
 * that does not exist. Ids are not checked against work.json here, which would parse it again for every reader: the
 * page passes only work.json's ids, and a content test fails on a file no area owns.
 */
function caseFile(lang: Locale, id: string, ext: string): string | null {
  if (!PLAIN_ID.test(id)) return null;
  const file = path.join(contentDir(), "work", lang, `${id}${ext}`);
  return fs.existsSync(file) ? file : null;
}

/** The written case of a work area, `content/work/<lang>/<id>.mdx`, or null while it has none. */
export function getWorkCase(lang: Locale, id: string): string | null {
  const file = caseFile(lang, id, ".mdx");
  return file ? fs.readFileSync(file, "utf8") : null;
}

/** How a work area works now, `content/work/<lang>/<id>.flows.json`, or null while it has none. */
export function getWorkFlows(lang: Locale, id: string): WorkFlow[] | null {
  const file = caseFile(lang, id, ".flows.json");
  return file ? readParsed(workFlowsSchema, file) : null;
}

/** How a work area looks now, `content/work/<lang>/<id>.screens.json`, or null while it has none. */
export function getWorkScreens(lang: Locale, id: string): WorkScreen[] | null {
  const file = caseFile(lang, id, ".screens.json");
  return file ? readParsed(workScreensSchema, file) : null;
}
