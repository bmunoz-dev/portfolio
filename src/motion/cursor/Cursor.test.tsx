import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";

vi.mock("../MotionProvider", () => ({ useMotion: () => ({ finePointer: true, reduced: false }) }));

import { Cursor, resetScrollHint } from "./Cursor";

const frames: FrameRequestCallback[] = [];
const flushFrames = () =>
  act(() => {
    while (frames.length) frames.shift()!(0);
  });

let under: Element | null = null;
beforeEach(() => {
  resetScrollHint();
  vi.useFakeTimers();
  window.scrollY = 0;
  frames.length = 0;
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.push(cb));
  vi.stubGlobal("cancelAnimationFrame", () => {});
  document.elementFromPoint = () => under;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** The pointer rests long enough for the scroll hint. */
const rest = () =>
  act(() => {
    vi.advanceTimersByTime(1500);
  });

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
    expect(screen.getByTestId("cursor").className).toMatch(/visible/);
    expect(document.documentElement).not.toHaveAttribute("data-cursor-on");
  });

  it("hints at scrolling only once the pointer rests in the hero, and drops the hint as it moves", () => {
    setup();
    under = screen.getByText("hero");
    expect(screen.getByTestId("cursor").textContent).toBe("");
    rest();
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.scroll);
    fireEvent.mouseMove(screen.getByText("hero"), { clientX: 60, clientY: 50 });
    expect(screen.getByTestId("cursor").textContent).toBe("");
  });

  it("never hints again once the page has scrolled", () => {
    setup();
    under = screen.getByText("hero");
    window.scrollY = 200;
    fireEvent.scroll(window);
    window.scrollY = 0;
    fireEvent.scroll(window);
    flushFrames();
    fireEvent.mouseMove(screen.getByText("hero"), { clientX: 60, clientY: 50 });
    rest();
    expect(screen.getByTestId("cursor").textContent).toBe("");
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

  it("says nothing over the pinned drops stack, outside its cards", () => {
    setup();
    under = screen.getByText("drops heading");
    fireEvent.mouseMove(screen.getByText("drops heading"), { clientX: 40, clientY: 400 });
    rest();
    expect(screen.getByTestId("cursor").textContent).toBe("");
    fireEvent.mouseMove(screen.getByText("drop"), { clientX: 400, clientY: 400 });
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.viewDrop);
  });

  it("re-resolves the label after a route change", () => {
    setup();
    under = document.body;
    fireEvent(document, new Event("astro:page-load"));
    flushFrames();
    expect(screen.getByTestId("cursor").textContent).toBe("");
  });

  it("shows a zone's word only once the pointer rests there, and only once a visit", () => {
    render(
      <>
        <section data-cursor="meet">
          <p>about</p>
          <a href="#x" data-cursor="open">
            link
          </a>
        </section>
        <Cursor dict={en.cursor} />
      </>,
    );
    const cursor = screen.getByTestId("cursor");
    under = screen.getByText("about");
    fireEvent.mouseMove(screen.getByText("about"), { clientX: 40, clientY: 50 });
    expect(cursor.textContent).toBe("");
    rest();
    expect(cursor).toHaveTextContent(en.cursor.meet);
    fireEvent.mouseMove(screen.getByText("about"), { clientX: 60, clientY: 50 });
    expect(cursor.textContent).toBe("");
    rest();
    expect(cursor.textContent).toBe("");
    // A link inside the zone keeps its own label, at once.
    fireEvent.mouseMove(screen.getByText("link"), { clientX: 80, clientY: 50 });
    expect(cursor).toHaveTextContent(en.cursor.open);
  });

  it("shows READ every time the pointer rests on a page's text, and drops it as soon as it moves", () => {
    render(
      <>
        <main data-cursor="read">
          <p>case</p>
          <button type="button" data-cursor="switch">
            tab
          </button>
        </main>
        <Cursor dict={en.cursor} />
      </>,
    );
    const cursor = screen.getByTestId("cursor");
    under = screen.getByText("case");
    for (const x of [40, 60, 80]) {
      fireEvent.mouseMove(screen.getByText("case"), { clientX: x, clientY: 50 });
      expect(cursor.textContent).toBe("");
      rest();
      expect(cursor).toHaveTextContent(en.cursor.read);
    }
    // A control inside the text keeps its own label, at once.
    fireEvent.mouseMove(screen.getByText("tab"), { clientX: 100, clientY: 50 });
    expect(cursor).toHaveTextContent(en.cursor.switch);
  });

  it("shows its label over a button in the hero", () => {
    render(
      <>
        <section data-hero>
          <p>stage</p>
          <button type="button" data-cursor="send">
            Send
          </button>
        </section>
        <Cursor dict={en.cursor} />
      </>,
    );
    fireEvent.mouseMove(screen.getByText("stage"), { clientX: 40, clientY: 50 });
    expect(screen.getByTestId("cursor").className).toMatch(/visible/);
    fireEvent.mouseMove(screen.getByText("Send"), { clientX: 60, clientY: 20 });
    expect(screen.getByTestId("cursor")).toHaveTextContent(en.cursor.send);
  });

});
