// Server-side env vars, read only here. Kept apart from env.ts because that module uses import.meta.env, which the
// Playwright specs (they load the content readers) cannot parse.

/**
 * Where the content readers find content/: CONTENT_DIR when set, so tests and the fixtures build can point them
 * elsewhere. Read at call time, never at import, for the same reason. Server-only.
 */
export function contentDir(): string {
  return process.env.CONTENT_DIR || `${process.cwd()}/content`;
}
