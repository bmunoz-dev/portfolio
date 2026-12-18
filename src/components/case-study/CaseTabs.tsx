"use client";

import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";
import c from "./CaseTabs.module.css";

export type CaseTab = { title: string; content: ReactNode };

type Props = {
  /** Names the tab list, e.g. "Walkthroughs". */
  label: string;
  items: CaseTab[];
  /** The box each panel is drawn in. */
  panelClassName: string;
  /** Marks the root and each panel for tests: `data-<name>` and `data-<name>-item`. */
  name: string;
  /**
   * How the tabs sit: a row of chips over the panel, or an index, a numbered list of the parts beside the panel
   * (above it on small screens).
   */
  layout?: "row" | "index";
};

/**
 * A few parts of a work area's page behind tabs. The server HTML (and a page whose script has not run) stacks every
 * part under its own title, so all of them can be read without JavaScript; once hydrated they become tabs, where
 * arrow keys, Home and End move between them and the inactive panels are `hidden`. A single part needs no tabs: it is
 * a group named by its title. As an index, the list is vertical: up and down arrows move along it too.
 */
export function CaseTabs({ label, items, panelClassName, name, layout = "row" }: Props) {
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  const id = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const many = items.length > 1;
  const tabbed = many && ready;

  useEffect(() => setReady(true), []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = items.length - 1;
    const forward = e.key === "ArrowRight" || (layout === "index" && e.key === "ArrowDown");
    const back = e.key === "ArrowLeft" || (layout === "index" && e.key === "ArrowUp");
    const next =
      forward ? (active === last ? 0 : active + 1)
      : back ? (active === 0 ? last : active - 1)
      : e.key === "Home" ? 0
      : e.key === "End" ? last
      : null;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  };

  const panelProps = (item: CaseTab, i: number) => {
    if (tabbed)
      return { role: "tabpanel", id: `${id}-panel-${i}`, "aria-labelledby": `${id}-tab-${i}`, tabIndex: 0, hidden: i !== active };
    if (many) return { role: "group", "aria-labelledby": `${id}-title-${i}` };
    return { role: "group", "aria-label": item.title };
  };

  return (
    <div
      className={c.root}
      {...{ [`data-${name}`]: true }}
      data-tabbed={tabbed ? true : undefined}
      data-layout={layout === "index" && tabbed ? "index" : undefined}
    >
      {tabbed && (
        <div
          className={c.tabs}
          role="tablist"
          aria-label={label}
          aria-orientation={layout === "index" ? "vertical" : undefined}
          onKeyDown={onKeyDown}
        >
          {items.map((item, i) => (
            <button
              key={i}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${id}-panel-${i}`}
              tabIndex={i === active ? 0 : -1}
              className={c.tab}
              onClick={() => setActive(i)}
              data-cursor="switch"
            >
              {layout === "index" ? (
                <>
                  <span className={c.tabN} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <span className={c.tabName}>{item.title}</span>
                </>
              ) : (
                item.title
              )}
            </button>
          ))}
        </div>
      )}
      <div className={c.parts}>
      {items.map((item, i) => (
        <div key={i} className={c.part}>
          {many && !tabbed && (
            <h3 id={`${id}-title-${i}`} className={c.title}>
              {item.title}
            </h3>
          )}
          <div className={`${c.panel} ${panelClassName}`} {...{ [`data-${name}-item`]: true }} {...panelProps(item, i)}>
            {item.content}
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}
