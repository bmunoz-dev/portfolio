# Work detail pages: design

Date: 2026-12-13 · Size: small change

## Intent

In About, the Home Power Colombia block lists the job's work areas ("Identity and access", "ERP on Odoo") as accordion
rows. Today a row only expands in place; there is nothing to open. The owner wants each row to open its own page,
styled like a drop detail page, so a visitor who clicks a work area lands on a page about it, the way they do for a
drop.

For now the pages are short and built around the stats snapshot that already exists. No written case-study text yet.

## Goals

- One page per work group and language: `/[lang]/work/[id]` (e.g. `/en/work/identity`, `/es/work/erp`).
- In About, each Home Power row becomes a link to its page instead of an accordion.
- The page looks like a drop detail page: same frame, header layout (back link, kind, title, summary, spec card) and
  the same stats block the accordion shows today.

## Non-goals

- No MDX or written text per work area (can be added later as `content/work/{es,en}/<id>.mdx`).
- No live API data: the numbers are the committed snapshot (`content/work-stats.json`), as in About today.
- No change to the drops, the Drops section or the drop detail pages.

## Anti-goals

- No company-internal names (clients, repos, products, work login) anywhere: the repo is public and
  `no-company-names.test.ts` scans source, content and build output.
- The page must not depend on JavaScript to show its content: all text and numbers are in the server HTML.

## Approaches

1. **New Astro route built from `getWork` (chosen).** Prerendered at build time for each locale × group. Reuses the
   drop page's frame and header styles and the existing `StatsBody`. No new content files.
2. Treat work groups as drops (MDX in `content/drops`). Rejected: they would enter the Drops stack on the home page next
   to personal projects, and they need written text that does not exist yet.
3. A popup over About. Rejected: no URL of its own, can't be shared or indexed, and isn't the page asked for.

## Design

- **Route** `src/pages/[lang]/work/[id].astro`: `getStaticPaths` over `locales` × `getWork(lang).groups`. Content is
  read in the frontmatter (`getWork`, `frameProps`) and passed to React as props. `alternates` for es/en; title
  `<group name> · <siteName>`, description = the group's description.
- **Page component** `src/components/case-study/WorkPage.tsx`: `SiteFrame` + a header in the `CaseStudy.module.css`
  layout:
  - back link `← About` to `/{lang}#experience`;
  - kind line: the company name; title: the group name; summary: the group description;
  - spec card headed `WORK 01` / `WORK 02` (its position in About), rows: COMPANY, PERIOD (same label as About),
    REPOS ("Private · 3 repos"), PRS.
  - body: `StatsBody` with the same values the accordion passes today, and "Data as of {date}".
  The props that `Experience` builds for `StatsBody` move into one shared helper so About and the page can't drift.
- **About rows**: `Experience` renders each group as a link row (whole row is an `<a href="/{lang}/work/{id}">`) that
  keeps the number, name, description, week bars and commit count, with an arrow in place of the open/close toggle.
  `data-cursor="open"`. The `RowsGroup` around `Experience` in `About` goes away (it only served these rows).
- **i18n**: new `work` keys in both dictionaries (back label, details label, spec labels). Parity is tested.
- **Sitemap**: add the work pages next to the drops.
- **Tests**: update `Experience.test.tsx` (rows are now links to the right URLs); unit test for `WorkPage` (header,
  spec card, stats, back link); one e2e test (`@fixtures`) that clicks a row in About, lands on the page, and passes
  axe. The fixtures content already has both groups.

## Left to the builder

Exact CSS for the link row (reuse `ProjectRow.module.css` where possible), and test wording.
