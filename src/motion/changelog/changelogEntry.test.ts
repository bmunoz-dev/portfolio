// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { gsap } from "@/motion/gsap";
import { buildEntryReveal, hideEntry, TYPE_CAP, typeStagger } from "./changelogEntry";

const SUMMARY = "Placeholder text: designed and operated APIs and message queues for the payments flow.";

// Mirrors one <li data-changelog-entry> from Changelog.tsx.
function entryFixture(summary = SUMMARY): HTMLElement {
  const li = document.createElement("li");
  li.setAttribute("data-changelog-entry", "");
  li.innerHTML = `<p>v3.0</p><div><p>Company A · 2024–now</p><p data-changelog-summary>${summary}</p></div>`;
  document.body.appendChild(li);
  return li;
}

let ctx: gsap.Context | undefined;
afterEach(() => {
  ctx?.revert();
  ctx = undefined;
  document.body.innerHTML = "";
});

describe("typeStagger", () => {
  it("is 12 ms per char while the whole summary fits in 900 ms", () => {
    expect(typeStagger(10)).toBe(0.012);
    expect(typeStagger(75)).toBe(0.012);
  });
  it("shrinks so long summaries still type within 900 ms", () => {
    expect(typeStagger(150)).toBeCloseTo(0.006, 6);
    expect(typeStagger(1000) * 1000).toBeLessThanOrEqual(TYPE_CAP);
  });
  it("never divides by zero", () => {
    expect(typeStagger(0)).toBe(0.012);
  });
});

describe("hideEntry", () => {
  it("parks the entry off to the right, transparent, without touching its text", () => {
    const li = entryFixture();
    ctx = gsap.context(() => hideEntry(li));
    expect(Number(gsap.getProperty(li, "x"))).toBeGreaterThan(0);
    expect(li.style.opacity).toBe("0");
    expect(li.querySelector("[data-changelog-summary]")!.textContent).toBe(SUMMARY);
    expect(li.style.visibility).toBe("");
  });
});

describe("buildEntryReveal", () => {
  it("splits the summary into chars that only animate opacity", () => {
    const li = entryFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      hideEntry(li);
      tl = buildEntryReveal(li);
    });
    const chars = li.querySelectorAll<HTMLElement>("[data-changelog-summary] .char");
    expect(chars.length).toBe(SUMMARY.replace(/\s/g, "").length);
    expect(li.querySelector("[data-changelog-summary]")!.textContent).toBe(SUMMARY);
    tl.progress(0.5);
    for (const c of chars) expect(c.style.transform).toBe("");
  });

  it("types the summary within 900 ms, after the entry starts sliding in", () => {
    const li = entryFixture("x".repeat(400));
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      hideEntry(li);
      tl = buildEntryReveal(li);
    });
    const typing = tl.getById("type") as gsap.core.Tween;
    expect(typing.startTime()).toBeGreaterThan(0);
    expect(typing.totalDuration()).toBeLessThanOrEqual(TYPE_CAP / 1000 + 1e-9);
  });

  it("ends in place, opaque, with the summary back to plain text", () => {
    const li = entryFixture();
    let tl!: gsap.core.Timeline;
    ctx = gsap.context(() => {
      hideEntry(li);
      tl = buildEntryReveal(li);
    });
    tl.progress(1);
    expect(Number(gsap.getProperty(li, "x"))).toBe(0);
    expect(Number(gsap.getProperty(li, "opacity"))).toBe(1);
    const summary = li.querySelector("[data-changelog-summary]")!;
    expect(summary.querySelectorAll(".char").length).toBe(0);
    expect(summary.innerHTML).toBe(SUMMARY);
  });

  it("restores the server DOM when the context reverts mid-reveal", () => {
    const li = entryFixture();
    ctx = gsap.context(() => {
      hideEntry(li);
      buildEntryReveal(li).progress(0.3);
    });
    ctx.revert();
    ctx = undefined;
    expect(li.style.transform).toBe("");
    expect(li.style.opacity).toBe("");
    expect(li.querySelector("[data-changelog-summary]")!.innerHTML).toBe(SUMMARY);
  });
});
