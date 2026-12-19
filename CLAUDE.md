# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Bilingual (es/en) personal portfolio: Astro 6 + React 19 islands, GSAP/Lenis motion, content in JSON/MDX validated with Zod. It talks to a separate companion API (`../portfolio-api`, NestJS) for the live parts. See `AGENTS.md` and `README.md`. The rules below come from them.

## Commands

pnpm 12, Node 22. Dev server on :3000 (`pnpm dev`). Copy `.env.example` to `.env.local` first.

```bash
pnpm lint && pnpm typecheck        # eslint + astro check
pnpm test                          # Vitest, all projects
pnpm vitest run src/lib/toc.test.ts          # one file
pnpm vitest run -t "name of test"            # by test name
pnpm e2e                           # Playwright; builds and serves on :3300 itself (with CI set it expects an existing build)
pnpm exec playwright test e2e/hero.spec.ts --project=desktop   # one spec / project
pnpm build && pnpm exec lhci autorun          # Lighthouse budgets (needs Chrome; set CHROME_PATH if not found)
pnpm cv                            # regenerate public/cv/*.pdf from cv/{es,en}.json
```

Before calling work done, run the checks CI runs (`.github/workflows/ci.yml`): lint, typecheck, test, build, e2e, Lighthouse. The Lighthouse budgets (mobile) are perf ≥ 0.85, a11y ≥ 0.95, LCP ≤ 2500 ms.

Vitest has two projects: `*.test.ts` runs in `node` and `*.test.tsx` runs in `jsdom` (with Testing Library setup). A `.ts` test that needs the DOM opts in with a `@vitest-environment jsdom` docblock.

Playwright projects are chosen by tags in the test title: untagged → `desktop`, `@mobile` → Pixel 7, `@reduced` → reduced motion, `@fixtures` → a second build on :3100 with `CONTENT_DIR=e2e/fixtures/content` (`build:fixtures`/`start:fixtures`). E2E never hits the real API: calls are mocked, and unmocked ones resolve to `OFFLINE`. The first run needs `pnpm exec playwright install chromium`.

## Architecture

```
content/ (JSON + MDX) → src/content/{read,work}.ts (Zod-validated, Node fs)
  → Astro routes (src/pages, src/layouts/SiteLayout.astro): complete server HTML
  → React islands (HomePage client:load, Material client:visible)
  → src/motion (GSAP/Lenis: decorate only) + src/components/live (fetch the API after render)
```

- **Content reads stay in Astro frontmatter or server endpoints.** Pass validated data to React as props. React components never read `content/` themselves. Readers resolve `CONTENT_DIR` at call time, so tests and the fixtures build can point them elsewhere.
- **Content layer.** Schemas live in `src/content/schemas.ts`. `src/content/parity.test.ts` fails if a key or drop exists in one language and not the other, so **always edit `es` and `en` together**. UI strings live in `src/i18n/dictionaries/{es,en}.json`. Drops (case studies) are `content/drops/{es,en}/<slug>.mdx`: the file name is the slug, and `status: published` opens `/[lang]/drops/[slug]`. Guide: `content/drops/TEMPLATE.mdx.md`.
- **The hero content has copies that must stay in sync.** `content/<lang>/hero.json` mirrors `portfolio-api/src/profile/content/<lang>.ts` and is copied to `e2e/fixtures/content/<lang>/hero.json`. Each headline line is at most 14 characters. `content/xray/*.txt` are real code excerpts, and the first line of each is the source path.
- **Work stats.** `getWork` joins `content/<lang>/work.json` with `content/work-stats.json` by group id, and throws if they don't match. `pnpm work-stats` regenerates the snapshot from git-ignored local config (`scripts/work-stats.local.json`).
- **The repo is public.** `src/content/no-company-names.test.ts` scans source, content and build output against a git-ignored denylist (`scripts/work-stats.denylist.local.txt`). Never commit employer, client or repo names.
- **Routes.** `[lang]/index.astro` and published drops are prerendered via `getStaticPaths`. `[...path].astro` handles the root redirect (by `Accept-Language`, default `en`) and localized 404s on the server adapter. There are also an OG image (`[lang]/[image].png.ts`, satori), the sitemap and robots. The adapter is Vercel when `VERCEL=1`, standalone Node otherwise.
- **Motion layer (`src/motion`).** It only enhances markup that already exists, and all text must be in the server HTML. Import GSAP from `@/motion/gsap`, which registers plugins client-side only. Respect `useMotionPrefs`: reduced motion means no pinning, scrubbing or smooth scroll. The label cursor only runs on `(hover: hover) and (pointer: fine)`. Touch devices and viewports under 768px get simplified animations.
- **Live layer (`src/components/live`, `src/lib/api.ts`).** It never blocks render. The status goes `CHECKING SYSTEMS…`, then `OFFLINE` after 2.5 s, with retries at 3/6/12 s and then every 60 s. Responses are validated against `src/lib/api-schemas.ts`, and an off-contract response counts as offline. The contact form falls back to a mailto link.
- **Env.** Env vars are read only through `src/lib/env.ts` (`PUBLIC_API_URL`, `PUBLIC_SITE_URL`) and `src/lib/server-env.ts` (`CONTENT_DIR`, for the content readers; no `import.meta`, so the Playwright specs can load them). `astro.config.mjs` asserts that a Vercel production build has an API URL. `PUBLIC_*` values are inlined at build time.
- **Styling.** CSS Modules per component, with design tokens in `src/styles/tokens.css` (the "Orquídea" palette). The comments in that file record each colour's WCAG contrast. Keep text at AA or better, because the a11y budget is enforced.

## Conventions

- Commits use Conventional Commits with a scope, e.g. `feat(contact): …`, `fix(drops): …`.
- Design specs and implementation plans go in `docs/superpowers/specs/` and `docs/superpowers/plans/` (dated, mostly in Spanish). HTML design explorations go in `design/`.
