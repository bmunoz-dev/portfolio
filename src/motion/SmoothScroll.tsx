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
    const lenis = new Lenis({ anchors: true, autoRaf: false });
    const tick = (time: number) => lenis.raf(time * 1000);
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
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
