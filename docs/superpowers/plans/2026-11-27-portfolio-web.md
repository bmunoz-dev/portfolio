# Portfolio Web Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the portfolio frontend: the dark editorial-streetwear site with kinetic hero, scroll-driven drop cards, changelog notifications, custom label cursor, live backend data and es/en content.

**Architecture:** Next.js App Router under `src/app/[lang]/`. Content lives in JSON/MDX files validated with zod and is read on the server. All text is server-rendered. Animation is layered on top by client components (GSAP + ScrollTrigger + SplitText, Lenis), gated by a single motion-preferences hook. Live data (`/status`, `/activity`, `/contact`) is fetched client-side from the API in `portfolio-api-plan`, so the backend never blocks rendering.

**Tech Stack:** Node 22, pnpm, Next.js (latest stable at scaffold time, App Router) + React + TypeScript strict, plain CSS with custom properties (no Tailwind), `next/font/google` (Anton, Inter, JetBrains Mono), zod, gray-matter + next-mdx-remote (RSC), gsap (ScrollTrigger, SplitText), lenis, Vitest + Testing Library, Playwright + @axe-core/playwright, Lighthouse CI.

**Spec:** `docs/superpowers/specs/2026-11-27-portfolio-design.md` · **Visual reference:** `docs/superpowers/specs/assets/hero-mockup.html` · **API contract:** "API Contract" section of `docs/superpowers/plans/2026-11-27-portfolio-api.md`

**Repository:** git repo at `/home/bmunoz/personal/portfolio` (this folder; scaffold the Next.js app at its root, keeping `docs/`).

## Global Constraints

- Dark mode only. Design tokens copied verbatim from spec §5: bg `#0a0a0c`; grid lines `#ffffff07` at 40px cells; text `#ededf0`, secondary `#9a9aa0`, muted `#6e6e76`, borders `#3a3a40`; accent `#9b6bff`; lavender `#c9b2ff`.
- Purple appears **only** where spec §5 lists it. Glow on outlines uses `filter: drop-shadow(...)`, never `text-shadow` (which fills outlined glyphs).
- Fonts are self-hosted via `next/font` with the `latin` subset: Anton (display), Inter (text), JetBrains Mono (data/labels).
- No skill bars or percentages. No "Open to work" sticker. No assets, copy or code taken from the reference sites.
- Every piece of text is present in the server HTML. Animations only transform elements that already exist.
- `prefers-reduced-motion: reduce` → no pinning, no scrub, no Lenis, at most opacity fades. `(hover: none), (pointer: coarse)` → no custom cursor and simplified (unpinned) animations. Viewports under 768px get the same simplified animations.
- Full keyboard navigation with a visible focus ring (`outline: 2px solid #9b6bff; outline-offset: 3px`).
- Locales `es` and `en`. Default `en` when `Accept-Language` matches neither.
- API base URL comes from `NEXT_PUBLIC_API_URL` (default `http://localhost:3001`). Live data never blocks render and never shows a fake `ONLINE`.
- Budgets (Lighthouse, mobile): performance ≥ 0.85, accessibility ≥ 0.95, LCP < 2500 ms.
- Commits use Conventional Commits. Add `.superpowers/` to `.gitignore`.

## Review Focus

- Backend slow or down (a cold start can take 10 s) → the page renders immediately, the indicator shows `CHECKING SYSTEMS…`, then `OFFLINE` after the 2500 ms timeout, and the contact form falls back to the email link (tests in Tasks 4 and 5).
- Visitor with reduced motion → all sections fully visible, no pin-spacers, no smooth scroll (tests in Tasks 6, 8 and 9).
- Phone or touch device → no custom cursor element, and the drops render as a plain vertical list that scrolls natively (tests in Tasks 7 and 9).
- A key present in `es` content but missing in `en` (or the reverse) → the content parity test fails the build instead of rendering empty text (test in Task 2).
- Deep link to an unknown slug or a `coming-soon` drop → a styled 404, not a crash (test in Task 10).

---

### Task 1: Scaffold, design tokens and locale routing

**Files:**
- Create: Next.js app at repo root via `pnpm create next-app@latest . --ts --eslint --app --src-dir --no-tailwind --import-alias "@/*" --use-pnpm` (move `docs/` aside if the CLI refuses a non-empty dir, then restore it)
- Create: `src/styles/tokens.css`, `src/styles/globals.css`, `src/app/fonts.ts`
- Create: `src/i18n/config.ts`, `src/i18n/negotiate.ts`, `src/i18n/dictionaries/{es,en}.json`, `src/i18n/get-dictionary.ts`
- Create: `src/middleware.ts` (use the file name your Next version expects: `middleware.ts`, or `proxy.ts` in Next ≥ 16)
- Create: `src/app/[lang]/layout.tsx`, `src/app/[lang]/page.tsx` (placeholder `<main>`), and delete the default `src/app/page.tsx`
- Create: `vitest.config.ts`, `playwright.config.ts`
- Test: `src/i18n/negotiate.test.ts`, `e2e/locale.spec.ts`

