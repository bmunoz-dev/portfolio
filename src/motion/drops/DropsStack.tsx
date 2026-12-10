"use client";

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import type { ScrollTrigger } from "gsap/ScrollTrigger";
import { useMotion } from "../MotionProvider";
import { scrollToY } from "../SmoothScroll";
import st from "./DropsStack.module.css";

type Props = ComponentProps<"section"> & { heading: ReactNode; count: number; labels: string[] };

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * The drops <section>, turned into a pinned story stack on the client in `full` motion mode:
 * the cards share one grid cell, a row of progress bars sits above them, and the scroll drives the timeline.
 * Any other mode (touch, narrow, reduced) renders the server markup untouched: the plain grid/list, no pin.
 * `data-stack` on the section switches the stacked layout in Drops.module.css: two columns, the heading and a
 * large "01 / 03" counter (with the kind of the card on top) on the left, the bars and cards on the right.
 */
export function DropsStack({ heading, count, labels, children, ...props }: Props) {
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
      { buildDropsTimeline, clearDropsState },
    ]) => {
      if (disposed) return;
      let trigger: ScrollTrigger | undefined;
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
        });
      }, root);

      // A card's link taking keyboard focus brings that card's story on top (the others are off-screen or covered).
      // Keyboard only (:focus-visible): a click on the card already on top must not jump the scroll.
      let raf = 0;
      const onFocus = (e: FocusEvent) => {
        const target = e.target instanceof Element && e.target.matches(":focus-visible") ? e.target : null;
        const card = target?.closest("[data-drop]");
        const i = card ? [...root.querySelectorAll("[data-drop]")].indexOf(card) : -1;
        if (!trigger || i < 0) return;
        const y = trigger.start + ((i + 0.6) / count) * (trigger.end - trigger.start);
        // The browser runs its own scroll-into-view for the focused element after the focus event and would
        // override a synchronous scroll, so wait one frame (it is done by then) and scroll immediately.
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => window.scrollTo(0, y));
      };
      root.addEventListener("focusin", onFocus);

      // A "#work" link must land on the start of the stack. Once the pin has played, the section's own top
      // sits at the end of its pin-spacer, so a plain anchor scroll (native or Lenis) would land on the last
      // card. Captured on the document so it runs before Lenis' anchor handler.
      const onWorkLink = (e: MouseEvent) => {
        if (!trigger || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const link = e.composedPath().find((n): n is HTMLAnchorElement => n instanceof HTMLAnchorElement && !!n.href);
        if (!link) return;
        const url = new URL(link.href);
        if (url.hash !== `#${root.id}` || url.pathname !== window.location.pathname) return;
        e.preventDefault();
        e.stopPropagation();
        scrollToY(trigger.start);
      };
      document.addEventListener("click", onWorkLink, true);

      dispose = () => {
        cancelAnimationFrame(raf);
        root.removeEventListener("focusin", onFocus);
        document.removeEventListener("click", onWorkLink, true);
        ctx.revert();
        clearDropsState(root);
      };
    });

    return () => {
      disposed = true;
      dispose?.();
    };
  }, [full, count, labels]);

  if (!full) {
    return (
      <section ref={ref} {...props}>
        {heading}
        <div>{children}</div>
      </section>
    );
  }

  return (
    <section ref={ref} {...props} data-stack="">
      <div className={st.layout}>
        <div className={st.aside}>
          {heading}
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
        </div>
        <div className={st.stage}>
          <div className={st.bars} aria-hidden="true">
            {Array.from({ length: count }, (_, i) => (
              <span key={i} className={st.bar} data-progress="0">
                <span className={st.fill} data-progress-fill />
              </span>
            ))}
          </div>
          {children}
        </div>
      </div>
    </section>
  );
}
