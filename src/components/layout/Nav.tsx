import { Fragment } from "react";
import { StatusFoot } from "@/components/live/StatusFoot";
import { StatusDot } from "@/components/live/StatusDot";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { MenuFacts } from "@/lib/menu-facts";
import { StarField } from "@/motion/stars/StarField";
import { LangSwitch } from "./LangSwitch";
import { MedellinClock } from "./MedellinClock";
import { NavLinks } from "./NavLinks";
import s from "./Nav.module.css";
import { SiteMenu } from "./SiteMenu";

type Props = { lang: Locale; pathname: string; dict: Dictionary; facts: MenuFacts };

/**
 * The site header, rendered once by the locale layout for every page: fixed top-right controls (ES/EN and MENÚ).
 * The menu opens as a poster (design/brutalismo/menu-direcciones.html, option B): the section words stacked over the
 * hero's live point cloud, a note beside each word, one mono block, a vertical strip and a status foot. Each fact is
 * said once: the name and the slogans are the hero's and About's, so the poster leaves them out.
 */
export function Nav({ lang, pathname, dict, facts }: Props) {
  const nav = dict.nav;
  const langSwitch = <LangSwitch lang={lang} pathname={pathname} label={dict.langSwitch.label} />;
  return (
    <header className={s.header}>
      <a className={s.skip} href="#main" data-astro-reload="">
        {dict.skipLink}
      </a>
      <SiteMenu
        openLabel={nav.menu}
        closeLabel={nav.close}
        langSwitch={langSwitch}
        whileOpen={<StarField frame="menu" className={s.cloud} />}
      >
        <nav className={s.menuNav} aria-label={nav.label}>
          <NavLinks
            lang={lang}
            pathname={pathname}
            labels={nav}
            notes={{
              // Each published drop is a link of its own; pointing at one also lights up TRABAJO (Nav.module.css).
              work: facts.drops.map((d, i) => (
                <Fragment key={d.title}>
                  {i > 0 && " · "}
                  {d.href ? (
                    <a className={s.noteLink} href={d.href} data-cursor="viewDrop">
                      {d.title}
                    </a>
                  ) : (
                    d.title
                  )}
                </Fragment>
              )),
              // The same destination as SOBRE MÍ, so only for the pointer: the keyboard and screen readers have the word.
              about: (target) => (
                <a className={s.noteLink} {...target} tabIndex={-1} aria-hidden="true" data-cursor="meet">
                  {nav.poster.aboutNote}
                </a>
              ),
              contact: (
                <a className={s.noteLink} href={`mailto:${facts.email}`} data-cursor="write">
                  {facts.email}
                </a>
              ),
            }}
          />
        </nav>
        <p className={`${s.block} ${s.blockNow}`}>
          {nav.meta.currently}
          <br />
          {nav.meta.currentlyValue}
        </p>
        <p className={s.strip}>
          <span>{nav.poster.place}</span>
          <i aria-hidden="true" />
          <span>{facts.collection}</span>
        </p>
        <div className={s.foot}>
          <span className={s.statusRow}>
            <StatusDot />
            <StatusFoot labels={dict.statusFoot} />
          </span>
          <MedellinClock />
        </div>
        <div className={s.panelLang}>{langSwitch}</div>
      </SiteMenu>
    </header>
  );
}
