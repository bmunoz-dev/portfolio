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

export const changelogEntrySchema = z.object({
  version: z.string().min(1),
  company: z.string().min(1),
  period: z.string().min(1),
  summary: z.string().min(1),
  impact: z.string().optional(),
});
export const changelogSchema = z.array(changelogEntrySchema);
export type ChangelogEntry = z.infer<typeof changelogEntrySchema>;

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

export const aboutSchema = z.object({
  paragraphs: z.array(z.string().min(1)).min(1),
  photo: z.object({ src: z.string().min(1), alt: z.string().min(1) }).optional(),
});
export type About = z.infer<typeof aboutSchema>;

export const dropMetaSchema = z.object({
  slug: z.string().min(1),
  order: z.number(),
  status: z.enum(["coming-soon", "published"]),
  kind: z.enum(["case-study", "side-project"]),
  title: z.string().min(1),
  summary: z.string().min(1),
  metric: z.object({ value: z.string().min(1), label: z.string().min(1) }).optional(),
  stack: z.array(z.string()).optional(),
  links: z.object({ repo: z.string().optional(), demo: z.string().optional() }).optional(),
});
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
