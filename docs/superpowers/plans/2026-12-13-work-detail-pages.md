# Work Detail Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Each Home Power Colombia work area in About becomes a link row that opens `/[lang]/work/[id]`, a short page styled like a drop detail page and built around the stats snapshot.

**Architecture:** A new prerendered Astro route reads `getWork(lang)` in its frontmatter and passes one group to a React `WorkPage` (SiteFrame + a header using `CaseStudy.module.css` + `StatsBody`). The values that `Experience` computes for each group move into one helper that both use. `ProjectRow` stops being an accordion and becomes a link row.

**Tech Stack:** Astro 6, React 19, CSS Modules, Vitest + Testing Library, Playwright + axe.

**Spec:** `docs/superpowers/specs/2026-12-13-work-detail-pages-design.md`

## Global Constraints

- Content is read only in Astro frontmatter (`getWork`, `frameProps`), and React receives it as props (AGENTS.md).
- Every new UI string goes in both `src/i18n/dictionaries/en.json` and `es.json`.
- No company-internal names (clients, repos, products, work login) anywhere. `src/content/no-company-names.test.ts` must stay green.
- All page text and numbers are in the server HTML. No client fetch.
- URLs are `/{lang}/work/{id}` with no trailing slash (`trailingSlash: "never"`).
- Commits are authored as `bmunoz-dev <bayrol.dev@gmail.com>` with **no** `Co-Authored-By` line: `git -c user.name=bmunoz-dev -c user.email=bayrol.dev@gmail.com commit -m "…"`.
- Before each commit, run `pnpm lint && pnpm typecheck && pnpm test`. E2E can't start on this Windows machine because `build:fixtures` uses POSIX env syntax, so e2e is verified in CI after the push.

## Review Focus

