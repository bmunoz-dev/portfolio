// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { gsap } from "@/motion/gsap";
import { activeCard, barProgress, buildDropsEntrance, buildDropsTimeline, clearDropsState, COVERED } from "./dropsTimeline";

// Mirrors the DOM DropsStack renders in full mode: info panels on the left, bars above the card stack on the right.
function dropsFixture(n = 3): HTMLElement {
  const root = document.createElement("section");
  root.setAttribute("data-drops", "");
  const infos = Array.from({ length: n }, (_, i) => `<div data-drop-info>SUMMARY 0${i + 1}</div>`).join("");
  const bars = Array.from({ length: n }, () => '<span data-progress="0"><span data-progress-fill></span></span>').join("");
  const cards = Array.from({ length: n }, (_, i) => `<article data-drop>DROP 0${i + 1}</article>`).join("");
  const index = Array.from({ length: n }, (_, i) => `<a data-drop-index>0${i + 1}</a>`).join("");
  root.innerHTML = `<h2>01 DROPS</h2><nav>${index}</nav><div>${infos}</div><div aria-hidden="true">${bars}</div><div>${cards}</div>`;
  document.body.appendChild(root);
  return root;
}

const shade = (card: Element) => card.querySelector<HTMLElement>(":scope > [data-drop-shade]")!;
const num = (el: Element, prop: string) => Number(gsap.getProperty(el, prop));
const bars = (root: HTMLElement) => [...root.querySelectorAll("[data-progress]")].map((b) => Number(b.getAttribute("data-progress")));

let ctx: gsap.Context | undefined;
afterEach(() => {
  ctx?.revert();
  ctx = undefined;
  document.body.innerHTML = "";
});

function build(root: HTMLElement) {
  let tl!: gsap.core.Timeline;
  ctx = gsap.context(() => {
    tl = buildDropsTimeline(root);
  }, root);
  return tl;
}

describe("barProgress", () => {
  it("fills bar i over the i-th unit of the timeline, clamped to 0–1", () => {
    expect(barProgress(0, 0)).toBe(0);
    expect(barProgress(0.25, 0)).toBe(0.25);
    expect(barProgress(1.5, 0)).toBe(1);
    expect(barProgress(1.5, 1)).toBe(0.5);
    expect(barProgress(1.5, 2)).toBe(0);
    expect(barProgress(3, 2)).toBe(1);
  });
});

describe("activeCard", () => {
  it("is the card on top: card i takes over halfway through its slide", () => {
    expect(activeCard(0, 3)).toBe(0);
    expect(activeCard(1.1, 3)).toBe(0);
    expect(activeCard(1.3, 3)).toBe(1);
    expect(activeCard(2.5, 3)).toBe(2);
    expect(activeCard(3, 3)).toBe(2);
  });
});

describe("buildDropsEntrance", () => {
  const barFixture = () => {
    const root = dropsFixture();
    root.insertAdjacentHTML("afterbegin", '<div data-drops-bar><h2>01 DROPS</h2><span data-drops-rise>A</span><span data-drops-rise>B</span></div>');
    const bar = root.querySelector<HTMLElement>("[data-drops-bar]")!;
    Object.defineProperty(bar, "offsetHeight", { value: 76 });
    return { root, bar };
  };

  it("draws the bar, raises its text and slides the first card in with its name opening, and undoes it on the way back", () => {
    const { root, bar } = barFixture();
    const card = root.querySelector<HTMLElement>("[data-drop]")!;
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      buildDropsTimeline(root);
      tl = buildDropsEntrance(root);
    }, root);
    const state = () => [
      Number(bar.style.getPropertyValue("--drawn")),
      num(bar.querySelector("h2")!, "y"),
      num(bar.querySelector("[data-drops-rise]")!, "y"),
      Number(card.style.getPropertyValue("--open")),
      num(card.parentElement!, "y") / window.innerHeight,
    ];
    // Before any scroll every name is already out of sight, not only the first.
    expect([...bar.querySelectorAll("[data-drops-rise]")].map((el) => num(el, "y"))).toEqual([76, 76]);
    tl.progress(0.001).progress(0);
    expect(state()).toEqual([0, 76, 76, 0, expect.closeTo(0.4, 2)]);
    tl.progress(1);
    expect(state()).toEqual([1, 0, 0, 1, 0]);
    tl.progress(0);
    expect(state()).toEqual([0, 76, 76, 0, expect.closeTo(0.4, 2)]);
    ctx.revert();
    clearDropsState(root);
    expect([bar.style.getPropertyValue("--drawn"), card.style.getPropertyValue("--open")]).toEqual(["", ""]);
  });
});

