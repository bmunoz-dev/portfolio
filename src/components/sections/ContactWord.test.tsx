import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { ContactWord } from "./ContactWord";

// jsdom has no FontFaceSet: a stand-in that records who listens for font loads.
let fonts: EventTarget & { ready: Promise<unknown> };
let listen: MockInstance<EventTarget["addEventListener"]>;

beforeEach(() => {
  fonts = Object.assign(new EventTarget(), { ready: Promise.resolve() });
  listen = vi.spyOn(fonts, "addEventListener");
  Object.defineProperty(document, "fonts", { configurable: true, value: fonts });
});

afterEach(() => {
  Reflect.deleteProperty(document, "fonts");
});

const loadingdone = () => listen.mock.calls.filter((call) => call[0] === "loadingdone").length;

describe("ContactWord", () => {
  it("reads the word once: its number and the hidden copy, letters presentational", () => {
    render(<ContactWord id="contact-title" num="04" word="Contacto" />);
    expect(screen.getByRole("heading", { level: 2 })).toHaveAccessibleName("04 Contacto");
    const letters = document.querySelectorAll<HTMLElement>("[data-letter]");
    expect([...letters].map((l) => l.textContent).join("")).toBe("CONTACTO");
    expect(letters[3].style.getPropertyValue("--i")).toBe("3");
    expect(document.querySelector("[data-letters]")).toHaveAttribute("aria-hidden", "true");
    expect(document.querySelector<HTMLElement>("[data-contact-word]")!.style.getPropertyValue("--n")).toBe("8");
  });

  it("measures again whenever a font finishes loading, and stops listening on unmount", async () => {
    const { unmount } = render(<ContactWord id="t" num="04" word="Contact" />);
    await act(async () => {});
    expect(loadingdone()).toBe(1);
    const remove = vi.spyOn(fonts, "removeEventListener");
    unmount();
    expect(remove.mock.calls.some((call) => call[0] === "loadingdone")).toBe(true);
  });
});
