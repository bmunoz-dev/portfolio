import { act, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";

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

beforeEach(() => {
  // jsdom lays nothing out; the stage is a 1440×900 desktop hero.
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ width: 1440, height: 900 }));
});
afterEach(() => {
  motion.reduced = false;
  motion.finePointer = true;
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

  it("hides the wand and the revealed layer once the page scrolls", () => {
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

  it("marks the stage with data-wand-hidden while the wand is hidden, and clears it on unmount", () => {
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