describe("buildDropsTimeline", () => {
  it("reports the card on top as the playhead crosses each slide", () => {
    const seen: number[] = [];
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      tl = buildDropsTimeline(dropsFixture(), (i) => seen.push(i));
    });
    tl.progress(0.5);
    tl.progress(1);
    tl.progress(0);
    expect(seen).toEqual([0, 1, 2, 0]);
  });

  it("marks the index entry of the card on top, until the state is cleared", () => {
    const root = dropsFixture();
    const marked = () => [...root.querySelectorAll("[data-drop-index]")].map((a) => a.hasAttribute("data-active"));
    const tl = build(root);
    expect(marked()).toEqual([true, false, false]);
    tl.time(1.5);
    expect(marked()).toEqual([false, true, false]);
    clearDropsState(root);
    expect(marked()).toEqual([false, false, false]);
  });

  it("lasts one unit per card", () => {
    expect(build(dropsFixture(3)).duration()).toBeCloseTo(3, 5);
    ctx!.revert();
    expect(build(dropsFixture(4)).duration()).toBeCloseTo(4, 5);
  });

  it("starts with the first card on top, the rest waiting below, and every bar empty", () => {
    const root = dropsFixture();
    build(root);
    const cards = root.querySelectorAll("[data-drop]");
    expect(num(cards[0], "y")).toBe(0);
    expect(num(cards[1], "y")).toBeGreaterThanOrEqual(window.innerHeight);
    expect(num(cards[2], "y")).toBeGreaterThanOrEqual(window.innerHeight);
    expect(bars(root)).toEqual([0, 0, 0]);
  });

  it("slides the next card over the previous, which scales to 0.94 and dims to 60%", () => {
    const root = dropsFixture();
    const tl = build(root);
    tl.time(1.5);
    const cards = root.querySelectorAll<HTMLElement>("[data-drop]");
    expect(num(cards[1], "y")).toBeCloseTo(0, 3);
    expect(num(cards[1], "scale")).toBe(1);
    expect(num(cards[0], "scale")).toBeCloseTo(COVERED.scale, 3);
    expect(num(shade(cards[0]), "opacity")).toBeCloseTo(1 - COVERED.brightness, 3);
    expect(num(shade(cards[1]), "opacity")).toBe(0);
    expect(num(cards[0], "y")).toBeLessThan(0); // lifted so its top edge peeks out above the new card
    expect(num(cards[2], "y")).toBeGreaterThanOrEqual(window.innerHeight);
    expect(bars(root)).toEqual([1, 0.5, 0]);
  });

  it("ends with every card stacked, deeper cards further back, and every bar full", () => {
    const root = dropsFixture();
    const tl = build(root);
    tl.progress(1);
    const cards = root.querySelectorAll<HTMLElement>("[data-drop]");
    expect(num(cards[2], "y")).toBeCloseTo(0, 3);
    expect(num(cards[1], "scale")).toBeCloseTo(0.94, 3);
    expect(num(cards[0], "scale")).toBeLessThan(num(cards[1], "scale"));
    expect(num(cards[0], "y")).toBeLessThan(num(cards[1], "y"));
    expect(bars(root)).toEqual([1, 1, 1]);
    const fill = root.querySelector<HTMLElement>("[data-progress-fill]")!;
    expect(fill.style.transform).toContain("scaleX(1)");
  });

  it("is reversible: scrubbing back restores the first frame", () => {
    const root = dropsFixture();
    const tl = build(root);
    tl.progress(1);
    tl.progress(0);
    const cards = root.querySelectorAll<HTMLElement>("[data-drop]");
    expect(num(cards[0], "scale")).toBe(1);
    expect(num(shade(cards[0]), "opacity")).toBe(0);
    expect(bars(root)).toEqual([0, 0, 0]);
  });

  const open = (el: Element) => (el as HTMLElement).style.getPropertyValue("--open");
  const covered = (root: HTMLElement) => [...root.querySelectorAll("[data-drop]")].map((c) => c.hasAttribute("data-covered"));

  it("starts with the first card's name open and the waiting ones closed, none covered", () => {
    const root = dropsFixture();
    build(root);
    const cards = root.querySelectorAll("[data-drop]");
    expect(Number(open(cards[0]))).toBe(1);
    expect(Number(open(cards[1]))).toBe(0);
    expect(Number(open(cards[2]))).toBe(0);
    expect(covered(root)).toEqual([false, false, false]);
  });

  it("opens a card's name as it lands and outlines the card it covers", () => {
    const root = dropsFixture();
    const tl = build(root);
    tl.time(1.5);
    const cards = root.querySelectorAll("[data-drop]");
    expect(Number(open(cards[1]))).toBeCloseTo(1, 3);
    expect(covered(root)).toEqual([true, false, false]);
  });

  it("is still opening halfway through the slide", () => {
    const root = dropsFixture();
    const tl = build(root);
    tl.time(1 + 0.45 / 2);
    const o = Number(open(root.querySelectorAll("[data-drop]")[1]));
    expect(o).toBeGreaterThan(0);
    expect(o).toBeLessThan(1);
  });

  it("covers every card but the last at the end, and uncovers them when scrubbed back", () => {
    const root = dropsFixture();
    const tl = build(root);
    tl.progress(1);
    expect(covered(root)).toEqual([true, true, false]);
    tl.progress(0);
    expect(covered(root)).toEqual([false, false, false]);
  });

  it("leaves no --open or data-covered behind once reverted and cleared", () => {
    const root = dropsFixture();
    build(root).progress(1);
    ctx!.revert();
    ctx = undefined;
    clearDropsState(root);
    for (const c of root.querySelectorAll<HTMLElement>("[data-drop]")) {
      expect(open(c)).toBe("");
      expect(c.hasAttribute("data-covered")).toBe(false);
    }
  });

  it("restores the server styles when the context reverts", () => {
    const root = dropsFixture();
    build(root).progress(0.6);
    ctx!.revert();
    ctx = undefined;
    for (const c of root.querySelectorAll<HTMLElement>("[data-drop]")) {
      expect(c.style.transform).toBe("");
      expect(c.style.filter).toBe("");
    }
    clearDropsState(root);
    expect(root.querySelectorAll("[data-drop-shade]")).toHaveLength(0);
  });

  const activeInfo = (root: HTMLElement) => [...root.querySelectorAll("[data-drop-info]")].map((el) => el.hasAttribute("data-active"));

  it("shows the info of the card on top, and clears it once reverted", () => {
    const root = dropsFixture();
    const tl = build(root);
    expect(activeInfo(root)).toEqual([true, false, false]);
    tl.time(1.5);
    expect(activeInfo(root)).toEqual([false, true, false]);
    tl.progress(1);
    expect(activeInfo(root)).toEqual([false, false, true]);
    ctx!.revert();
    ctx = undefined;
    clearDropsState(root);
    expect(activeInfo(root)).toEqual([false, false, false]);
  });
});
