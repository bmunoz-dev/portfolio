// jsdom has no matchMedia, and ScrollTrigger calls it when src/motion/gsap.ts registers the plugins on import.
// A never-matching stub for every DOM test; tests that care about media queries stub their own (vi.stubGlobal).
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}
