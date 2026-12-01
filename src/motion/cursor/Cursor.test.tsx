import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";

let pathname = "/en";
vi.mock("next/navigation", () => ({ usePathname: () => pathname }));
vi.mock("../MotionProvider", () => ({ useMotion: () => ({ finePointer: true, reduced: false }) }));

import { Cursor } from "./Cursor";

const frames: FrameRequestCallback[] = [];
const flushFrames = () =>
  act(() => {
    while (frames.length) frames.shift()!(0);
  });

let under: Element | null = null;
beforeEach(() => {
  pathname = "/en";
  frames.length = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  document.elementFromPoint = () => under;
});
afterEach(() => vi.unstubAllGlobals());

const Page = () => (
  <>
    <section data-hero>
      <p>hero</p>
    </section>
    <section data-stack="">
      <h2>drops heading</h2>
      <article data-cursor="viewDrop">
        <span>drop</span>
      </article>
    </section>
    <Cursor dict={en.cursor} />
  </>
);

function setup() {
  const utils = render(<Page />);
  fireEvent.mouseMove(screen.getByText("hero"), { clientX: 40, clientY: 50 });
  return utils;
}

describe("Cursor", () => {
  it("never hides the native pointer", () => {
    setup();
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.scroll);
    expect(document.documentElement).not.toHaveAttribute("data-cursor-on");
  });

  it("re-resolves the label on scroll without a mouse move", () => {
    setup();
    under = screen.getByText("drop");
    fireEvent.scroll(window);
    fireEvent.scroll(window); // throttled: one frame
    expect(frames).toHaveLength(1);
    flushFrames();
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.viewDrop);
  });

  it("says SCROLL over the pinned drops stack, outside its cards", () => {
    setup();
    fireEvent.mouseMove(screen.getByText("drops heading"), { clientX: 40, clientY: 400 });
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.scroll);
    fireEvent.mouseMove(screen.getByText("drop"), { clientX: 400, clientY: 400 });
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.viewDrop);
  });

  it("re-resolves the label after a route change", () => {
    const { rerender } = setup();
    under = document.body;
    pathname = "/en/drops/x";
    rerender(<Page />);
    expect(screen.getByTestId("cursor").textContent).toBe(en.cursor.scroll);
    flushFrames();
    expect(screen.getByTestId("cursor").textContent).toBe("");
  });

  it("hides over the wand stage, and comes back with its label over a route tab", () => {
    render(
      <>
        <section data-hero data-wand>
          <p>stage</p>
          <button type="button" data-cursor="send">
            /stack
          </button>
        </section>
        <Cursor dict={en.cursor} />
      </>,
    );
    fireEvent.mouseMove(screen.getByText("stage"), { clientX: 40, clientY: 50 });
    expect(screen.getByTestId("cursor").className).not.toMatch(/visible/);
    fireEvent.mouseMove(screen.getByText("/stack"), { clientX: 60, clientY: 20 });
    expect(screen.getByTestId("cursor").className).toMatch(/visible/);
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.send);
  });
});