**Interfaces:**
- Produces: `locales = ['es','en'] as const`, `type Locale`, `defaultLocale: Locale = 'en'`, `isLocale(x: string): x is Locale`.
- Produces: `negotiateLocale(acceptLanguage: string | null): Locale`, `getDictionary(lang: Locale): Dictionary`. The `Dictionary` keys are `nav.{work,cases,about,contact}`, `cursor.{scroll,viewDrop,comingSoon,cv,open}`, `status.{online,degraded,offline,checking}`, `statusFoot.{online,degraded,offline,checking}`, `contact.*`, `activity.*`, `drops.comingSoon`, `notFound.*`. The `en` values for `statusFoot` are `ALL SYSTEMS NOMINAL`, `PARTIAL OUTAGE`, `BACKEND UNREACHABLE` and `CHECKING SYSTEMS…`.
- Produces: CSS custom properties in `tokens.css`: `--bg --grid --ink --ink-2 --ink-3 --line --acc --acc-2 --font-display --font-text --font-mono`.
- Produces: Playwright projects `desktop` (Desktop Chrome), `mobile` (Pixel 7), `reduced` (Desktop Chrome + `reducedMotion: 'reduce'`); `webServer` runs `pnpm build && pnpm start` on port 3000.
- Scripts: `test` (vitest run), `e2e` (playwright test), `typecheck` (tsc --noEmit).

- [ ] **Step 1: Write the failing tests**

```ts
// src/i18n/negotiate.test.ts
it.each([['es-CO,es;q=0.9,en;q=0.8','es'],['en-US,en;q=0.9','en'],['fr-FR,fr;q=0.9','en'],[null,'en'],['de;q=0.9,es;q=0.5','es']])
  ('%s → %s', (h, l) => expect(negotiateLocale(h)).toBe(l));

// e2e/locale.spec.ts
test('root redirects by Accept-Language', async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: { 'Accept-Language': 'es-CO,es;q=0.9' } });
  const page = await ctx.newPage(); await page.goto('/'); await expect(page).toHaveURL(/\/es$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
});
test('unknown locale segment is 404', async ({ page }) => { const r = await page.goto('/fr'); expect(r?.status()).toBe(404); });
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test negotiate && pnpm e2e locale --project=desktop` · Expected: FAIL
- [ ] **Step 3: Implement config, negotiation (q-weighted, first supported wins), dictionaries, middleware redirect for paths without a locale, `[lang]` layout with `<html lang>`, fonts and tokens** (`generateStaticParams` returns both locales; `dynamicParams = false`)
- [ ] **Step 4: Run and verify they pass** — same command · Expected: PASS
- [ ] **Step 5: Commit** — `git init && git add -A && git commit -m "chore: scaffold Next.js app with tokens, fonts and es/en routing"`

---

### Task 2: Content layer

**Files:**
- Create: `src/content/schemas.ts`, `src/content/load.ts`
- Create: `content/{es,en}/profile.json`, `content/{es,en}/changelog.json`, `content/{es,en}/stack.json`, `content/{es,en}/about.json`
- Create: `content/drops/{es,en}/drop-01.mdx`, `drop-02.mdx`, `drop-03.mdx` (placeholders, `status: coming-soon`)
- Create: `content/drops/TEMPLATE.mdx.md` (author guide: frontmatter fields + the section order Problema → Arquitectura → Decisiones y trade-offs → Resultados → Stack → Links; not routed)
- Test: `src/content/load.test.ts`, `src/content/parity.test.ts`

**Interfaces:**
- Produces (zod schemas and inferred types):
  - `Profile { displayName; tagline; availability; spec: { model; role; collection; material }; cvUrl; email; links: { github; linkedin } }`. Placeholder values come from the mockup: displayName `B. Muñoz`; spec `B. MUÑOZ / BACKEND DEV / SS / 2026 / NODE · PY · SQL`; availability `AVAILABLE · REMOTE / HÍBRIDO`; tagline es `Diseño sistemas que no se caen. APIs, datos y arquitectura pensadas para escalar.`.
  - `ChangelogEntry { version; company; period; summary; impact?: string }` (2 placeholder entries)
  - `StackGroup { category: 'languages'|'frameworks'|'data'|'infra'; items: { name; context }[] }`
  - `About { paragraphs: string[]; photo?: { src; alt } }`
  - `DropMeta { slug; order: number; status: 'coming-soon'|'published'; kind: 'case-study'|'side-project'; title; summary; metric?: { value; label }; stack?: string[]; links?: { repo?; demo? } }`
