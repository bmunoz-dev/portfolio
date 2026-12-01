import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { setDive } from "@/motion/hero/diveStore";

const motion = { reduced: false, finePointer: true, wide: true, full: true };
vi.mock("../MotionProvider", () => ({ useMotion: () => motion }));

import { LumosWand } from "./LumosWand";

function Stage() {
  const stageRef = useRef<HTMLElement>(null);
  const xrayRef = useRef<HTMLDivElement>(null);
  return (
    <section ref={stageRef} data-wand>
      <p>surface</p>
      <button type="button">CV</button>
      <div role="tab" tabIndex={0}>
        /stack
      </div>
      <div ref={xrayRef} data-testid="xray" />
      <LumosWand stageRef={stageRef} xrayRef={xrayRef} dict={en} />
    </section>
  );
}

const radius = () => parseFloat(screen.getByTestId("xray").style.getPropertyValue("--lumos-r"));
const origin = () => {
  const style = screen.getByTestId("xray").style;
  return { x: parseFloat(style.getPropertyValue("--lumos-x")), y: parseFloat(style.getPropertyValue("--lumos-y")) };
};

beforeEach(() => {
  // jsdom lays nothing out; the stage is a 1440×900 desktop hero.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ width: 1440, height: 900 }));
});
afterEach(() => {
  motion.reduced = false;
  motion.finePointer = true;
  motion.full = true;
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.scrollY = 0;
});

