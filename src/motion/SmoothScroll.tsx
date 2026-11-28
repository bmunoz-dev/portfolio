"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { gsap, ScrollTrigger } from "./gsap";
import { useMotion } from "./MotionProvider";

export function SmoothScroll() {
  const { reduced, finePointer, wide, full } = useMotion();

  useEffect(() => {
    if (reduced) return;
    // anchors: in-page #links scroll through Lenis; touch stays native (syncTouch defaults to false).
    // stopInertiaOnNavigate: a client-side navigation must not inherit the previous page's scroll momentum.
    const lenis = new Lenis({ anchors: true, autoRaf: false, stopInertiaOnNavigate: true });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    // A refresh can change the page height (the hero's pin-spacer); Lenis must not wait for its debounced
    // resize, or an anchor clicked right after load is clamped to the old scroll limit.
    const resize = () => lenis.resize();
    ScrollTrigger.addEventListener("refresh", resize);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      ScrollTrigger.removeEventListener("refresh", resize);
      gsap.ticker.remove(tick);
      lenis.destroy();
      gsap.ticker.lagSmoothing(500, 33);
    };
  }, [reduced]);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [reduced, finePointer, wide, full]);

  return null;
}
