import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";
import es from "@/i18n/dictionaries/es.json";

import ErrorView from "./ErrorView";

describe("ErrorView", () => {
  it("shows the mono error label, a retry and a link home", () => {
    const retry = vi.fn();
    render(<ErrorView locale="en" retry={retry} />);
    expect(screen.getByText("ERROR · SOMETHING BROKE")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(en.error.title);
    expect(screen.getByRole("link", { name: new RegExp(en.error.back) })).toHaveAttribute("href", "/en");
    fireEvent.click(screen.getByRole("button", { name: en.error.retry }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("is localized in Spanish", () => {
    render(<ErrorView locale="es" />);
    expect(screen.getByText(es.error.label)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: new RegExp(es.error.back) })).toHaveAttribute("href", "/es");
  });
});
