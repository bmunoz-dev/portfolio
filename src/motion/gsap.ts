import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Imported by client components only. Plugins register once, in the browser.
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export { gsap, ScrollTrigger };
