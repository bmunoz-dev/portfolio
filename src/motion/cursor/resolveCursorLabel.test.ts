// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import { resolveCursorLabel } from "./resolveCursorLabel";

describe("resolveCursorLabel", () => {
  it("uses the closest data-cursor key", () => {
    document.body.innerHTML = '<a data-cursor="cv"><span id="t">CV</span></a>';
    expect(resolveCursorLabel(document.getElementById("t"), en.cursor, false)).toBe(en.cursor.cv);
  });
  it("prefers the key over the hero", () => {
    document.body.innerHTML = '<a data-cursor="open"><span id="t">x</span></a>';
    expect(resolveCursorLabel(document.getElementById("t"), en.cursor, true)).toBe(en.cursor.open);
  });
  it("returns SCROLL where the hint is due, without a key", () => {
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
  it("holds back a zone's word while it may not show, but never a link's", () => {
    document.body.innerHTML = '<section data-cursor="read"><p id="p">x</p><a data-cursor="back" id="a">y</a></section>';
    const never = () => false;
    expect(resolveCursorLabel(document.getElementById("p"), en.cursor, false, never)).toBeNull();
    expect(resolveCursorLabel(document.getElementById("a"), en.cursor, false, never)).toBe(en.cursor.back);
  });
  it("ignores unknown keys", () => {
    document.body.innerHTML = '<a data-cursor="nope" id="t">x</a>';
    expect(resolveCursorLabel(document.getElementById("t"), en.cursor, false)).toBeNull();
  });
});
