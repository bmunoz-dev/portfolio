import { describe, expect, it } from "vitest";
import { headingId } from "./slug";
import { tocFromMdx } from "./toc";

describe("tocFromMdx", () => {
  it("lists every level-2 heading in order, with the id the MDX h2 gets", () => {
    const body = "Intro text.\n\n## Problem\n\nText.\n\n## Decisions & trade-offs\n\nMore.\n\n## Results\n";
    expect(tocFromMdx(body)).toEqual([
      { id: "problem", text: "Problem" },
      { id: "decisions-trade-offs", text: "Decisions & trade-offs" },
      { id: "results", text: "Results" },
    ]);
  });

  it("ignores other heading levels and headings inside fenced code", () => {
    const body = "# Title\n\n## Real\n\n### Sub\n\n```md\n## Not a heading\n```\n\n~~~\n## Nor this\n~~~\n\n## Also real\n";
    expect(tocFromMdx(body).map((h) => h.text)).toEqual(["Real", "Also real"]);
  });

  it("strips inline markdown the same way the rendered heading text reads", () => {
    const body = "## Using `Redis` **streams**\n\n## See [the docs](https://example.com) _now_ ##\n";
    const toc = tocFromMdx(body);
    expect(toc.map((h) => h.text)).toEqual(["Using Redis streams", "See the docs now"]);
    // Same slug the h2 component computes from its rendered children.
    expect(toc[0].id).toBe(headingId(["Using ", "Redis", " ", "streams"]));
  });

  it("accents and CRLF line endings", () => {
    expect(tocFromMdx("## Decisión\r\n\r\n## Más allá\r\n")).toEqual([
      { id: "decision", text: "Decisión" },
      { id: "mas-alla", text: "Más allá" },
    ]);
  });

  it("returns an empty list when there are no sections", () => {
    expect(tocFromMdx("Just a paragraph.")).toEqual([]);
  });
});
