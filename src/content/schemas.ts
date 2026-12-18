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

/** One job with numbers: a block of About, its areas each a row with the commits of the last snapshot. */
export const workJobSchema = z.object({
  company: z.string().min(1),
  /** What the job was, shown under the company with `kind`: "Desarrollador de software · Freelance". */
  role: z.string().min(1).optional(),
  /** How the job was held, when it is not a plain hire: "Freelance". */
  kind: z.string().min(1).optional(),
  start: month,
  end: month.nullable(),
  /** While the job is open (`end: null`), the year it is planned to run to: the period reads "2026-2027". */
  until: z.string().regex(/^\d{4}$/, "expected YYYY").optional(),
  summary: z.string().min(1),
  /** Its areas, in the order of the rows. */
  groups: z
    .array(
      z.object({
        // A plain slug: it names the area's page and its files in content/work/<lang>/.
        id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "expected a plain slug"),
        name: z.string().min(1),
        description: z.string().min(1),
      }),
    )
    .min(1),
});
export type WorkJob = z.infer<typeof workJobSchema>;

/** A job before the ones with numbers: a closed period, listed under them as a compact index. */
export const workPreviousSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  start: month,
  end: month,
  summary: z.string().min(1),
  highlights: z.array(z.string().min(1)).min(1).optional(),
});
export type WorkPrevious = z.infer<typeof workPreviousSchema>;

/**
 * content/<lang>/work.json: the work of About. `jobs` are the blocks with numbers, in page order; `previous` the jobs
 * before them, newest first. An area id names a page, so it is unique across all jobs.
 */
export const workSchema = z
  .object({
    jobs: z.array(workJobSchema).min(1),
    previous: z.array(workPreviousSchema).optional(),
  })
  .refine((w) => {
    const ids = w.jobs.flatMap((j) => j.groups.map((g) => g.id));
    return new Set(ids).size === ids.length;
  }, "an area id repeats across jobs");
export type Work = z.infer<typeof workSchema>;

/** Whether no two of these are equal: the titles and labels below name tabs and keys, so they must not repeat. */
const unique = (values: string[]) => new Set(values).size === values.length;

/**
 * content/work/<lang>/<id>.flows.json: how a work area works now, as a few walkthroughs of steps. `new` marks a step
 * that this work added; `branch` is what happens when the walkthrough does not go ahead.
 */
export const workFlowsSchema = z
  .array(
    z.strictObject({
      title: z.string().min(1),
      steps: z
        .array(z.strictObject({ title: z.string().min(1), text: z.string().min(1), new: z.boolean().optional() }))
        .min(2)
        .max(5)
        .refine((steps) => unique(steps.map((s) => s.title)), { message: "step titles repeat" }),
      branch: z.strictObject({ when: z.string().min(1), text: z.string().min(1) }).optional(),
    }),
  )
  .min(1)
  .max(4)
  .refine((flows) => unique(flows.map((f) => f.title)), { message: "walkthrough titles repeat" });
export type WorkFlow = z.infer<typeof workFlowsSchema>[number];

/**
 * content/work/<lang>/<id>.screens.json: how a work area looks now, as a few screens drawn plainly (no product's
 * look) with numbered pins on their fields, each pin explained by the note of that number. Names and values on a
 * screen are made up; the notes say what changed.
 */
export const workScreensSchema = z
  .array(
    z
      .strictObject({
        title: z.string().min(1),
        heading: z.string().min(1),
        sections: z
          .array(
            z.strictObject({
              label: z.string().min(1),
              fields: z
                .array(
                  z.strictObject({
                    label: z.string().min(1),
                    value: z.string().min(1),
                    kind: z.enum(["text", "select", "readonly", "missing", "link"]),
                    pin: z.number().int().positive().optional(),
                  }),
                )
                .min(1)
                .refine((fields) => unique(fields.map((f) => f.label)), { message: "field labels repeat in a section" }),
            }),
          )
          .min(1)
          .refine((sections) => unique(sections.map((s) => s.label)), { message: "section labels repeat" }),
        notes: z
          .array(z.strictObject({ title: z.string().min(1), text: z.string().min(1) }))
          .min(1)
          .max(5)
          .refine((notes) => unique(notes.map((n) => n.title)), { message: "note titles repeat" }),
      })
      .refine(
        (s) => {
          const pins = new Set(s.sections.flatMap((x) => x.fields.flatMap((f) => (f.pin ? [f.pin] : []))));
          return s.notes.every((_, i) => pins.has(i + 1)) && [...pins].every((p) => p <= s.notes.length);
        },
        { message: "every note needs a pin on the screen, and every pin a note" },
      ),
  )
  .min(1)
  .max(4)
  .refine((screens) => unique(screens.map((s) => s.title)), { message: "screen titles repeat" });
export type WorkScreen = z.infer<typeof workScreensSchema>[number];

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
