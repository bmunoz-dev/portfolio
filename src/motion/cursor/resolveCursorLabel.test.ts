// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { isWandZone, resolveCursorLabel } from "./resolveCursorLabel";

describe("resolveCursorLabel", () => {
  it("uses the closest data-cursor key", () => {
    document.body.innerHTML = '<a data-cursor="cv"><span id="t">CV</span></a>';
    expect(resolveCursorLabel(document.getElementById("t"), en.cursor, false)).toBe(en.cursor.cv);
  });
  it("prefers the key over the hero", () => {
    document.body.innerHTML = '<a data-cursor="open"><span id="t">x</span></a>';
    expect(resolveCursorLabel(document.getElementById("t"), en.cursor, true)).toBe(en.cursor.open);
  });
  it("returns SCROLL inside the hero without a key", () => {
    expect(resolveCursorLabel(document.body, en.cursor, true)).toBe(en.cursor.scroll);
  });
  it("returns null elsewhere", () => {
    expect(resolveCursorLabel(document.body, en.cursor, false)).toBeNull();
    expect(resolveCursorLabel(null, en.cursor, true)).toBeNull();
  });
  it("returns null over form fields even in the hero", () => {
    document.body.innerHTML = '<input id="i" />';
    expect(resolveCursorLabel(document.getElementById("i"), en.cursor, true)).toBeNull();
  });
  it("uses the section's verb, but a link inside keeps its own label", () => {
    document.body.innerHTML = '<section data-cursor="write"><p id="p">x</p><button data-cursor="open" id="b">y</button></section>';
    expect(resolveCursorLabel(document.getElementById("p"), en.cursor, false)).toBe(en.cursor.write);
    expect(resolveCursorLabel(document.getElementById("b"), en.cursor, false)).toBe(en.cursor.open);
  });
  it("ignores unknown keys", () => {
    document.body.innerHTML = '<a data-cursor="nope" id="t">x</a>';
    expect(resolveCursorLabel(document.getElementById("t"), en.cursor, false)).toBeNull();
  });
});

describe("isWandZone", () => {
  it("is true inside the wand stage, away from controls", () => {
    document.body.innerHTML = '<section data-wand><p><span id="s">x</span></p><button id="b">/stack</button></section><p id="out">y</p>';
    expect(isWandZone(document.getElementById("s"))).toBe(true);
    expect(isWandZone(document.getElementById("b"))).toBe(false);
    expect(isWandZone(document.getElementById("out"))).toBe(false);
    expect(isWandZone(null)).toBe(false);
  });
  it("is false over the request bar, not only its buttons", () => {
    document.body.innerHTML =
      '<section data-wand><div data-wand-skip><span id="verb">GET</span><span><b id="url">whoami</b></span></div></section>';
    expect(isWandZone(document.getElementById("verb"))).toBe(false);
    expect(isWandZone(document.getElementById("url"))).toBe(false);
  });
  it("is false inside a stage whose wand is hidden (the page has scrolled)", () => {
    document.body.innerHTML = '<section data-wand data-wand-hidden><p><span id="s">x</span></p></section>';
    expect(isWandZone(document.getElementById("s"))).toBe(false);
    document.querySelector("section")!.removeAttribute("data-wand-hidden");
    expect(isWandZone(document.getElementById("s"))).toBe(true);
  });
  it("is false over links and anything with its own cursor label", () => {
    document.body.innerHTML = '<section data-wand><a href="/cv" id="a">cv</a><div data-cursor="open"><i id="i">x</i></div></section>';
    expect(isWandZone(document.getElementById("a"))).toBe(false);
    expect(isWandZone(document.getElementById("i"))).toBe(false);
  });
});
