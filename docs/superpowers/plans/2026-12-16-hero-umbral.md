# Umbral Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Changed the same day:** the bar no longer shows on the first screen. The hero keeps its full height, the arrow is gone, and the section puts itself together with the scroll (`buildDropsEntrance`). See the adjustment at the top of the spec.

**Goal:** The Drops heading is a bar at the bottom edge of the first screen that rides up with the page and docks on top as the index of the cards.

**Architecture:** A server-rendered `DropsBar` is the first child of the Drops section in every mode. The hero gives up `--nav-h` of its height, and the existing ScrollTrigger pin docks the bar. The timeline marks the active index entry the way it marks the info panels.

**Tech Stack:** Astro 6, React 19, GSAP ScrollTrigger, CSS Modules, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-16-hero-umbral-design.md`

## Global Constraints

- Bar height `--nav-h` (64 px, 76 px from 768 px), counting the section's top border. The index shows from 1024 px.
- `es` and `en` dictionaries change together. All text is in the server HTML. One React tree in every mode.
- No new dependencies. The name's size, the card animations and the pin length do not change.

## Review Focus

- Keyboard: Enter on an index entry brings its card up and moves focus to it.
- Clicking an entry from below the stack, after the pin has played, still lands on its card.
- 1024 px wide: the index clears ES/EN and MENÚ.
- A coming-soon drop: listed, and its entry scrolls although the card has no link.
- Reduced motion: an entry is a plain anchor to its card.

### Task 1: The bar and the hero's height

**Files:** Create `src/components/sections/DropsBar.tsx`, `DropsBar.module.css`, `DropsBar.test.tsx`. Modify `Drops.tsx`, `Drops.module.css`, `DropCard.tsx` (`id="drop-<slug>"`), `DropsStack.tsx` (prop `bar` replaces `heading`), `DropsStack.module.css`, `Hero.module.css`, `HomePage.tsx`, both dictionaries (`drops.index`). Test `e2e/hero.spec.ts`, `e2e/drops.spec.ts`.

**Interfaces:** Produces `DropsBar({ drops: DropMeta[]; label: string })`, `[data-drops-bar]`, `[data-drop-index]` on each entry and `[data-drops-arrow]`.

- [ ] Unit test: heading "01 DROPS", a navigation named by `label`, one link per drop to `#drop-<slug>`, arrow `aria-hidden`.
- [ ] E2E: hero height + bar height = viewport height on desktop and `@mobile`; bar fully in viewport on load.
- [ ] Implement, and run both.

### Task 2: The index follows the stack

**Files:** Modify `src/motion/drops/dropsTimeline.ts`, `DropsStack.tsx`. Test `dropsTimeline.test.ts`, `e2e/drops.spec.ts`.

**Interfaces:** Consumes `[data-drop-index]`, `[data-drops-arrow]`. The timeline toggles `data-active` on the entry of the card on top; `clearDropsState` removes it.

- [ ] Unit test: `data-active` is on entry 0 at the start, on entry 1 at 1.5 units, and on none after `clearDropsState`.
- [ ] E2E: docked at top 0 inside the pin; clear of the nav at 1024 and 1440 px; click, click from below and Enter bring the card up; `@reduced` the link lands on its card.
- [ ] Implement: the capture click handler also takes `#drop-*`; the arrow fades over the first 30 % of a screen.
- [ ] Run lint, typecheck, test, build, e2e and Lighthouse.
