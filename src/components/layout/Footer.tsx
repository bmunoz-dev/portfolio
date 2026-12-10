import type { Profile } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { apiUrl } from "@/lib/env";
import s from "./Footer.module.css";
import { UtcDate } from "./UtcDate";

type Props = { dict: Dictionary; profile: Profile };

/**
 * The closing block of every page: a large outlined END. (the hero's treatment) over three columns —
 * copyright, the author's links, and the API docs plus a back-to-top link. `#top` needs no target: Lenis
 * scrolls it to 0, and without Lenis the browser does the same for the fragment "top".
 */
export function Footer({ dict, profile }: Props) {
  const links = [
    { href: profile.links.github, label: "GITHUB", cursor: "open" },
    { href: profile.links.linkedin, label: "LINKEDIN", cursor: "open" },
    { href: `mailto:${profile.email}`, label: "EMAIL", cursor: "open" },
    { href: profile.cvUrl, label: "CV", cursor: "cv" },
  ];
  return (
    <footer className={s.footer} data-cursor="connect">
      <p className={s.mark} data-footer-mark data-cursor="thanks" aria-hidden="true">
        <span className={s.outline}>END</span>
        <span className={s.dot}>.</span>
      </p>
      <div className={s.cols}>
        <p className={s.copy}>
          © <UtcDate part="year" built={new Date().toISOString()} /> BM® STUDIO
        </p>
        <ul className={s.links} aria-label={dict.footer.links}>
          {links.map((l) => (
            <li key={l.label}>
              <a href={l.href} data-cursor={l.cursor} download={l.cursor === "cv" || undefined}>
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className={s.end}>
          {/* The visible label stays short; the dictionary sentence completes its accessible name. */}
          <a href={`${apiUrl()}/docs`} data-cursor="open">
            API · /docs<span className="visually-hidden">: {dict.footer.apiDocs}</span>
          </a>
          <a className={s.top} href="#top" data-astro-reload="" data-cursor="open">
            {dict.footer.backToTop} <span aria-hidden="true">↑</span>
          </a>
        </div>
      </div>
    </footer>
  );
}
