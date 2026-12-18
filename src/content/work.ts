import fs from "node:fs";
import path from "node:path";
import type { z } from "zod";
import type { Locale } from "@/i18n/config";
import {
  type WorkFlow,
  type WorkJob,
  type WorkPrevious,
  type WorkGroupStats,
  type WorkScreen,
  workFlowsSchema,
  workSchema,
  workScreensSchema,
  workStatsSchema,
} from "./schemas";

/** One job of About with its areas' numbers: a block of rows, and the base of each area's page. */
export type WorkView = Omit<WorkJob, "groups"> & {
  generatedAt: string;
  groups: (WorkJob["groups"][number] & { stats: WorkGroupStats })[];
};

/** The whole work of About: the jobs with numbers, in page order, and the ones before them. */
export type WorkHistory = { jobs: WorkView[]; previous: WorkPrevious[] };

/** Every area of every job, in page order, with its job and its place in the whole list (from 1). */
export const workAreas = (work: WorkHistory) =>
  work.jobs.flatMap((job) => job.groups.map((group) => ({ job, group }))).map((a, i) => ({ ...a, number: i + 1 }));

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

/** The work of About: the text in the page's language joined, by area id, with the numbers of the last snapshot. */
export function getWork(lang: Locale): WorkHistory {
  const textFile = path.join(contentDir(), lang, "work.json");
  const statsFile = path.join(contentDir(), "work-stats.json");
  const work = readParsed(workSchema, textFile);
  const stats = readParsed(workStatsSchema, statsFile);
  const byId = new Map(stats.groups.map((g) => [g.id, g]));
  const textIds = new Set(work.jobs.flatMap((j) => j.groups.map((g) => g.id)));
  for (const id of textIds) {
    if (!byId.has(id)) throw new Error(`${lang}/work.json: group "${id}" has no numbers in work-stats.json`);
  }
  for (const g of stats.groups) {
    if (!textIds.has(g.id)) throw new Error(`work-stats.json: group "${g.id}" has no text in ${lang}/work.json`);
  }
  return {
    jobs: work.jobs.map((job) => ({
      ...job,
      generatedAt: stats.generatedAt,
      groups: job.groups.map((g) => ({ ...g, stats: byId.get(g.id)! })),
    })),
    previous: work.previous ?? [],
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