- A work group id that exists in `work.json` but whose page is opened in the other language: both locales must generate every id. Pin this with the route deriving paths from `getWork(lang)` for each locale (parity is already enforced by `parity.test.ts`).
- An area with zero activity (empty `days`, 0 commits): the page must show "—", not `NaN` or `0`. Pin this in a `WorkPage` test.
- Keyboard users on About: the row link must be focusable and show the focus ring, and the whole row must stay clickable. Pin with the `ProjectRow` test (it's a link named by the area) and the e2e click test.
- The language switch on a work page must go to the same area in the other language. Pin this in e2e.
- The singular/plural repo label on the spec card ("Private · 1 repo"). Pin this in a `WorkPage` test.

---

### Task 1: Shared per-group values

**Files:**
- Create: `src/components/sections/workGroup.ts`
- Create: `src/components/sections/workGroup.test.ts`
- Modify: `src/components/sections/Experience.tsx` (move `fill`/`count` out; build rows from the helper)

**Interfaces:**
- Produces:
  - `fill(template: string, values: Record<string, string | number>): string` (moved verbatim from Experience)
  - `count(forms: { one: string; other: string }, n: number, lang: Locale): string` (moved verbatim)
  - `type WorkGroupView = { weeks: number[]; spoken: string; repos: string; stats: StatsBodyProps }`
  - `workGroupView(work: WorkView, group: WorkView["groups"][number], dict: Dictionary, lang: Locale): WorkGroupView`. Here `repos` is `count(e.private, stats.repos, lang)`, and `stats` is exactly the props `Experience` passes to `StatsBody` today, including `status` (the `<span className={cards.k}>` "Data as of" node). Because of that span the file is `.tsx` if needed: name it `workGroup.tsx` and the test `workGroup.test.tsx` in that case.

- [ ] **Step 1: Write the failing test** `workGroup.test.ts(x)`. Reuse the `view()` fixture shape from `Experience.test.tsx`. Assert, for `es`, that `identity` gives `repos === "Privado · 3 repos"`, `spoken === "53 commits en 19 pull requests, en 3 repositorios privados. Datos al 8 dic 2026."`, `stats.big === "53"` and `stats.label === "commits · 19 PRs"`. For the 1-repo `erp`, assert `repos === "Privado · 1 repo"`.
- [ ] **Step 2:** Run `pnpm vitest run src/components/sections/workGroup`. Expected: FAIL (module not found).
- [ ] **Step 3:** Implement `workGroupView` and refactor `Experience` to use it. Behaviour must not change.
- [ ] **Step 4:** Run `pnpm vitest run src/components/sections`. Expected: all pass, with `Experience.test.tsx` unchanged.
- [ ] **Step 5:** Commit `refactor(about): share each work area's numbers in one helper`.

### Task 2: About rows become links

**Files:**
- Modify: `src/components/sections/ProjectRow.tsx`, `ProjectRow.module.css`, `ProjectRow.test.tsx`
- Modify: `src/components/sections/Experience.tsx`, `Experience.test.tsx`
- Modify: `src/components/sections/About.tsx` (remove `RowsGroup`)
- Modify: `e2e/page.spec.ts` (About tests)

**Interfaces:**
- Consumes: `workGroupView` (Task 1).
- Produces: `ProjectRow(props: { id: string; index: number; name: string; description: string; count: string; weeks: number[]; spoken: string | null; href: string } & DataAttributes)`. `RowsGroup`, `defaultOpen`, `status`, `children`, `where`, `action` and the panel and toggle markup and CSS are deleted. The name sits in `<h4><a href={href} data-cursor="open">…</a></h4>`, and the link's `::after` covers the row (reuse the `.button::after` rule, renamed `.link`). An `aria-hidden` arrow `→` replaces `.toggle`. Bars always use the accent colour that `.row[data-open]` gave them on hover/focus-within.

- [ ] **Step 1: Update tests first.**
  - `ProjectRow.test.tsx`: replace the accordion tests with "is a heading holding a link named by the area, pointing at href" and "says the count and weeks to screen readers only through `spoken`".
  - `Experience.test.tsx`: replace "never a link" and "opens the first area on load…" with `expect(screen.getAllByRole("link").map(a => a.getAttribute("href"))).toEqual(["/es/work/identity", "/es/work/erp"])`. Also assert that the closed-row text test still matches `/^02ERP sobre OdooWhat ERP sobre Odoo does\.53/`, that the row has no `StatsBody` (`[data-mode]` is absent), and that no button exists. Move the calendar, "NaN" and plural tests that read `StatsBody` to Task 3's `WorkPage.test.tsx`.
  - `e2e/page.spec.ts`: change the About assertions to expect 2 links `#about #experience a[href="/en/work/identity"]`/`erp` and no `[data-open]`. Delete the "opens one private work area at a time" test.
- [ ] **Step 2:** Run `pnpm vitest run src/components/sections`. Expected: the new link tests FAIL.
- [ ] **Step 3:** Implement the `ProjectRow` link row. `Experience` passes `href={`/${lang}/work/${id}`}` and no `StatsBody`. `About` renders `<Experience>` without `RowsGroup`.
- [ ] **Step 4:** Run `pnpm lint && pnpm typecheck && pnpm test`. Expected: all pass.
- [ ] **Step 5:** Commit `feat(about): link each work area to its own page`.

### Task 3: The work page

**Files:**
- Modify: `src/i18n/dictionaries/en.json`, `es.json` (new `work` block)
- Create: `src/components/case-study/WorkPage.tsx`, `WorkPage.test.tsx`
- Create: `src/pages/[lang]/work/[id].astro`
- Modify: `src/pages/sitemap.xml.ts`
- Create: `e2e/work.spec.ts`

**Interfaces:**
- Consumes: `workGroupView`, `fill` (Task 1), `periodLabel` from `@/lib/work-period`, `SiteFrame`/`SiteFrameProps`, `StatsBody`, `CaseStudy.module.css` classes (`head`, `intro`, `back`, `kind`, `title`, `summary`, `card`, `cardHead`, `rows`, `row`, `main`, `layout`, `body`).
- Produces:
  - Dictionary `work`. en: `{ "back": "About", "details": "Work details", "card": "WORK", "spec": { "company": "COMPANY", "period": "PERIOD", "repos": "REPOS", "prs": "PRS" } }`. es: `{ "back": "Sobre mí", "details": "Detalles del trabajo", "card": "TRABAJO", "spec": { "company": "EMPRESA", "period": "PERIODO", "repos": "REPOS", "prs": "PRS" } }`.
  - `WorkPage(props: SiteFrameProps & { work: WorkView; group: WorkView["groups"][number]; number: number })`.

- [ ] **Step 1: Write `WorkPage.test.tsx`** (jsdom). Render it with a `SiteFrameProps` built from `frameProps`-like test data. Check how `DropPage`-using tests or `SiteFrame` tests build these props and copy that. Assert:
  - `h1` is the group name.
  - The back link `← About` has href `/en#experience`.
  - The spec card (`aria-label="Work details"`) reads `WORK 01`, `Home Power Colombia`, the period label (`JUL 2026–PRESENT`), `Private · 3 repos` and `19`.
  - `StatsBody` is present (`[data-mode]`).
  - "Data as of Dec 8, 2026" appears.
  - The empty `erp` variant shows "—" and no "NaN".
  - The 1-repo variant shows "Private · 1 repo".
  - Bring in the calendar-length and `--cols` tests moved from `Experience.test.tsx`.
- [ ] **Step 2:** Run `pnpm vitest run src/components/case-study/WorkPage`. Expected: FAIL.
- [ ] **Step 3:** Add the dictionary keys (both languages), then implement `WorkPage`. The kind line is `work.company`, the summary is `group.description`, and the card head is `` `${dict.work.card} ${String(number).padStart(2, "0")}` ``. The body is `<div className={s.layout}><div className={s.body}><StatsBody {...view.stats} /></div></div>`, with no TOC.
- [ ] **Step 4:** Create `[id].astro`. `getStaticPaths` = `locales.flatMap(lang => getWork(lang).groups.map((group, i) => ({ params: { lang, id: group.id }, props: { group, number: i + 1 } })))`. In the frontmatter, `work = getWork(lang)` and `frame = frameProps(lang, Astro.url.pathname)`. Use `<SiteLayout lang title={`${group.name} · ${siteName}`} description={group.description} canonical={`/${lang}/work/${id}`} alternates={{ es: `/es/work/${id}`, en: `/en/work/${id}` }} article>` and `<WorkPage … client:load />`.
- [ ] **Step 5:** In `sitemap.xml.ts`, add `locales.flatMap(lang => getWork(lang).groups.map(g => <url> for /${lang}/work/${g.id}))`.
- [ ] **Step 6: e2e** `e2e/work.spec.ts`, tagged `@fixtures`:
  - From `/en`, click `#experience a[href="/en/work/identity"]`. Expect the URL `/en/work/identity` and an `h1` of "Identity and access".
  - `/es/work/erp` has `html[lang=es]`, and the language switch leads to `/en/work/erp`.
  - axe on `/en/work/identity` finds no serious or critical violations.
- [ ] **Step 7:** Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Expected: all pass, and the build output lists `/en/work/identity`, `/en/work/erp`, `/es/work/identity` and `/es/work/erp`.
- [ ] **Step 8:** Commit `feat(work): add a detail page for each work area`.
