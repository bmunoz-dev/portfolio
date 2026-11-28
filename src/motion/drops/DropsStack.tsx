"use client";

import { useLayoutEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "../gsap";
import { useMotion } from "../MotionProvider";
import { buildDropsTimeline } from "./dropsTimeline";
import st from "./DropsStack.module.css";

type Props = ComponentProps<"section"> & { heading: ReactNode; count: number };

/**
 * The drops <section>, turned into a pinned story stack on the client in `full` motion mode:
 * the cards share one grid cell, a row of progress bars sits above them, and the scroll drives the timeline.
 * Any other mode (touch, narrow, reduced) renders the server markup untouched: the plain grid/list, no pin.
 * `data-stack` on the section switches the stacked layout in Drops.module.css.
 */
export function DropsStack({ heading, count, children, ...props }: Props) {
  const { full } = useMotion();
  const ref = useRef<HTMLElement>(null);

  // Layout effect: the pin-spacer must go before React detaches the section, and the stacked layout is
  // measured in the same commit that renders it.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || !full) return;
    let trigger: ScrollTrigger | undefined;
    const ctx = gsap.context(() => {
      trigger = ScrollTrigger.create({
        trigger: root,
        animation: buildDropsTimeline(root),
        start: "top top",
        end: () => `+=${count * 80}%`,
        scrub: 0.6,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        // After the hero's pin (refreshPriority 0), so this start accounts for the hero's pin-spacer.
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

    return () => {
      cancelAnimationFrame(raf);
      root.removeEventListener("focusin", onFocus);
      ctx.revert();
    };
  }, [full, count]);

  return (
    <section ref={ref} {...props} data-stack={full ? "" : undefined}>
      {heading}
      <div className={full ? st.stage : undefined}>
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
    </section>
  );
}
