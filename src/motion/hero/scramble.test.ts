// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { scrambleChars } from "./scramble";

const FINAL = [..."BAYROLMUÑOZBACKEND."];

function makeChars(): HTMLElement[] {
  return FINAL.map((c) => {
    const el = document.createElement("span");
    el.textContent = c;
    return el;
  });
}

const texts = (chars: HTMLElement[]) => chars.map((c) => c.textContent);

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe("scrambleChars", () => {
  it("shows other glyphs until each letter's turn, then its final text", () => {
    const chars = makeChars();
    scrambleChars(chars);
    vi.advanceTimersByTime(100);
    chars.forEach((c, i) => expect(c.textContent).not.toBe(FINAL[i]));
    vi.advanceTimersByTime(140 + 28 * chars.length - 100);
    expect(texts(chars)).toEqual(FINAL);
  });

  it("resolves the letters in order, one every charMs after startMs", () => {
    const chars = makeChars();
    scrambleChars(chars, { startMs: 50, charMs: 10 });
    vi.advanceTimersByTime(50 + 10 * 4);
    chars.slice(0, 5).forEach((c, i) => expect(c.textContent).toBe(FINAL[i]));
    chars.slice(5).forEach((c, i) => expect(c.textContent).not.toBe(FINAL[i + 5]));
  });

  it("cancelling leaves the final text at once and stops touching the letters", () => {
    const chars = makeChars();
    const cancel = scrambleChars(chars);
    vi.advanceTimersByTime(60);
    cancel();
    expect(texts(chars)).toEqual(FINAL);
    vi.advanceTimersByTime(1000);
    expect(texts(chars)).toEqual(FINAL);
    expect(vi.getTimerCount()).toBe(0);
  });
});