describe("LumosWand", () => {
  it("casts lumos maxima on a click on the stage", () => {
    vi.useFakeTimers();
    render(<Stage />);
    act(() => vi.advanceTimersByTime(100));
    expect(radius()).toBeLessThan(260);
    fireEvent.pointerDown(screen.getByText("surface"));
    act(() => vi.advanceTimersByTime(700));
    expect(radius()).toBeGreaterThan(1000);
    expect(screen.getByText(en.hero.lumos.maxima)).toHaveAttribute("opacity", "1");
  });

  it("lets the light settle back after 1.4 s", () => {
    vi.useFakeTimers();
    render(<Stage />);
    fireEvent.pointerDown(screen.getByText("surface"));
    act(() => vi.advanceTimersByTime(4000));
    expect(radius()).toBeLessThan(260);
  });

  it("ignores clicks on buttons and route tabs", () => {
    vi.useFakeTimers();
    render(<Stage />);
    fireEvent.pointerDown(screen.getByRole("button", { name: "CV" }));
    act(() => vi.advanceTimersByTime(700));
    expect(radius()).toBeLessThan(260);
    fireEvent.pointerDown(screen.getByRole("tab"));
    act(() => vi.advanceTimersByTime(700));
    expect(radius()).toBeLessThan(260);
  });

  it("with reduced motion, draws once and schedules no frame until the pointer moves", () => {
    motion.reduced = true;
    const raf = vi.fn(() => 1);
    vi.stubGlobal("requestAnimationFrame", raf);
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    // Like a browser: a ResizeObserver reports the observed size once, right after observe().
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private cb: ResizeObserverCallback) {}
        observe() {
          this.cb([], this as unknown as ResizeObserver);
        }
        disconnect() {}
      },
    );
    render(<Stage />);
    expect(radius()).toBe(216);
    expect(raf).not.toHaveBeenCalled();
    fireEvent.pointerMove(screen.getByText("surface"), { clientX: 300, clientY: 200 });
    expect(raf).toHaveBeenCalledTimes(1);
  });

  it("with reduced motion, maxima is instant", () => {
    motion.reduced = true;
    vi.useFakeTimers();
    render(<Stage />);
    fireEvent.pointerDown(screen.getByText("surface"));
    act(() => vi.advanceTimersByTime(20));
    expect(radius()).toBeGreaterThan(1800);
    act(() => vi.advanceTimersByTime(1400));
    expect(radius()).toBe(216);
  });

  it("at maxima the flares grow in length, not in thickness", () => {
    vi.useFakeTimers();
    const { container } = render(<Stage />);
    fireEvent.pointerDown(screen.getByText("surface"));
    act(() => vi.advanceTimersByTime(700));
    const scaleOf = (el: Element | null) => el?.parentElement?.getAttribute("transform") ?? "";
    const [h, v] = [...container.querySelectorAll("rect[height='1.8'], rect[width='1.4']")];
    const [sx, sy] = scaleOf(h).match(/scale\(([\d.]+) ([\d.]+)\)/)!.slice(1).map(Number);
    expect(sx).toBeGreaterThan(3);
    expect(sy).toBe(1);
    const [vx, vy] = scaleOf(v).match(/scale\(([\d.]+) ([\d.]+)\)/)!.slice(1).map(Number);
    expect(vx).toBe(1);
    expect(vy).toBeGreaterThan(3);
  });

  it("without the pinned hero, hides the wand and the revealed layer once the page scrolls", () => {
    motion.full = false;
    vi.useFakeTimers();
    const { container } = render(<Stage />);
    window.scrollY = 200;
    fireEvent.scroll(window);
    expect(container.querySelector("svg")).toHaveStyle({ opacity: "0" });
    expect(screen.getByTestId("xray")).toHaveStyle({ opacity: "0" });
    window.scrollY = 0;
    fireEvent.scroll(window);
    expect(container.querySelector("svg")).not.toHaveStyle({ opacity: "0" });
  });

  it("without the pinned hero, marks the stage with data-wand-hidden while the wand is hidden, and clears it on unmount", () => {
    motion.full = false;
    vi.useFakeTimers();
    const { container, unmount } = render(<Stage />);
    const stage = container.querySelector("[data-wand]")!;
    expect(stage).not.toHaveAttribute("data-wand-hidden");
    window.scrollY = 200;
    fireEvent.scroll(window);
    expect(stage).toHaveAttribute("data-wand-hidden");
    window.scrollY = 0;
    fireEvent.scroll(window);
    expect(stage).not.toHaveAttribute("data-wand-hidden");
    window.scrollY = 200;
    fireEvent.scroll(window);
    unmount();
    expect(stage).not.toHaveAttribute("data-wand-hidden");
  });

  describe("descending under the light (full mode)", () => {
    const body = (container: HTMLElement) => container.querySelector("[data-wand-body]")!;
    const frame = () => act(() => vi.advanceTimersByTime(20));

    it("opens the light past the farthest corner, fades the wand and gives the cursor back", () => {
      vi.useFakeTimers();
      const { container } = render(<Stage />);
      const stage = container.querySelector<HTMLElement>("[data-wand]")!;
      frame();
      expect(body(container)).toHaveAttribute("opacity", "1");
      act(() => setDive(stage, 1));
      frame();
      const { x, y } = origin();
      const far = Math.hypot(Math.max(x, 1440 - x), Math.max(y, 900 - y));
      expect(radius()).toBeCloseTo(far * 1.15, 0);
      expect(radius()).toBeGreaterThan(far);
      expect(body(container)).toHaveAttribute("opacity", "0");
      expect(stage).toHaveAttribute("data-wand-hidden");
      // Scrolling is the dive itself here: the scroll-hide of the other modes stays out of it.
      window.scrollY = 600;
      fireEvent.scroll(window);
      expect(container.querySelector("svg")).not.toHaveStyle({ opacity: "0" });
      expect(screen.getByTestId("xray")).not.toHaveStyle({ opacity: "0" });
    });

    it("draws the lavender ring at the light's soft edge while it opens", () => {
      vi.useFakeTimers();
      const { container } = render(<Stage />);
      const stage = container.querySelector<HTMLElement>("[data-wand]")!;
      const ring = container.querySelector("[data-lumos-ring]")!;
      frame();
      expect(ring).toHaveAttribute("opacity", "0");
      act(() => setDive(stage, 0.3));
      frame();
      const r = radius();
      const feather = Math.min(140, r * 0.35);
      expect(Number(ring.getAttribute("opacity"))).toBeCloseTo(1, 1);
      expect(Number(ring.getAttribute("r"))).toBeCloseTo(r - feather / 2, 0);
      expect(Number(ring.getAttribute("cx"))).toBeCloseTo(origin().x, 0);
      act(() => setDive(stage, 1));
      frame();
      expect(ring).toHaveAttribute("opacity", "0");
    });

    it("freezes the light's origin while descending and lets it follow the pointer again at the top", () => {
      vi.useFakeTimers();
      const { container } = render(<Stage />);
      const stage = container.querySelector<HTMLElement>("[data-wand]")!;
      fireEvent.pointerMove(stage, { clientX: 300, clientY: 200 });
      act(() => vi.advanceTimersByTime(1000));
      expect(origin().x).toBeCloseTo(300, 0);
      act(() => setDive(stage, 0.4));
      fireEvent.pointerMove(stage, { clientX: 1100, clientY: 700 });
      act(() => vi.advanceTimersByTime(1000));
      expect(origin().x).toBeCloseTo(300, 0);
      expect(origin().y).toBeCloseTo(200, 0);
      act(() => setDive(stage, 0));
      expect(stage).not.toHaveAttribute("data-wand-hidden");
      act(() => vi.advanceTimersByTime(1000));
      expect(origin().x).toBeCloseTo(1100, 0);
      expect(origin().y).toBeCloseTo(700, 0);
      expect(body(container)).toHaveAttribute("opacity", "1");
    });

    it("counts a dive that settles a hair above 0 as the top: the light follows the pointer again", () => {
      vi.useFakeTimers();
      const { container } = render(<Stage />);
      const stage = container.querySelector<HTMLElement>("[data-wand]")!;
      act(() => setDive(stage, 0.5));
      act(() => setDive(stage, 0.0000012));
      fireEvent.pointerMove(stage, { clientX: 1100, clientY: 700 });
      act(() => vi.advanceTimersByTime(1000));
      expect(origin().x).toBeCloseTo(1100, 0);
      act(() => setDive(stage, 0));
    });

    it("re-measures the stage deep in the descent, where the loop has stopped", () => {
      vi.useFakeTimers();
      const { container } = render(<Stage />);
      const stage = container.querySelector<HTMLElement>("[data-wand]")!;
      act(() => setDive(stage, 1));
      frame();
      vi.mocked(HTMLElement.prototype.getBoundingClientRect).mockReturnValue(DOMRect.fromRect({ width: 2000, height: 1200 }));
      fireEvent(window, new Event("resize"));
      frame();
      const { x, y } = origin();
      expect(radius()).toBeCloseTo(Math.hypot(Math.max(x, 2000 - x), Math.max(y, 1200 - y)) * 1.15, 0);
      act(() => setDive(stage, 0));
    });

    it("picks up a dive already under way when it mounts (a reload half way down)", () => {
      vi.useFakeTimers();
      const stage = document.createElement("section");
      document.body.appendChild(stage);
      function Mounted() {
        const stageRef = useRef<HTMLElement>(stage);
        const xrayRef = useRef<HTMLDivElement>(null);
        return (
          <>
            <div ref={xrayRef} data-testid="xray" />
            <LumosWand stageRef={stageRef} xrayRef={xrayRef} dict={en} />
          </>
        );
      }
      setDive(stage, 1);
      render(<Mounted />);
      expect(stage).toHaveAttribute("data-wand-hidden");
      expect(radius()).toBeGreaterThan(1000);
      setDive(stage, 0);
      stage.remove();
    });

    it("ignores the dive when the hero is not pinned", () => {
      motion.full = false;
      vi.useFakeTimers();
      const { container } = render(<Stage />);
      const stage = container.querySelector<HTMLElement>("[data-wand]")!;
      act(() => setDive(stage, 1));
      frame();
      expect(radius()).toBeLessThan(260);
      expect(stage).not.toHaveAttribute("data-wand-hidden");
      act(() => setDive(stage, 0));
    });

    it("stops listening to the dive on unmount", () => {
      vi.useFakeTimers();
      const { container, unmount } = render(<Stage />);
      const stage = container.querySelector<HTMLElement>("[data-wand]")!;
      unmount();
      setDive(stage, 1);
      expect(stage).not.toHaveAttribute("data-wand-hidden");
      setDive(stage, 0);
    });
  });

  it("says click with a fine pointer and tap without one", () => {
    const { unmount } = render(<Stage />);
    expect(screen.getByText(en.hero.lumos.hint)).toBeInTheDocument();
    unmount();
    motion.finePointer = false;
    render(<Stage />);
    expect(screen.getByText(en.hero.lumos.hintTouch)).toBeInTheDocument();
    expect(screen.queryByText(en.hero.lumos.hint)).toBeNull();
  });
});
