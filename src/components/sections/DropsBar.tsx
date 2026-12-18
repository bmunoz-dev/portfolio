import type { DropMeta } from "@/content/schemas";
import s from "./DropsBar.module.css";
import { SectionHeader } from "./SectionHeader";

type Props = { drops: DropMeta[]; label: string };

/**
 * The section's heading as a bar (design/hero-drops, "Umbral"). Nothing of it shows on the first screen: it puts itself
 * together with the scroll as the section comes in (buildDropsEntrance; on phones, DropsBar.module.css) and, while the stack
 * is pinned, sits on top under the fixed controls as the index of the cards. Each entry
 * is an anchor to its card; DropsStack takes the click while the cards share one cell, and the timeline marks the
 * entry of the card on top (data-active).
 */
export function DropsBar({ drops, label }: Props) {
  return (
    <div className={s.bar} data-drops-bar>
      <SectionHeader id="work-title" num="01" title="DROPS" />
      <nav className={s.index} aria-label={label}>
        <ul>
          {drops.map((d) => (
            <li key={d.slug} data-drops-rise>
              <a href={`#drop-${d.slug}`} data-drop-index data-cursor="open">
                {d.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
