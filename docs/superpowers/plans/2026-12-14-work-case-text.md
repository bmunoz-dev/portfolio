# Work case text: plan

Spec: `docs/superpowers/specs/2026-12-14-work-case-text-design.md`.

1. `getWorkCase(lang, id)` in `src/content/work.ts`: the MDX body of a known area, or `null`. Unit tests with a temp `CONTENT_DIR`.
2. Parity test: same files in `content/work/es` and `content/work/en`.
3. `WorkPage`: optional `toc` and children. With them, render `.layout` with `Toc` + `.body` (MDX, then an `h2` "Números" and the stats). New dictionary key `work.numbers`. Unit tests for both cases.
4. Route `[lang]/work/[id].astro`: evaluate the body, build the TOC, pass both.
5. Content: `identity.mdx` and `erp.mdx` in es and en; a short fixture for `identity` in `e2e/fixtures/content/work`; e2e checks the TOC and text.
6. Checks: lint, typecheck, test, build, e2e.
