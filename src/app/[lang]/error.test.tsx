import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";

let lang: string | undefined = "en";
vi.mock("next/navigation", () => ({ useParams: () => ({ lang }) }));

import ErrorPage from "./error";

beforeEach(() => {
  lang = "en";
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("[lang]/error", () => {
  it("shows the mono error label, a retry and a link home", () => {
    const retry = vi.fn();
    render(<ErrorPage error={new Error("boom")} retry={retry} />);
    expect(screen.getByText("ERROR · SOMETHING BROKE")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(en.error.title);
    expect(screen.getByRole("link", { name: new RegExp(en.error.back) })).toHaveAttribute("href", "/en");
    fireEvent.click(screen.getByRole("button", { name: en.error.retry }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("is localized in Spanish", () => {
    lang = "es";
    render(<ErrorPage error={new Error("boom")} retry={() => {}} />);
    expect(screen.getByText(es.error.label)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: new RegExp(es.error.back) })).toHaveAttribute("href", "/es");
  });
});