- Produces: `getProfile(lang)`, `getChangelog(lang)`, `getStack(lang)`, `getAbout(lang)`, `getDrops(lang): DropMeta[]` (sorted by `order`), `getDrop(lang, slug): { meta: DropMeta; body: string } | null`. All are sync server-only functions that read from `process.env.CONTENT_DIR ?? path.join(process.cwd(), 'content')` and throw a descriptive error on schema failure.

- [ ] **Step 1: Write the failing tests**

```ts
// load.test.ts
it('loads three coming-soon drops in order', () => {
  const d = getDrops('es'); expect(d.map(x => x.order)).toEqual([1, 2, 3]); expect(d.every(x => x.status === 'coming-soon')).toBe(true);
});
it('returns null for an unknown slug', () => expect(getDrop('en', 'nope')).toBeNull());
it('throws naming the file when a schema is violated', () => {
  process.env.CONTENT_DIR = path.join(__dirname, '__fixtures__/broken');
  expect(() => getProfile('en')).toThrow(/profile\.json/);
});

// parity.test.ts — es and en must expose the same structure
it.each(['profile', 'changelog', 'stack', 'about'])('%s has the same keys in es and en', (name) => {
  expect(shapeOf(read('es', name))).toEqual(shapeOf(read('en', name)));
});
it('drops have the same slugs in es and en', () => expect(getDrops('es').map(d => d.slug)).toEqual(getDrops('en').map(d => d.slug)));
```

