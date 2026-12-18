"use client";

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import type { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotion } from "../MotionProvider";
import { scrollToY } from "../SmoothScroll";
import st from "./DropsStack.module.css";

type Props = ComponentProps<"section"> & {
  /** The section's heading bar (DropsBar), above the columns. */
  bar: ReactNode;
  count: number;
  labels: string[];
  /** One [data-drop-info] panel per card for the left column, shown only in the pinned layout. */
  info?: ReactNode;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Sections that already landed on the anchor they opened on: the pin is set up again on a resize or a motion change,
 * and that must not take the reader back to it. */
const arrived = new WeakSet<HTMLElement>();

/** The element the URL's hash names, or null (none, or a hash that is not valid percent-encoding). */
function hashTarget(): HTMLElement | null {
  const hash = window.location.hash.slice(1);
  if (!hash) return null;
  try {
    return document.getElementById(decodeURIComponent(hash));
  } catch {
    return document.getElementById(hash);
  }
}

/**
 * The drops <section>, turned into a pinned story stack on the client in `full` motion mode: the cards share one
 * grid cell on the right under a row of progress bars, and the scroll drives the timeline (each new card slides up
 * over the previous one, see dropsTimeline). Each card's info panel shares one cell on the left and shows while its
 * card is on top. The hero above is not pinned: it scrolls away while the section puts itself together
 * (buildDropsEntrance), and then the section pins with its bar docked on top.
 * Any other mode (touch, narrow, reduced) keeps the server layout: the plain grid/list, no pin.
 * `data-stack` on the section switches the pinned layout in Drops.module.css: under the bar, two columns:
 * the info panels and a large "01 / 03" counter (with the kind of the card on top) on the left, the bars and cards on
 * the right.
 */
export function DropsStack({ bar, count, labels, info, children, ...props }: Props) {
  const { full } = useMotion();
  const ref = useRef<HTMLElement>(null);
  const currentRef = useRef<HTMLSpanElement>(null);
  const kindRef = useRef<HTMLParagraphElement>(null);

  // Load the pinning code only for wide screens with full motion. Revert the pin before React detaches the section.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !full) return;
    let disposed = false;
    let dispose: (() => void) | undefined;
    void Promise.all([import("../gsap"), import("./dropsTimeline")]).then(([
      { gsap, ScrollTrigger },
      { buildDropsEntrance, buildDropsTimeline, clearDropsState },
    ]) => {
      if (disposed) return;
      // Pinning moves the section into its pin-spacer (on create, and out and back on every refresh, global or of
      // this trigger alone), and moving an element that holds focus blurs it to <body>: a keyboard user who tabbed
      // into a card before the pin was set up would lose their place. Note the focused element before each move and
      // put focus back after it.
      let held: HTMLElement | null = null;
      let restoring = false;
      const holdFocus = () => {
        const active = document.activeElement;
        if (!held && active instanceof HTMLElement && root.contains(active)) held = active;
      };
      const restoreFocus = () => {
        const el = held;
        held = null;
        const active = document.activeElement;
        if (!el?.isConnected || active === el || (active && active !== document.body)) return;
        restoring = true;
        el.focus({ preventScroll: true });
        restoring = false;
      };
      ScrollTrigger.addEventListener("refreshInit", holdFocus);
      ScrollTrigger.addEventListener("refresh", restoreFocus);

      let trigger: ScrollTrigger | undefined;
      holdFocus();
      const ctx = gsap.context(() => {
        trigger = ScrollTrigger.create({
          trigger: root,
          // The counter is decorative text written straight to the DOM: no React render per scroll frame.
          animation: buildDropsTimeline(root, (i) => {
            if (currentRef.current) currentRef.current.textContent = pad(i + 1);
            if (kindRef.current) kindRef.current.textContent = labels[i] ?? "";
          }),
          start: "top top",
          end: () => `+=${count * 80}%`,
          scrub: 0.6,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          refreshPriority: -1,
          // A refresh of this trigger alone (it can run from a scroll update) skips the global refresh events.
          onRefreshInit: holdFocus,
          onRefresh: restoreFocus,
        });
        // The section puts itself together on the way in, and is whole well before it pins.
        ScrollTrigger.create({
          trigger: root,
          animation: buildDropsEntrance(root),
          start: "top 96%",
          end: "top 20%",
          scrub: true,
          invalidateOnRefresh: true,
          // Measuring a trigger that is itself pinned takes it out of its spacer and back: keep the focus here too.
          onRefreshInit: holdFocus,
          onRefresh: restoreFocus,
        });
      }, root);
      restoreFocus();

      /** Where card i's story is under way: fully on top, its bar filling. */
      const storyY = (t: ScrollTrigger, i: number) => t.start + ((i + 0.6) / count) * (t.end - t.start);

      // A card's link taking keyboard focus brings that card's story on top (the others are off-screen or covered).
      // Keyboard only (:focus-visible): a click on the card already on top must not jump the scroll.
      const cards = [...root.querySelectorAll<HTMLElement>("[data-drop]")];
      let raf = 0;
      const onFocus = (e: FocusEvent) => {
        const target = e.target instanceof Element && e.target.matches(":focus-visible") ? e.target : null;
        const card = target?.closest("[data-drop]");
        const i = cards.findIndex((c) => c === card);
        // Focus put back after a pin move is not a new visit: the page is already where the user left it.
        if (restoring || !trigger || i < 0) return;
        const y = storyY(trigger, i);
        // The browser runs its own scroll-into-view for the focused element after the focus event and would
        // override a synchronous scroll, so wait one frame (it is done by then) and scroll immediately.
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => window.scrollTo(0, y));
      };
      root.addEventListener("focusin", onFocus);

      // A "#work" link must land on the start of the stack. Once the pin has played, the section's own top
      // sits at the end of its pin-spacer, so a plain anchor scroll (native or Lenis) would land on the last
      // card. The index's "#drop-…" links have the same problem: the cards share one cell, so each one goes to its
      // own stretch of the pin. Captured on the document so it runs before Lenis' anchor handler.
      const onStackLink = (e: MouseEvent) => {
        if (!trigger || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const link = e.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement && !!n.href);
        if (!link) return;
        const url = new URL(link.href);
        if (url.pathname !== window.location.pathname) return;
        const i = cards.findIndex((c) => url.hash === `#${c.id}`);
        if (i < 0 && url.hash !== `#${root.id}`) return;
        e.preventDefault();
        e.stopPropagation();
        const target = i < 0 ? null : cards[i].querySelector<HTMLElement>("a");
        // From the keyboard (no click count) the focus goes to the card, and onFocus scrolls to it.
        if (target && e.detail === 0) target.focus({ preventScroll: true });
        else scrollToY(i > 0 ? storyY(trigger, i) : trigger.start);
      };
      document.addEventListener("click", onStackLink, true);

      // A page opened on an anchor (a drop's "all drops" link, "#drop-…", or a work area's "back" link,
      // "#work-identity") was scrolled there before the pin had its spacer. After a client-side navigation the
      // spacer only gets its height on the next refresh, and then the drops' own anchors no longer match their
      // stretch of the pin, and everything below the stack is pushed down by the pin's length. When that refresh is
      // done, land again at once: a drop on its own story, an anchor below the stack on itself.
      // Once per arrival, and not after the reader has started to scroll on their own.
      const landed = arrived.has(root) ? null : hashTarget();
      arrived.add(root);
      const landedCard = cards.findIndex((c) => c === landed);
      const below = !!landed && !root.contains(landed) && !!(root.compareDocumentPosition(landed) & Node.DOCUMENT_POSITION_FOLLOWING);
      const moved = () => {
        ScrollTrigger.removeEventListener("refresh", land);
        stopWatching();
      };
      const inputs = ["wheel", "touchstart", "keydown", "pointerdown"] as const;
      const stopWatching = () => inputs.forEach((t) => window.removeEventListener(t, moved));
      const land = () => {
        ScrollTrigger.removeEventListener("refresh", land);
        stopWatching();
        if (!trigger || !landed?.isConnected) return;
        if (landedCard >= 0) {
          scrollToY(landedCard > 0 ? storyY(trigger, landedCard) : trigger.start, true);
          return;
        }
        const margin = parseFloat(getComputedStyle(landed).scrollMarginTop) || 0;
        scrollToY(landed.getBoundingClientRect().top + window.scrollY - margin, true);
      };
      if (landedCard >= 0 || below) {
        inputs.forEach((t) => window.addEventListener(t, moved, { passive: true }));
        ScrollTrigger.addEventListener("refresh", land);
        ScrollTrigger.refresh();
      }

      dispose = () => {
        cancelAnimationFrame(raf);
        root.removeEventListener("focusin", onFocus);
        ScrollTrigger.removeEventListener("refreshInit", holdFocus);
        ScrollTrigger.removeEventListener("refresh", restoreFocus);
        document.removeEventListener("click", onStackLink, true);
        ScrollTrigger.removeEventListener("refresh", land);
        stopWatching();
        holdFocus();
        ctx.revert();
        clearDropsState(root);
        restoreFocus();
      };
    });

    return () => {
      disposed = true;
      dispose?.();
    };
  }, [full, count, labels]);

  // One tree in every mode: `full` flips after hydration, and moving the bar or the cards under another parent
  // would make React drop and rebuild their DOM (a link that already had keyboard focus would lose it to <body>).
  // Without `data-stack` the wrappers are `display: contents`, so the section lays out as the plain bar + grid.
  return (
    <section ref={ref} {...props} data-stack={full ? "" : undefined}>
      {bar}
      <div className={st.layout}>
        <div className={st.aside}>
          {full && info && <div className={st.info}>{info}</div>}
          {full && (
            <div className={st.counterBlock} data-drops-counter aria-hidden="true">
              <p className={st.counter}>
                <span ref={currentRef} className={st.current} data-drops-current>
                  01
                </span>
                <span className={st.total}>/ {pad(count)}</span>
              </p>
              <p ref={kindRef} className={st.kind} data-drops-kind>
                {labels[0]}
              </p>
            </div>
          )}
        </div>
        <div className={st.stage}>
          {full && (
            <div className={st.bars} aria-hidden="true">
              {Array.from({ length: count }, (_, i) => (
                <span key={i} className={st.bar} data-progress="0">
                  <span className={st.fill} data-progress-fill />
                </span>
              ))}
            </div>
          )}
          {children}
        </div>
      </div>
    </section>
  );
}
