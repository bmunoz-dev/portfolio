import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteMenu } from "./SiteMenu";

// The page and the header render into two separate children of <body>, as in the locale layout.
const menu = () => {
  render(<main>page</main>);
  render(
    <header>
      <SiteMenu
        openLabel="Menú"
        closeLabel="Cerrar"
        langSwitch={<a href="#en">EN</a>}
        whileOpen={<canvas data-testid="art" />}
      >
        <nav aria-label="Principal">
          <a href="#work">Trabajo</a>
        </nav>
      </SiteMenu>
    </header>,
  );
};

describe("SiteMenu", () => {
  it("starts closed, with the panel hidden", () => {
    menu();
    const button = screen.getByRole("button", { name: /Menú/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(document.getElementById(button.getAttribute("aria-controls")!)).not.toBeVisible();
  });

  it("opens the panel, focuses its first link and makes the page inert", () => {
    menu();
    fireEvent.click(screen.getByRole("button", { name: /Menú/ }));
    const button = screen.getByRole("button", { name: /Cerrar/ });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Trabajo" })).toHaveFocus();
    expect(screen.getByText("page").closest("[inert]")).not.toBeNull();
  });

  it("closes on Escape and gives the focus back to the button", () => {
    menu();
    fireEvent.click(screen.getByRole("button", { name: /Menú/ }));
    fireEvent.keyDown(window, { key: "Escape" });
    const button = screen.getByRole("button", { name: /Menú/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveFocus();
    expect(screen.getByText("page").closest("[inert]")).toBeNull();
  });

  it("closes when a link in the panel is followed", () => {
    menu();
    fireEvent.click(screen.getByRole("button", { name: /Menú/ }));
    fireEvent.click(screen.getByRole("link", { name: "Trabajo" }));
    expect(screen.getByRole("button", { name: /Menú/ })).toHaveAttribute("aria-expanded", "false");
  });

  it("marks <html> with data-menu-open only while open", () => {
    menu();
    expect(document.documentElement).not.toHaveAttribute("data-menu-open");
    fireEvent.click(screen.getByRole("button", { name: /Menú/ }));
    expect(document.documentElement).toHaveAttribute("data-menu-open");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.documentElement).not.toHaveAttribute("data-menu-open");
  });

  it("mounts whileOpen only while the panel is open", () => {
    menu();
    expect(screen.queryByTestId("art")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Menú/ }));
    expect(screen.getByTestId("art")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByTestId("art")).toBeNull();
  });
});
