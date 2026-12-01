# portfolio-web

Personal portfolio of a backend developer, built so the site itself is part of the proof: a content-driven Next.js frontend with GSAP-animated sections, backed by a real API of its own for the live parts of the page. Bilingual (es/en), dark only, and designed so a recruiter can find the role, availability, CV and contact in seconds while a tech lead can dig into the case studies.

![Home page, English version](docs/screenshot.png)

The screenshot shows the offline state on purpose: with no API running, the status indicator says `OFFLINE` instead of faking a healthy backend.

## Features

- **Kinetic hero**: oversized outlined/solid typography that moves with the scroll.
- **Story-stack drops**: projects ("drops") pinned and stacked as you scroll, each one linking to a full case study at `/[lang]/drops/[slug]`.
- **Typing changelog**: career entries typed out like release notes.
- **Label cursor**: a small label that trails the pointer and names what you are hovering (`VIEW DROP`, `DOWNLOAD CV`, ...). The native cursor always stays visible.
- **Live status from the companion API**: system status, GitHub activity grid and a contact form. The page never waits for the API: it shows `CHECKING SYSTEMS…`, then `OFFLINE` after 2.5 s, and the contact form falls back to a plain email link. The API scales to zero, so after a failure the status is retried at 3, 6 and 12 s (then every 60 s); when it comes back the activity grid re-fetches once and the form re-enables. Responses are validated against the API contract, and an off-contract one counts as offline.
- **Spanish and English**: locale-prefixed routes (`/es`, `/en`), redirect by `Accept-Language` (default `en`), `hreflang` alternates, sitemap and per-locale Open Graph image.
- **Accessible motion**: with `prefers-reduced-motion` there is no pinning, scrubbing or smooth scroll; the label cursor only runs with a fine, hover-capable pointer (`(hover: hover) and (pointer: fine)`), so touch devices never get it whatever their width; touch devices and viewports under 768px get simplified animations. All text is in the server HTML, animations only transform what already exists.
- **Budgets enforced in CI**: Lighthouse (mobile) performance ≥ 0.85, accessibility ≥ 0.95, LCP ≤ 2500 ms.

## Tech stack

Next.js 16 (App Router) · React 19 · TypeScript (strict) · GSAP + Lenis · CSS Modules with design tokens · `next/font` (Anton, Inter, JetBrains Mono) · MDX case studies (`next-mdx-remote`) · Zod for content validation · Vitest + Testing Library · Playwright + axe · Lighthouse CI · pnpm.

Anton font © The Anton Project Authors, SIL Open Font License 1.1 (license text in `src/assets/fonts/OFL.txt`).

## Architecture

```
content/ (JSON + MDX, validated with Zod)
   │  src/content/load.ts   (server-only reader)
   ▼
Server components (src/app, src/components)   → complete, indexable HTML
   │
   ▼
Client motion layer (src/motion)               → GSAP/Lenis enhance existing markup
Client live layer (src/components/live)        → fetches the companion API after render
```

- **Content layer**: everything the visitor reads lives in `content/{es,en}` and `content/drops/{es,en}`. Schemas in `src/content/schemas.ts`; a parity test fails the build if a key or drop exists in one language and not the other. UI strings live in `src/i18n/dictionaries`.
- **Server components** render all copy, so the page is fully readable without JavaScript.
- **Client motion layer** only decorates: if it fails or is disabled, the content is still there.
- **API contract** (companion API, read from `NEXT_PUBLIC_API_URL`):

| Endpoint | Purpose |
| --- | --- |
| `GET /status` | `ONLINE` / `DEGRADED`, version, uptime, database and GitHub health |
| `GET /activity` | last 112 days of GitHub contributions (with a `stale` flag) |
| `POST /contact` | contact form (`202`, `400`, `429` rate limited, `503`) |

The API lives in a separate repo, [portfolio-api](../portfolio-api) (NestJS; local path for now, to be replaced with its GitHub URL).

## Local development

Requires Node 22 and pnpm 12.

```bash
pnpm i
cp .env.example .env.local
pnpm dev            # http://localhost:3000
```

Environment variables (see `.env.example`):

| Variable | Default | Used for |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` (required on Vercel production builds) | base URL of the companion API |
| `NEXT_PUBLIC_SITE_URL` | `https://$VERCEL_PROJECT_PRODUCTION_URL`, else `http://localhost:3000` | canonical origin for metadata, sitemap and robots |

Both are read only through `src/lib/env.ts` (empty values count as unset, trailing slashes are trimmed). A Vercel production build (`VERCEL_ENV=production`) without `NEXT_PUBLIC_API_URL` fails in `next.config.ts` instead of shipping live widgets that call localhost.

The live sections need the API: start `portfolio-api` (see its README) on port 3001. Without it the site works and shows the honest offline state.

## Tests

```bash
pnpm lint && pnpm typecheck
pnpm test           # unit tests (Vitest)
pnpm e2e            # Playwright (builds and serves the site itself; with CI set it expects an existing build)
pnpm build && pnpm exec lhci autorun   # Lighthouse budgets (lighthouserc.json)
```

Playwright projects: `desktop` (untagged tests), `mobile` (`@mobile`, Pixel 7), `reduced` (`@reduced`, reduced motion) and `fixtures` (`@fixtures`, a second build on port 3100 with `CONTENT_DIR=e2e/fixtures/content`). E2E never depends on the real API: calls are mocked, and unmocked ones just resolve to `OFFLINE`. The first run needs `pnpm exec playwright install chromium`. `lhci` needs a Chrome/Chromium; if none is found set `CHROME_PATH`.

CI (`.github/workflows/ci.yml`) runs install, lint, typecheck, unit tests, build, e2e and Lighthouse on pull requests and pushes to `main`.

## Editing content

No component changes needed:

- Profile, about, changelog and stack: `content/es/*.json` and `content/en/*.json` (keep both languages in sync).
- Case studies ("drops"): copy a `drop-0X.mdx` in `content/drops/es/` and `content/drops/en/` with the same file name; follow the guide in `content/drops/TEMPLATE.mdx.md` (written in Spanish). Set `status: published` to open its page; `coming-soon` shows a card only.
- CV: edit `cv/es.json` and `cv/en.json`, then run `pnpm cv` to regenerate `public/cv/BM_CV_ES.pdf` and `public/cv/BM_CV_EN.pdf`.
- Hero: `content/<lang>/hero.json` mirrors `portfolio-api/src/profile/content/<lang>.ts` (headlines and data, same shape; each headline line at most 14 characters). It is the local fallback when the API cannot be reached: when you edit one, update the other, and copy it to `e2e/fixtures/content/<lang>/hero.json`. The drops headline is not copied: it is computed from the published drops. The revealed code lives in `content/xray/*.txt` (real excerpts, first line is the source path).
- Real email and social links: `content/*/profile.json` (currently placeholders).

## Deploy

Designed for Vercel (zero config):

1. Import the repo and set `NEXT_PUBLIC_API_URL` to the deployed API and `NEXT_PUBLIC_SITE_URL` to the final site URL.
2. Add the resulting site URL to the API's `CORS_ORIGIN`, otherwise the browser blocks the live calls and the site shows `OFFLINE`.
3. `NEXT_PUBLIC_*` values are inlined at build time, so redeploy after changing them.

`AGENTS.md` holds guidance for AI coding agents about the Next.js version used here.
