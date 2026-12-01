"use client";

import { useLayoutEffect, useRef, type ComponentProps, type RefObject } from "react";
import { gsap, ScrollTrigger } from "../gsap";
import { useMotion } from "../MotionProvider";
import { buildHeroDive, buildHeroEntrance } from "./heroTimeline";

type Mode = "full" | "simple" | "off";

/**
 * The hero's <section>, with the kinetic typography attached on the client.
 * full → pinned scroll scrub (the descent under the wand's light); simple (touch / narrow) → one entrance stagger;
 * reduced → nothing at all.
 * Server HTML is untouched until the effect runs, and every mode or `rebuildKey` change (the headline was replaced)
 * reverts the previous build first. Pass `ref` to share the section with siblings (the Lumos wand reads it).
 */
export function HeroKinetic({
  rebuildKey,
  ref: sharedRef,
  ...props
}: Omit<ComponentProps<"section">, "ref"> & { rebuildKey: string; ref?: RefObject<HTMLElement | null> }) {
  const { reduced, full } = useMotion();
  const mode: Mode = reduced ? "off" : full ? "full" : "simple";
  const ownRef = useRef<HTMLElement>(null);
  const ref = sharedRef ?? ownRef;

  // Layout effect: on unmount the pin-spacer must be removed before React detaches the section.
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || mode === "off") return;
    const ctx = gsap.context(() => {}, root);
    let alive = true;

    if (mode === "full") {
      // Pin right away, in the same commit that starts Lenis: the pin-spacer changes the page height, and an
      // anchor scroll (or the reader) must never start against the pre-pin layout. The pinned hero's height is
      // fixed in CSS, so the pin itself doesn't depend on fonts; one refresh once Anton is in re-measures the page
      // below it all the same.
      ctx.add(() => {
        ScrollTrigger.create({
          trigger: root,
          animation: buildHeroDive(root),
          start: "top top",
          end: "+=120%",
          scrub: 0.6,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        });
      });
      document.fonts.ready.then(() => {
        if (alive) ScrollTrigger.refresh();
      });
    } else {
      // The entrance is seen once, so it waits for Anton rather than animating the fallback face.
      document.fonts.ready.then(() => {
        if (alive)
          ctx.add(() => {
            buildHeroEntrance(root);
          });
      });
    }

    return () => {
      alive = false;
      ctx.revert();
    };
  }, [mode, rebuildKey, ref]);

  return <section ref={ref} {...props} />;
}
