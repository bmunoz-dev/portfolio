# Work pages: written case text (design)

Date: 2026-12-14 · Size: small change

## Intent

The work area pages (`/[lang]/work/[id]`, see `2026-12-13-work-detail-pages-design.md`) only show a header and the stats snapshot. The owner wants them to read like a drop page: the central problem of each area, what was done and how it ended, with a table of contents. Concise, and without company-internal detail.

## Goals

- Optional MDX body per area and language: `content/work/{es,en}/<id>.mdx`, plain markdown, `##` sections (Problema / Qué hice / Resultado).
- With a body, the page uses the drop layout: TOC on the left, text on the right, and the existing stats as a last section ("Números" / "Numbers") listed in the TOC. Without a body, the page stays as it is today.
- Parity: the same work MDX files exist in `es` and `en`.

## Non-goals / anti-goals

- No frontmatter or schema: the header still comes from `work.json`.
- No people's names, clients, internal products, repos, ticket codes or commit hashes in the text. The repo is public and `no-company-names.test.ts` scans it.
- All text stays in the server HTML.

## Approaches

1. **One MDX file per area, read by id from the known groups (chosen).** Same rendering path as drops (`evaluate` + `mdxComponents` + `tocFromMdx`). Only plain-slug ids are read, so there is no path traversal.
2. Long text fields in `work.json`. Rejected: no headings, no TOC, awkward to write.
3. Make the areas drops. Already rejected in the previous design: they would join the Drops stack.

## Update, same day: what the page shows after the text

The "Numbers" section and its stats panel are gone. After the written case, an area's page now shows how the work is used, then one line of figures. The area bar ("Lines written in") moved to each area's row in About.

- **How it works now (walkthroughs).** `content/work/<lang>/<id>.flows.json` (`workFlowsSchema`): a few walkthroughs, each a row of 2–5 steps, with `new` on the steps this work added and an optional `branch` for what happens when the walkthrough does not go ahead. Used by the identity area.
- **How it looks now (annotated screens).** `content/work/<lang>/<id>.screens.json` (`workScreensSchema`): a plain drawing of each screen (no product's look, made-up names and values) with numbered pins on the fields that changed, and a note for each number. Every note needs a pin and every pin a note. Used by the ERP area, whose work is better shown as what people see than as a sequence.
- **Figures.** One line under the page: commits, pull requests, repositories, test lines per line of code (with the page's decimal separator) and the snapshot's date.
- **Tabs.** Several walkthroughs or screens are tabs (`CaseTabs`). The server HTML stacks every part under its own title, so all of it reads without JavaScript; the tabs replace that once the island hydrates.
- **Rules.** Titles and labels may not repeat within their list (they name tabs and keys). `content/work/` may only hold `<id>.mdx`, `<id>.flows.json` and `<id>.screens.json` for ids of `work.json`, which are plain slugs. A section of the page whose slug the text already uses takes a `-2` suffix. Parity tests compare the shape of the flows and screens in `es` and `en`.
