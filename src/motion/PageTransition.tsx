"use client";

import { useLayoutEffect, useRef } from "react";

// Module-level: the first mount is the initial page load, every later mount is a client-side navigation.
let hasNavigated = false;

const CLIP = [{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0)" }];
const FADE = [{ opacity: 0 }, { opacity: 1 }];

/**
 * Route entry reveal for <main>: clip-path wipe over 500ms, or a 150ms fade under reduced motion.
 * Skipped on the initial load so it never delays LCP. The cursor lives in the layout and is untouched.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!hasNavigated) {
      hasNavigated = true;
      return;
    }
    const main = ref.current?.querySelector("main");
    if (!main || typeof main.animate !== "function") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    main.setAttribute("data-reveal", reduced ? "fade" : "clip");
    const anim = main.animate(reduced ? FADE : CLIP, {
      duration: reduced ? 150 : 500,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)",
    });
    const done = () => main.removeAttribute("data-reveal");
    anim.finished.then(done, done);
    return () => anim.cancel();
  }, []);

  return (
    <div ref={ref} style={{ display: "contents" }}>
      {children}
    </div>
  );
}
