import type { DropMeta } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import { DropsStack } from "@/motion/drops/DropsStack";
import { DropCard, dropLabel } from "./DropCard";
import s from "./Drops.module.css";
import { DropsBar } from "./DropsBar";

type Props = { drops: DropMeta[]; lang: Locale; viewLabel: string; indexLabel: string };

export function Drops({ drops, lang, viewLabel, indexLabel }: Props) {
  return (
    <DropsStack
      id="work"
      className={s.drops}
      aria-labelledby="work-title"
      data-drops
      count={drops.length}
      labels={drops.map(dropLabel)}
      bar={<DropsBar drops={drops} label={indexLabel} />}
      info={drops.map((d) => (
        // The summary also opens the drop's own page; here it only travels with its card, so it is not read twice.
        <div key={d.slug} className={s.info} data-drop-info aria-hidden="true">
          <p className={s.summary}>{d.summary}</p>
          {d.stack && d.stack.length > 0 && (
            <ul className={s.stack}>
              {d.stack.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
        </div>
      ))}
    >
      <div className={s.grid}>
        {drops.map((d, i) => (
          <DropCard key={d.slug} drop={d} index={i} lang={lang} viewLabel={viewLabel} />
        ))}
      </div>
    </DropsStack>
  );
}
