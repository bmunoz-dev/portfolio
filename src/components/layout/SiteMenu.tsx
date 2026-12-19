import { useEffect, useId, useRef, useState } from "react";
import { lockScroll } from "@/motion/SmoothScroll";
import { MENU_OPEN_ATTR } from "@/motion/stars/stars";
import s from "./Nav.module.css";

/** Set while a language link is followed with the menu open, so the other locale's page opens with it open too. */
const KEEP_OPEN = "menu-open-across-locale";

type Props = {
  openLabel: string;
  closeLabel: string;
  /** The language links shown beside the button (from 768px up). */
  langSwitch: React.ReactNode;
  /** The panel's content: the section links, the live facts and, on phones, the language links. */
  children: React.ReactNode;
  /** Mounted only while the panel is open (the poster's live point cloud), so a closed menu costs nothing. */
  whileOpen?: React.ReactNode;
};

/**
 * The top-right controls of every page (design/brutalismo/hero-ola.html): ES/EN and a MENÚ button that opens a
 * full-screen panel. While it is open the page behind is inert and holds still; Escape or a link closes it.
 */
export function SiteMenu({ openLabel, closeLabel, langSwitch, children, whileOpen }: Props) {
  const [open, setOpen] = useState(false);
  // Phones: once the page leaves its top, the bar takes a ground so the content scrolls under it (Nav.module.css).
  const [scrolled, setScrolled] = useState(false);
  const id = useId();
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // A language switch made from the open menu changes the page under it, not the menu: open it again here.
  useEffect(() => {
    if (sessionStorage.getItem(KEEP_OPEN) === null) return;
    sessionStorage.removeItem(KEEP_OPEN);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const others = document.querySelectorAll("main, footer");
    others.forEach((el) => el.setAttribute("inert", ""));
    // Tells the hero's point cloud it is covered, so it stops animating.
    document.documentElement.setAttribute(MENU_OPEN_ATTR, "");
    lockScroll(true);
    panel.current?.querySelector<HTMLElement>("a[href]")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    // A link closes the panel. Captured on window, ahead of every other click handler (the drops stack stops
    // "#work" clicks on the document to scroll them itself), and the scroll lock goes first, so Lenis, the browser
    // or that handler can follow the anchor.
    const onLink = (e: MouseEvent) => {
      const link = (e.target as Element | null)?.closest("a[href]");
      // A language link (beside the button, or in the panel on phones) keeps the menu open on the other locale.
      // Only a plain click to the other locale navigates this tab: a modified click opens another one, and the
      // current locale's link goes nowhere new, so neither may leave the flag behind for a later page.
      if (link?.matches("a[hreflang]")) {
        const plain = e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
        if (plain && !link.matches('[aria-current="page"]')) sessionStorage.setItem(KEEP_OPEN, "");
        return;
      }
      if (!link || !panel.current?.contains(link)) return;
      lockScroll(false);
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("click", onLink, true);
    return () => {
      others.forEach((el) => el.removeAttribute("inert"));
      document.documentElement.removeAttribute(MENU_OPEN_ATTR);
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("click", onLink, true);
    };
  }, [open]);

  return (
    <>
      <div className={s.bar} data-scrolled={(scrolled && !open) || undefined}>
        <div className={s.barLang}>{langSwitch}</div>
        <button
          ref={button}
          type="button"
          className={s.chip}
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((o) => !o)}
          data-cursor="open"
          data-menu-button
        >
          {open ? closeLabel : openLabel}
          <span className={s.burger} data-open={open || undefined} aria-hidden="true">
            <i />
            <i />
          </span>
        </button>
      </div>
      <div id={id} ref={panel} className={s.panel} hidden={!open} data-menu-panel>
        {open && whileOpen}
        {children}
      </div>
    </>
  );
}
