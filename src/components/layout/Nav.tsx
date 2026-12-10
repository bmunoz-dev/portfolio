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

/** Medellín, for the poster's vertical strip. */
const COORDS = "06°15′N 75°34′W";
/** The year of the profile's collection ("EDICIÓN 2026"), as the poster signs it. */
const YEAR = "MMXXVI";

/**
 * The site header, rendered once by the locale layout for every page: fixed top-right controls (ES/EN and MENÚ).
 * The menu opens as a poster (design/brutalismo/menu-direcciones.html, option B): the section words stacked over the
 * hero's live point cloud, a note beside each word, loose mono blocks, a vertical strip and a status foot.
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
              work: (
                <>
                  {facts.drops}
                  {/* A line break on desktop, " · " in the one-line note on phones. */}
                  <span className={s.br}> · </span>
                  {facts.dropTitles.join(" · ")}
                </>
              ),
              about: nav.poster.aboutNote,
              contact: facts.email,
            }}
          />
        </nav>
        <p className={`${s.block} ${s.blockName}`}>
          {facts.displayName}
          <br />
          {nav.meta.currentlyValue}
        </p>
        <p className={`${s.block} ${s.blockData}`}>{nav.poster.dataFirst}</p>
        <p className={`${s.block} ${s.blockUnseen}`}>{nav.poster.unseen}</p>
        <p className={s.strip}>
          <span>{nav.poster.place}</span>
          <i aria-hidden="true" />
          <span>{COORDS}</span>
          <i aria-hidden="true" />
          <span>{facts.collection}</span>
        </p>
        <div className={s.foot}>
          <span>{facts.displayName}</span>
          <span className={s.statusRow}>
            <StatusDot />
            <StatusFoot labels={dict.statusFoot} />
            <span aria-hidden="true">·</span>
            <MedellinClock />
          </span>
          <span>{YEAR}</span>
        </div>
        <div className={s.panelLang}>{langSwitch}</div>
      </SiteMenu>
    </header>
  );
}
