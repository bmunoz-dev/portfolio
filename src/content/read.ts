import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import type { z } from "zod";
import type { Locale } from "@/i18n/config";
import { PROFILE_SECTIONS, type ProfileSection } from "@/lib/profile-sections";
import {
  aboutSchema,
  changelogSchema,
  dropMetaSchema,
  heroContentSchema,
  profileSchema,
  stackSchema,
  type About,
  type ChangelogEntry,
  type DropMeta,
  type HeroContent,
  type Profile,
  type StackGroup,
} from "./schemas";

// Read at call time so tests (and deployments) can switch it.
const contentDir = () => process.env.CONTENT_DIR ?? path.join(process.cwd(), "content");

function parse<T extends z.ZodType>(schema: T, data: unknown, label: string): z.infer<T> {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issues = result.error.issues
    .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
  throw new Error(`Invalid content in ${label}:\n${issues}`);
}

function readJson<T extends z.ZodType>(schema: T, lang: Locale, name: string): z.infer<T> {
  const file = path.join(contentDir(), lang, `${name}.json`);
  const label = `content/${lang}/${name}.json`;
  let raw: string;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch (e) {
    throw new Error(`Cannot read ${label}: ${(e as Error).message}`);
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (e) {
    throw new Error(`Invalid JSON in ${label}: ${(e as Error).message}`);
  }
  return parse(schema, json, label);
}

export const getProfile = (lang: Locale): Profile => readJson(profileSchema, lang, "profile");
export const getChangelog = (lang: Locale): ChangelogEntry[] =>
  readJson(changelogSchema, lang, "changelog");
export const getStack = (lang: Locale): StackGroup[] => readJson(stackSchema, lang, "stack");
export const getHeroContent = (lang: Locale): HeroContent =>
  readJson(heroContentSchema, lang, "hero");

/** The code revealed behind each hero section: real excerpts, one `content/xray/<section>.txt` each. */
export function getXraySnippets(): Record<ProfileSection, string> {
  const entries = PROFILE_SECTIONS.map((section) => {
    const file = path.join(contentDir(), "xray", `${section}.txt`);
    try {
      return [section, fs.readFileSync(file, "utf8")] as const;
    } catch (e) {
      throw new Error(`Cannot read ${file}: ${(e as Error).message}`);
    }
  });
  return Object.fromEntries(entries) as Record<ProfileSection, string>;
}

export const getAbout = (lang: Locale): About => readJson(aboutSchema, lang, "about");

function readDrop(lang: Locale, file: string): { meta: DropMeta; body: string } {
  const label = `content/drops/${lang}/${file}`;
  const { data, content } = matter(
    fs.readFileSync(path.join(contentDir(), "drops", lang, file), "utf8"),
  );
  // The file name is the slug (it is the URL); a `slug:` in the frontmatter never overrides it.
  const slug = file.replace(/\.mdx$/, "");
  return { meta: parse(dropMetaSchema, { ...data, slug }, label), body: content };
}

function dropFiles(lang: Locale): string[] {
  const dir = path.join(contentDir(), "drops", lang);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith(".mdx"));
}

export function getDrops(lang: Locale): DropMeta[] {
  return dropFiles(lang)
    .map((f) => readDrop(lang, f).meta)
    .sort((a, b) => a.order - b.order);
}

export function getDrop(lang: Locale, slug: string): { meta: DropMeta; body: string } | null {
  const file = `${slug}.mdx`;
  // Reject anything that is not a plain file name (no path traversal via slug).
  if (!dropFiles(lang).includes(file)) return null;
  return readDrop(lang, file);
}
