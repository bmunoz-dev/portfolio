import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const animate = vi.fn(() => ({ finished: Promise.resolve(), cancel: vi.fn() }));

function mount(reduced: boolean) {
  window.matchMedia = ((q: string) => ({
    matches: reduced && q.includes("reduce"),
    media: q,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  return import("./PageTransition").then(({ PageTransition }) =>
    render(
      <PageTransition>
        <main>content</main>
      </PageTransition>,
    ),
  );
}

describe("PageTransition", () => {
  beforeEach(() => {
    vi.resetModules();
    animate.mockClear();
    HTMLElement.prototype.animate = animate as unknown as HTMLElement["animate"];
  });
  afterEach(() => vi.restoreAllMocks());

  it("does nothing on the very first mount (no LCP delay)", async () => {
    await mount(false);
    expect(animate).not.toHaveBeenCalled();
  });

  it("clip-reveals <main> over 500ms on later mounts", async () => {
    const { PageTransition } = await import("./PageTransition");
    render(<PageTransition><main>a</main></PageTransition>);
    const second = render(<PageTransition><main>b</main></PageTransition>);
    expect(animate).toHaveBeenCalledTimes(1);
    const [frames, opts] = animate.mock.calls[0] as unknown as [Keyframe[], KeyframeAnimationOptions];
    expect(frames[0]).toMatchObject({ clipPath: "inset(100% 0 0 0)" });
    expect(frames[1]).toMatchObject({ clipPath: "inset(0)" });
    expect(opts.duration).toBe(500);
    expect(second.container.querySelector("main")?.getAttribute("data-reveal")).toBe("clip");
  });

  it("fades over 150ms under reduced motion", async () => {
    window.matchMedia = ((q: string) => ({ matches: q.includes("reduce"), media: q, addEventListener() {}, removeEventListener() {} })) as unknown as typeof window.matchMedia;
    const { PageTransition } = await import("./PageTransition");
    render(<PageTransition><main>a</main></PageTransition>);
    render(<PageTransition><main>b</main></PageTransition>);
    const [frames, opts] = animate.mock.calls[0] as unknown as [Keyframe[], KeyframeAnimationOptions];
    expect(frames[0]).toMatchObject({ opacity: 0 });
    expect(opts.duration).toBe(150);
  });
});
