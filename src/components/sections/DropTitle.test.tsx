import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import { DropTitle } from "./DropTitle";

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

describe("DropTitle", () => {
  it("measures again whenever a font finishes loading after the first fit", async () => {
    const { unmount } = render(<DropTitle title="andERP" rows={["and", "ERP"]} />);
    await act(async () => {});
    expect(loadingdone()).toBe(1);
    const remove = vi.spyOn(fonts, "removeEventListener");
    unmount();
    expect(remove.mock.calls.some((call) => call[0] === "loadingdone")).toBe(true);
  });

  it("does not set up again when re-rendered with equal rows in a new array", async () => {
    const { rerender } = render(<DropTitle title="andERP" rows={["and", "ERP"]} />);
    await act(async () => {});
    rerender(<DropTitle title="andERP" rows={["and", "ERP"]} />);
    await act(async () => {});
    expect(loadingdone()).toBe(1);
  });
});