(`shapeOf` = a recursive helper in the test that replaces leaf values with their `typeof` and arrays with their length plus the first element's shape.)

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test content` · Expected: FAIL
- [ ] **Step 3: Implement schemas, loaders and placeholder content** (`pnpm add zod gray-matter`)
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(content): add validated es/en content layer with placeholder drops"`

---

### Task 3: Static page — nav, hero and all sections

The page must match the mockup pixel-faithfully at 1280px wide, with no animation yet.

**Files:**
- Create: `src/components/brand/GlassesLogo.tsx` (the SVG from the mockup)
- Create: `src/components/layout/{Nav,LangSwitch,Footer}.tsx`
- Create: `src/components/hero/{Hero,SpecLabel,AvailabilityPill,ScanLine,Barcode}.tsx` + `Hero.module.css`
- Create: `src/components/sections/{SectionHeader,Drops,DropCard,Changelog,Material,About,Contact}.tsx` + CSS modules
- Modify: `src/app/[lang]/page.tsx`
- Test: `src/components/hero/Hero.test.tsx`, `e2e/page.spec.ts`

**Interfaces:**
- Consumes: Task 2 loaders and the Task 1 dictionary.
- Produces: section anchors `#work`, `#changelog`, `#material`, `#about`, `#contact`, with headers `01 DROPS`, `02 CHANGELOG`, `03 MATERIAL`, `04 ABOUT` and `05 CONTACT`.
- Produces DOM hooks for later tasks: the hero letters are wrapped as `<span data-kinetic="BACK">` / `<span data-kinetic="END">` (END in outline + purple `.` as a separate `<span data-kinetic-dot>`); `<div data-hero-foot>` holds the left `SYS.TIME` and the right `[data-status-foot]` text; `<span data-status-dot>` in the nav; `<section id="work" data-drops>` with `<article data-drop data-status="coming-soon|published">`; `<ol data-changelog>` with `<li data-changelog-entry>`; `data-cursor="<dictionary key>"` on interactive elements (`cv` on the CV link, `viewDrop`/`comingSoon` on drop cards, `open` on other links); `<div id="activity-slot">` inside About; `<div id="contact-form-slot">` inside Contact.
- The footer has a link `API · /docs` → `${NEXT_PUBLIC_API_URL}/docs` with copy from `dict.footer.apiDocs` (es: `Ver la API de este portafolio`, en: `See this portfolio's API`). Spec §9 requires it. Add the `footer.apiDocs` key to the dictionaries.
- Coming-soon drop card text: `DROP 0X · COMING SOON`. Its title is the placeholder title, and it is **not** a link. The first card gets the 5px purple offset shadow.

- [ ] **Step 1: Write the failing tests**

```tsx
// Hero.test.tsx
it('renders the spec label rows and availability from profile', () => {
  render(<Hero profile={profileFixture} dict={dictEn} />);
  for (const t of ['MODEL', 'B. MUÑOZ', 'ROLE', 'BACKEND DEV', 'COLLECTION', 'SS / 2026', 'MATERIAL']) expect(screen.getByText(t)).toBeInTheDocument();
  expect(screen.getByText('AVAILABLE · REMOTE / HÍBRIDO')).toBeInTheDocument();
  expect(screen.getByRole('link', { name: /cv/i })).toHaveAttribute('href', profileFixture.cvUrl);
});
it('exposes the headline as one accessible heading', () => {
  render(<Hero profile={profileFixture} dict={dictEn} />);
  expect(screen.getByRole('heading', { level: 1 })).toHaveAccessibleName(/back\s*end/i);
});

// e2e/page.spec.ts
for (const lang of ['es', 'en']) test(`${lang}: all five sections render`, async ({ page }) => {
  await page.goto(`/${lang}`);
  for (const id of ['work', 'changelog', 'material', 'about', 'contact']) await expect(page.locator(`#${id}`)).toBeVisible();
  await expect(page.locator('[data-drop]')).toHaveCount(3);
});
test('no serious accessibility violations', async ({ page }) => {
  await page.goto('/en'); const r = await new AxeBuilder({ page }).analyze();
  expect(r.violations.filter(v => ['serious', 'critical'].includes(v.impact!))).toEqual([]);
});
test('keyboard reaches nav, CV and contact links with visible focus', async ({ page }) => {
  await page.goto('/en'); await page.keyboard.press('Tab');
  await expect(page.locator(':focus')).toHaveCSS('outline-color', 'rgb(155, 107, 255)');
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test Hero && pnpm e2e page --project=desktop` · Expected: FAIL
- [ ] **Step 3: Implement the components to match `hero-mockup.html`** (`pnpm add -D @axe-core/playwright @testing-library/react @testing-library/jest-dom jsdom`). Use `<h1>` with a visually hidden "Backend" label plus `aria-hidden` letter spans.
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS. Also open `/es` in a browser next to the mockup and compare the two by eye.
- [ ] **Step 5: Commit** — `git commit -am "feat(ui): static hero and sections matching approved mockup"`

---

### Task 4: API client and live system status

**Files:**
- Create: `src/lib/api.ts`, `src/lib/status-view.ts`, `src/components/live/StatusProvider.tsx`, `src/components/live/StatusDot.tsx`, `src/components/live/StatusFoot.tsx`
- Modify: `Nav.tsx`, `Hero.tsx` (mount the live components into the Task 3 hooks), `src/app/[lang]/layout.tsx` (wrap in `StatusProvider`)
- Test: `src/lib/api.test.ts`, `src/lib/status-view.test.ts`, `e2e/status.spec.ts`

**Interfaces:**
- Consumes: `SystemStatus` from the API contract.
- Produces: `fetchJson<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T>` (default timeout 2500 ms; on failure throws `class ApiError extends Error { constructor(public status: number | 'timeout' | 'network') }`); `getStatus(): Promise<SystemStatus>`; `getActivity(): Promise<Activity>`; `postContact(body): Promise<void>`.
- Produces: `type StatusView = 'checking' | 'online' | 'degraded' | 'offline'`; `toStatusView(s: SystemStatus | null, error: boolean): StatusView`; `useSystemStatus(): StatusView` (fetches on mount, then every 60 s, and pauses while the tab is hidden).
- Status dot visuals: `online` is a solid purple dot with glow; `degraded` is a purple outline that pulses (no pulse under reduced motion); `offline` is `#6e6e76` with no glow; `checking` is a purple outline with no pulse.

- [ ] **Step 1: Write the failing tests**

```ts
// status-view.test.ts
it('checking before any answer', () => expect(toStatusView(null, false)).toBe('checking'));
it('offline on error', () => expect(toStatusView(null, true)).toBe('offline'));
it('maps ONLINE/DEGRADED', () => { expect(toStatusView(ok('ONLINE'), false)).toBe('online'); expect(toStatusView(ok('DEGRADED'), false)).toBe('degraded'); });

// api.test.ts
it('rejects with timeout after 2500 ms', async () => {
  vi.useFakeTimers(); vi.stubGlobal('fetch', (_: any, i: RequestInit) => new Promise((_, rej) => i.signal!.addEventListener('abort', () => rej(new DOMException('', 'AbortError')))));
  const p = getStatus(); vi.advanceTimersByTime(2500); await expect(p).rejects.toMatchObject({ status: 'timeout' });
});

// e2e/status.spec.ts (page.route mocks `${API}/status`)
test('shows ONLINE + ALL SYSTEMS NOMINAL', async ({ page }) => { mockStatus(page, 'ONLINE'); await page.goto('/en'); await expect(page.locator('[data-status-foot]')).toHaveText('ALL SYSTEMS NOMINAL'); });
test('shows PARTIAL OUTAGE when DEGRADED', async ({ page }) => { mockStatus(page, 'DEGRADED'); await page.goto('/en'); await expect(page.locator('[data-status-foot]')).toHaveText('PARTIAL OUTAGE'); });
test('renders immediately and goes OFFLINE when the API hangs', async ({ page }) => {
  await page.route('**/status', () => {}); // never fulfil
  await page.goto('/en'); await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('[data-status-foot]')).toHaveText('CHECKING SYSTEMS…');
  await expect(page.locator('[data-status-foot]')).toHaveText('BACKEND UNREACHABLE', { timeout: 4000 });
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test api status-view && pnpm e2e status --project=desktop` · Expected: FAIL
- [ ] **Step 3: Implement** — Step 1's tests determine the behavior.
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(live): show real backend status with honest offline fallback"`

---

### Task 5: Contact form and activity panel

**Files:**
- Create: `src/components/live/ContactForm.tsx` + CSS module, `src/components/live/ActivityPanel.tsx` + CSS module, `src/lib/contact-validation.ts`
- Modify: `Contact.tsx`, `About.tsx` (mount into the slots)
- Test: `src/lib/contact-validation.test.ts`, `src/components/live/ContactForm.test.tsx`, `e2e/live.spec.ts`

**Interfaces:**
- Consumes: `postContact`, `getActivity`, `useSystemStatus` (Task 4).
- Produces: `validateContact(input): Record<'name'|'email'|'message', string> | null` mirroring the API rules (name 2–100, email, message 10–2000). The form has a hidden honeypot `website` input (`tabIndex={-1}`, `autoComplete="off"`, visually hidden, `aria-hidden`).
- Form states: `idle | sending | sent | error | rate-limited | unavailable`. `unavailable` is used when the status view is `offline` or the submit fails with a network or timeout error. In that state the inputs are disabled and the form shows `mailto:` the profile email. Terminal look: the prompt label `visitor@portfolio:~/contact$`.
- Activity panel: a 16 × 7 grid (112 cells, oldest top-left, column-major by week). Levels 0–4 map to `#ffffff12`, `#3a2d5c`, `#5d43a3`, `#8b5cf6`, `#c9b2ff`. Header: `SYSTEM.ACTIVITY` + `{totalContributions} contributions · last 16 weeks`. A small `CACHED` tag appears when `stale`. On any error the panel shows `ACTIVITY FEED OFFLINE` in muted text, keeping the same height.

- [ ] **Step 1: Write the failing tests**

```ts
// contact-validation.test.ts
it('accepts valid input', () => expect(validateContact({ name: 'Ada', email: 'ada@example.com', message: 'Hola, me interesa tu perfil' })).toBeNull());
it('flags all three invalid fields', () => expect(Object.keys(validateContact({ name: 'A', email: 'x', message: 'short' })!)).toEqual(['name', 'email', 'message']));

// ContactForm.test.tsx
it('shows field errors without calling the API', async () => { /* submit empty → errors visible, postContact not called */ });
it('shows rate-limited copy on 429', async () => { postContact.mockRejectedValue(new ApiError(429)); /* submit valid → dict.contact.rateLimited visible */ });

// e2e/live.spec.ts
test('submits and shows the sent state', async ({ page }) => { /* mock POST /contact 202 → sent message */ });
test('falls back to email when backend is offline', async ({ page }) => {
  await page.route('**/status', r => r.abort()); await page.goto('/en');
  await expect(page.locator('#contact-form-slot input[name="email"]')).toBeDisabled();
  await expect(page.locator('#contact-form-slot a[href^="mailto:"]')).toBeVisible();
});
test('activity renders 112 cells, and an offline note on 503', async ({ page }) => { /* mock 200 → 112 cells; mock 503 → "ACTIVITY FEED OFFLINE" */ });
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test contact-validation ContactForm && pnpm e2e live --project=desktop` · Expected: FAIL
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(live): add contact form with email fallback and GitHub activity panel"`

---

### Task 6: Motion foundation (GSAP, Lenis, preferences)

**Files:**
- Create: `src/motion/gsap.ts`, `src/motion/useMotionPrefs.ts`, `src/motion/SmoothScroll.tsx`, `src/motion/MotionProvider.tsx`
- Modify: `src/app/[lang]/layout.tsx`
- Test: `src/motion/useMotionPrefs.test.ts`, `e2e/motion.spec.ts`

**Interfaces:**
- Produces: `gsap.ts` registers `ScrollTrigger` and `SplitText` once (client-only) and re-exports `gsap`, `ScrollTrigger`, `SplitText`.
- Produces: `type MotionPrefs = { reduced: boolean; finePointer: boolean; wide: boolean; full: boolean }` where `full = !reduced && finePointer && wide` (`wide` = `(min-width: 768px)`); `useMotionPrefs(): MotionPrefs` (reactive to media-query changes); `MotionProvider` exposes it through context.
- Produces: `SmoothScroll` mounts Lenis only when `!reduced`, drives it from `gsap.ticker`, calls `ScrollTrigger.update` on Lenis scroll, and calls `ScrollTrigger.refresh()` when `MotionPrefs` change.

- [ ] **Step 1: Write the failing tests**

```ts
// useMotionPrefs.test.ts (matchMedia mocked)
it('full only when not reduced, fine pointer and wide', () => { mockMQ({ reduce: false, fine: true, wide: true }); expect(renderHook(useMotionPrefs).result.current.full).toBe(true); });
it('not full under reduced motion', () => { mockMQ({ reduce: true, fine: true, wide: true }); expect(renderHook(useMotionPrefs).result.current.full).toBe(false); });

// e2e/motion.spec.ts
test('Lenis active on desktop', async ({ page }) => { await page.goto('/en'); await expect(page.locator('html')).toHaveClass(/lenis/); });
test('no Lenis under reduced motion @reduced', async ({ page }) => { await page.goto('/en'); await expect(page.locator('html')).not.toHaveClass(/lenis/); });
```

(The `reduced` Playwright project runs tests whose names include `@reduced`; the `desktop` project skips them.)

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test useMotionPrefs && pnpm e2e motion` · Expected: FAIL
- [ ] **Step 3: Implement** (`pnpm add gsap lenis`)
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(motion): add GSAP/Lenis foundation gated by motion preferences"`

---

### Task 7: Custom label cursor

**Files:**
- Create: `src/motion/cursor/resolveCursorLabel.ts`, `src/motion/cursor/Cursor.tsx` + CSS module
- Modify: `src/app/[lang]/layout.tsx` (mount once so it persists across routes)
- Test: `src/motion/cursor/resolveCursorLabel.test.ts`, `e2e/cursor.spec.ts`

**Interfaces:**
- Consumes: `useMotionPrefs` (Task 6), the `data-cursor` hooks (Task 3), `dict.cursor` (Task 1).
- Produces: `resolveCursorLabel(target: Element | null, dict: Dictionary['cursor'], inHero: boolean): string | null`. It uses the closest `[data-cursor]` key's text. Over the hero it returns `dict.scroll`. Over plain text, form inputs or any other element it returns `null`, which shrinks the cursor to a 10px outlined square.
- Visual: a rectangle with a 1.5px `#9b6bff` border, `drop-shadow(0 0 6px #9b6bff66)`, transparent background, JetBrains Mono 11px with `letter-spacing: .14em` in `#c9b2ff`, and 6px × 10px padding. It follows the pointer with lerp factor `0.18` per frame (`1` under reduced motion). It is `pointer-events: none` and `aria-hidden`. Width and height animate between label sizes over 200 ms. The native cursor stays visible over form fields.
- Rendered only when `finePointer` is true. The element has `data-testid="cursor"`.

- [ ] **Step 1: Write the failing tests**

```ts
// resolveCursorLabel.test.ts
it('uses the closest data-cursor key', () => { document.body.innerHTML = '<a data-cursor="cv"><span id="t">CV</span></a>'; expect(resolveCursorLabel(document.getElementById('t'), dictEn.cursor, false)).toBe(dictEn.cursor.cv); });
it('returns SCROLL inside the hero without a key', () => expect(resolveCursorLabel(document.body, dictEn.cursor, true)).toBe(dictEn.cursor.scroll));
it('returns null elsewhere', () => expect(resolveCursorLabel(document.body, dictEn.cursor, false)).toBeNull());

// e2e/cursor.spec.ts
test('shows COMING SOON over a placeholder drop', async ({ page }) => {
  await page.goto('/en'); await page.locator('[data-drop]').first().hover();
  await expect(page.getByTestId('cursor')).toHaveText(dictEn.cursor.comingSoon);
});
test('no custom cursor on touch devices @mobile', async ({ page }) => { await page.goto('/en'); await expect(page.getByTestId('cursor')).toHaveCount(0); });
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test resolveCursorLabel && pnpm e2e cursor` · Expected: FAIL
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(motion): add contextual label cursor"`

---

### Task 8: Kinetic hero typography

**Files:**
- Create: `src/motion/hero/HeroKinetic.tsx`, `src/motion/hero/heroTimeline.ts`
- Modify: `Hero.tsx`
- Test: `src/motion/hero/heroTimeline.test.ts`, `e2e/hero.spec.ts`

**Interfaces:**
- Consumes: `[data-kinetic]` spans (Task 3), `MotionPrefs` (Task 6).
- Produces: `buildHeroTimeline(root: HTMLElement): gsap.core.Timeline`. It splits BACK and END into chars with SplitText and builds a scrub timeline: letters drift apart, rotate between ±90° and change scale (0.6–1.8). The SPEC label and the pill counter-move. The END outline and the dot keep their purple glow throughout. The composition resolves so the letters exit up-left and the hero foot stays readable. Exact curves are the builder's call.
- Modes:
  - `full`: pin the hero, `start: 'top top'`, `end: '+=120%'`, `scrub: 0.6`.
  - Not full and not reduced: no pin; a single entrance stagger of the letters on load (≤ 800 ms).
  - Reduced: nothing.
- Cleanup: `ctx.revert()` on unmount and when the mode changes.

- [ ] **Step 1: Write the failing tests**

```ts
// heroTimeline.test.ts (jsdom; gsap works headless)
it('splits both words into chars and has a positive duration', () => {
  const root = heroFixture(); const tl = buildHeroTimeline(root);
  expect(root.querySelectorAll('[data-kinetic] .char').length).toBe(7); // B A C K E N D
  expect(tl.duration()).toBeGreaterThan(0);
});

// e2e/hero.spec.ts
test('desktop pins the hero for ~1.2 viewports then releases', async ({ page }) => {
  await page.goto('/en'); await expect(page.locator('.pin-spacer')).toHaveCount(1);
  const vh = page.viewportSize()!.height; await page.mouse.wheel(0, vh * 1.4); await page.waitForTimeout(800);
  await expect(page.locator('#work')).toBeInViewport();
});
test('no pin and readable hero under reduced motion @reduced', async ({ page }) => {
  await page.goto('/en'); await expect(page.locator('.pin-spacer')).toHaveCount(0); await expect(page.locator('h1')).toBeVisible();
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm test heroTimeline && pnpm e2e hero` · Expected: FAIL
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(motion): kinetic scroll-scrubbed hero typography"`

---

### Task 9: Drops story stack and changelog notifications

**Files:**
- Create: `src/motion/drops/DropsStack.tsx`, `src/motion/changelog/ChangelogType.tsx`
- Modify: `Drops.tsx`, `Changelog.tsx`
- Test: `e2e/drops.spec.ts`, `e2e/changelog.spec.ts`

**Interfaces:**
- Consumes: `[data-drops]`, `[data-drop]`, `[data-changelog-entry]` (Task 3), `MotionPrefs` (Task 6).
- Drops in `full` mode:
  - The section pins with `end: '+=' + (cards × 80) + '%'`.
  - Cards stack in the centre, and each new card slides up over the previous one. The previous card scales to 0.94 and dims to 60%.
  - A row of N progress bars (2px, `#3a3a40` track, `#9b6bff` fill) above the stack fills in sync with the scroll, one bar per card.
  - The bars carry `data-progress` with their fill as a 0–1 value.
- Drops when not `full`: the plain grid from Task 3, or a vertical list under 768px, with no pin.
- Changelog in every mode except reduced: as each entry enters the viewport (`start: 'top 80%'`), it slides in from the right like a notification. Its summary types out with SplitText chars staggered at 12 ms per char, capped at 900 ms per entry. Text is in the DOM from the start (opacity animation only). Under reduced motion it is static.

- [ ] **Step 1: Write the failing tests**

```ts
// e2e/drops.spec.ts
test('progress bars fill as you scroll through the stack', async ({ page }) => {
  await page.goto('/en'); await page.locator('#work').scrollIntoViewIfNeeded();
  const first = page.locator('[data-progress]').first(); const before = Number(await first.getAttribute('data-progress'));
  await page.mouse.wheel(0, 600); await page.waitForTimeout(500);
  expect(Number(await first.getAttribute('data-progress'))).toBeGreaterThan(before);
});
test('plain list without pin on mobile @mobile', async ({ page }) => {
  await page.goto('/en'); await expect(page.locator('#work .pin-spacer, #work.pin-spacer')).toHaveCount(0);
  for (const card of await page.locator('[data-drop]').all()) { await card.scrollIntoViewIfNeeded(); await expect(card).toBeVisible(); }
});
test('all drops visible without pin @reduced', async ({ page }) => { await page.goto('/en'); await expect(page.locator('[data-drop]')).toHaveCount(3); await expect(page.locator('.pin-spacer')).toHaveCount(0); });

// e2e/changelog.spec.ts
test('entry text is in the DOM before animating', async ({ page }) => {
  await page.goto('/en'); const text = (await getChangelog('en'))[0].summary;
  await expect(page.locator('[data-changelog-entry]').first()).toContainText(text);
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm e2e drops changelog` · Expected: FAIL
- [ ] **Step 3: Implement**
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(motion): story-stack drops and typing changelog notifications"`

---

### Task 10: Case study page, 404 and page transition

**Files:**
- Create: `src/app/[lang]/drops/[slug]/page.tsx`, `src/components/case-study/{CaseStudyLayout,CaseStudyHeader}.tsx` + CSS
- Create: `src/app/[lang]/not-found.tsx`, `src/app/[lang]/template.tsx` (entrance transition)
- Create: `e2e/fixtures/content/` (a copy of `content/` with one `published` drop `fixture-drop`)
- Modify: `DropCard.tsx` (published cards link to `/${lang}/drops/${slug}` with `data-cursor="viewDrop"`)
- Test: `e2e/case-study.spec.ts`

**Interfaces:**
- Consumes: `getDrop`, `getDrops` (Task 2); `MotionPrefs` (Task 6).
- Produces: `generateStaticParams` returns only `published` drops for both locales; `dynamicParams = false`. The page renders `CaseStudyHeader` (kind, title, metric, stack chips, repo/demo links) and then the MDX body via `next-mdx-remote/rsc`. MDX `h2` headings get anchor ids.
- 404: styled like the site, with an `ERROR 404 · DROP NOT FOUND` label in mono, a large outlined `404` in Anton, and a link home. Copy comes from `dict.notFound`.
- Transition (`template.tsx`): on route entry, a `clip-path: inset(100% 0 0 0) → inset(0)` reveal of `<main>` over 500 ms. Under reduced motion it is replaced by a 150 ms opacity fade. The cursor is not affected (it lives in the layout).
- Playwright runs this spec against a server started with `CONTENT_DIR=e2e/fixtures/content` (separate `webServer` entry on port 3100 for project `fixtures`).

- [ ] **Step 1: Write the failing tests**

```ts
test('published drop renders its case study @fixtures', async ({ page }) => {
  await page.goto('/en/drops/fixture-drop');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/fixture/i);
  await expect(page.getByRole('heading', { level: 2, name: /architecture|arquitectura/i })).toBeVisible();
});
test('coming-soon and unknown slugs are styled 404s', async ({ page }) => {
  for (const s of ['drop-01', 'does-not-exist']) {
    const r = await page.goto(`/en/drops/${s}`); expect(r?.status()).toBe(404);
    await expect(page.getByText('404')).toBeVisible();
  }
});
```

- [ ] **Step 2: Run and verify they fail** — Run: `pnpm e2e case-study` · Expected: FAIL
- [ ] **Step 3: Implement** (`pnpm add next-mdx-remote`)
- [ ] **Step 4: Run and verify they pass** — same · Expected: PASS
- [ ] **Step 5: Commit** — `git commit -am "feat(case-study): add drop pages, styled 404 and route transition"`

---

### Task 11: SEO, performance budget, CI and README

**Files:**
- Create: `src/app/[lang]/opengraph-image.tsx` (dark card: BACK/END. + name), `src/app/sitemap.ts`, `src/app/robots.ts`, metadata in `[lang]/layout.tsx` (title, description, `alternates.languages`)
- Create: `public/cv/es.pdf`, `public/cv/en.pdf` (placeholder one-page PDFs; the author replaces them)
- Create: `lighthouserc.json`, `.github/workflows/ci.yml`, `README.md`

**Interfaces:**
- `lighthouserc.json`: collect `http://localhost:3000/en` and `/es` with the mobile preset, 3 runs. Assertions: `categories:performance >= 0.85`, `categories:accessibility >= 0.95`, `largest-contentful-paint <= 2500`, all with `error` level.
- CI (push/PR): `pnpm install --frozen-lockfile` → `pnpm lint` → `pnpm typecheck` → `pnpm test` → `pnpm build` → `pnpm e2e` (Playwright browsers installed) → `lhci autorun`.

- [ ] **Step 1: Verify the budgets locally** — Run: `pnpm build && pnpm start & npx @lhci/cli autorun` · Expected: all assertions pass. If performance falls below 0.85, fix it with lazy-mounted motion components (`next/dynamic`, `ssr: false` for `HeroKinetic`, `DropsStack`, `ChangelogType` and `Cursor`) and `font-display: swap`. Do not lower the budget.
- [ ] **Step 2: Verify the full suite** — Run: `pnpm lint && pnpm typecheck && pnpm test && pnpm e2e` · Expected: all PASS
- [ ] **Step 3: Commit** — `git add -A && git commit -m "chore: add SEO metadata, Lighthouse budgets, CI and README"`
- [ ] **Step 4 (author, manual): Deploy** to Vercel with `NEXT_PUBLIC_API_URL` pointing at the deployed API, then add the Vercel URL to the API's `CORS_ORIGIN`. This needs the author's accounts; the executor stops here and reports.
