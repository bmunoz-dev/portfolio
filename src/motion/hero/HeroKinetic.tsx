"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { gsap, ScrollTrigger } from "../gsap";
import { useMotion } from "../MotionProvider";
import { buildHeroEntrance, buildHeroScatter } from "./heroTimeline";

/**
 * The hero's <section>, with its motion attached on the client.
 * Every mode but reduced: one entrance (the headline letters settle in place once Anton is in).
 * full (desktop, fine pointer): the hero is also pinned for one viewport and scrubbed through the scatter (the
 * point cloud opens out, the headline rises and fades); it all reverts when scrolling back up.
 * reduced: nothing. Every mode change reverts the previous build first.
 */
export function HeroKinetic(props: ComponentProps<"section">) {
  const { reduced, full } = useMotion();
  const ref = useRef<HTMLElement>(null);
  const entered = useRef(false);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    const ctx = gsap.context(() => {}, root);
    let alive = true;

    if (full) {
      // Pin right away, in the same commit that starts Lenis: the pin-spacer changes the page height.
      ctx.add(() => {
        ScrollTrigger.create({
          trigger: root,
          animation: buildHeroScatter(root),
          start: "top top",
          end: "+=100%",
          scrub: 0.6,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        });
      });
    }
    // The entrance is seen once, so it waits for Anton rather than animating the fallback face.
    document.fonts.ready.then(() => {
      if (!alive) return;
      if (full) ScrollTrigger.refresh();
      if (entered.current) return;
      entered.current = true;
      ctx.add(() => {
        buildHeroEntrance(root);
      });
    });

    return () => {
      alive = false;
      ctx.revert();
    };
  }, [reduced, full]);

  return <section ref={ref} {...props} />;
}
