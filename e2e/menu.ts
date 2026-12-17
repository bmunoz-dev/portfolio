import { expect, type Page } from "@playwright/test";

/** The MENÚ button, fixed top right on every page. */
export const menuButton = (page: Page) => page.locator("[data-menu-button]");
/** The full-screen panel the button opens. */
export const menuPanel = (page: Page) => page.locator("[data-menu-panel]");
/** The section words inside the panel (attached even while it is closed); the drop links in the notes are not among them. */
export const menuLinks = (page: Page) => menuPanel(page).locator("nav li > a");

export async function openMenu(page: Page) {
  if ((await menuButton(page).getAttribute("aria-expanded")) !== "true") await menuButton(page).click();
  await expect(menuPanel(page)).toBeVisible();
}

/** Opens the menu and follows one of its section links (the panel closes on the way). */
export async function goViaMenu(page: Page, href: string) {
  await openMenu(page);
  await menuPanel(page).locator(`nav li > a[href="${href}"]`).click();
  await expect(menuPanel(page)).toBeHidden();
}

/** Bottom edge of the fixed controls: anything that must clear them lands below this. */
export async function controlsBottom(page: Page) {
  const b = (await menuButton(page).boundingBox())!;
  return b.y + b.height;
}
