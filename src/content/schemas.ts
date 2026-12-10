import { z } from "zod";

export const profileSchema = z.object({
  fullName: z.string().min(1),
  displayName: z.string().min(1),
  tagline: z.string().min(1),
  availability: z.string().min(1),
  spec: z.object({
    model: z.string().min(1),
    role: z.string().min(1),
    collection: z.string().min(1),
    material: z.string().min(1),
  }),
  cvUrl: z.string().min(1),
  email: z.string().min(1),
  links: z.object({
    github: z.string().min(1),
    linkedin: z.string().min(1),
  }),
});
export type Profile = z.infer<typeof profileSchema>;

/** Where a technology was used: on the job (the internship), in personal projects, or at SENA. Never years. */
export const stackUsageSchema = z.enum(["work", "projects", "studies"]);
export type StackUsage = z.infer<typeof stackUsageSchema>;

export const stackGroupSchema = z.object({
  category: z.enum(["languages", "frameworks", "data", "infra"]),
  items: z.array(
    z.object({
      name: z.string().min(1),
      context: z.string().min(1),
      usedIn: z
        .array(stackUsageSchema)
        .min(1)
        .refine((u) => new Set(u).size === u.length, "usedIn must not repeat a value"),
    }),
  ),
});
export const stackSchema = z.array(stackGroupSchema);
export type StackGroup = z.infer<typeof stackGroupSchema>;
export type StackItem = StackGroup["items"][number];

export const aboutSchema = z.object({
  paragraphs: z.array(z.string().min(1)).min(1),
  photo: z.object({ src: z.string().min(1), alt: z.string().min(1) }).optional(),
});
export type About = z.infer<typeof aboutSchema>;

const squash = (s: string) => s.replace(/\s+/g, "").toLowerCase();

export const dropMetaSchema = z.object({
  slug: z.string().min(1),
  order: z.number(),
  status: z.enum(["coming-soon", "published"]),
  kind: z.enum(["case-study", "side-project"]),
  title: z.string().min(1),
  /** How the name breaks into rows on its card, for a name that has no spaces to break at (andERP → and / ERP). */
  rows: z.array(z.string().min(1)).min(1).optional(),
  summary: z.string().min(1),
  metric: z.object({ value: z.string().min(1), label: z.string().min(1) }).optional(),
  stack: z.array(z.string()).optional(),
  links: z.object({ repo: z.string().optional(), demo: z.string().optional() }).optional(),
}).refine((d) => !d.rows || squash(d.rows.join("")) === squash(d.title), { message: "rows must spell the title", path: ["rows"] });
export type DropMeta = z.infer<typeof dropMetaSchema>;

const heroLine = z.string().min(1).max(14);
const heroHeadline = z.tuple([heroLine, heroLine]);
/** The body the API returns for a section (`data`), copied verbatim so the fallback has the same shape. */
const heroData = z.record(z.string(), z.unknown());
const heroSection = z.object({ headline: heroHeadline, data: heroData });

/**
 * The local copy of `portfolio-api/src/profile/content/<lang>.ts`. The drops headline is not here: it is computed
 * from the published drops (the leader and how many more), so only their data is copied.
 */
export const heroContentSchema = z.object({
  whoami: heroSection,
  stack: heroSection,
  availability: heroSection,
  drops: z.object({
    data: z.looseObject({
      items: z
        .array(
          z.looseObject({
            title: z.string().min(1),
            key: z.string().min(1),
            metric: z.string().min(1).optional(),
          }),
        )
        .min(1),
    }),
  }),
});
export type HeroContent = z.infer<typeof heroContentSchema>;

const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, "expected YYYY-MM");

/** content/<lang>/work.json: the text of the job block in About. The order of `groups` is the order of the cards. */
export const workSchema = z.object({
  company: z.string().min(1),
  start: month,
  end: month.nullable(),
  summary: z.string().min(1),
  groups: z
    .array(z.object({ id: z.string().min(1), name: z.string().min(1), description: z.string().min(1) }))
    .min(1),
});
export type Work = z.infer<typeof workSchema>;

/**
 * content/work-stats.json, written by `pnpm work-stats`. Strict on purpose: an unexpected key (a repo name, a sha)
 * fails the build instead of reaching the public site.
 */
export const workGroupStatsSchema = z.strictObject({
  id: z.string().min(1),
  repos: z.number().int().nonnegative(),
  prs: z.number().int().nonnegative(),
  commits: z.number().int().nonnegative(),
  additions: z.number().int().nonnegative(),
  deletions: z.number().int().nonnegative(),
  days: z.array(z.strictObject({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), count: z.number().int().positive() })),
  areas: z.strictObject({
    code: z.number().nonnegative(),
    tests: z.number().nonnegative(),
    docs: z.number().nonnegative(),
    styles: z.number().nonnegative(),
    config: z.number().nonnegative(),
  }),
  languages: z.array(z.strictObject({ ext: z.string().min(1), lines: z.number().nonnegative() })).max(6),
});
export const workStatsSchema = z.strictObject({
  generatedAt: z.iso.datetime(),
  groups: z.array(workGroupStatsSchema),
});
export type WorkGroupStats = z.infer<typeof workGroupStatsSchema>;
export type WorkStats = z.infer<typeof workStatsSchema>;
