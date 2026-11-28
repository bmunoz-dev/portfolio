"use client";

import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { gsap, ScrollTrigger } from "../gsap";
import { useMotion } from "../MotionProvider";
import { buildEntryReveal, hideEntry } from "./changelogEntry";

/**
 * The changelog <ol>, with notification-style arrivals attached on the client in every mode but reduced:
 * each [data-changelog-entry] slides in from the right once it reaches 80% of the viewport and its summary
 * types out. Under reduced motion the server markup is left exactly as rendered.
 */
export function ChangelogType(props: ComponentProps<"ol">) {
  const { reduced } = useMotion();
  const ref = useRef<HTMLOListElement>(null);

  // Layout effect: entries below the fold are parked before the first paint, so nothing flashes.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    // Created empty first: onEnter can fire while the triggers are still being created (entries already past
    // 80%), and it adds the reveal to this same context so a revert also restores a half-typed summary.
    const ctx = gsap.context(() => {}, root);
    ctx.add(() => {
      for (const entry of root.querySelectorAll<HTMLElement>("[data-changelog-entry]")) {
        hideEntry(entry);
        ScrollTrigger.create({
          trigger: entry,
          start: "top 80%",
          once: true,
          // After the hero's and the drops' pins, whose spacers push the changelog down.
          refreshPriority: -2,
          onEnter: () => ctx.add(() => buildEntryReveal(entry)),
        });
      }
    });
    return () => ctx.revert();
  }, [reduced]);

  return <ol ref={ref} {...props} />;
}
