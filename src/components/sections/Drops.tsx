import type { DropMeta } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import { DropsStack } from "@/motion/drops/DropsStack";
import { DropCard, dropLabel } from "./DropCard";
import s from "./Drops.module.css";
import { SectionHeader } from "./SectionHeader";

type Props = { drops: DropMeta[]; lang: Locale; viewLabel: string };

export function Drops({ drops, lang, viewLabel }: Props) {
  return (
    <DropsStack
      id="work"
      className={s.drops}
      aria-labelledby="work-title"
      data-drops
      count={drops.length}
      labels={drops.map(dropLabel)}
      heading={<SectionHeader id="work-title" num="01" title="DROPS" />}
    >
      <div className={s.grid}>
        {drops.map((d, i) => (
          <DropCard key={d.slug} drop={d} index={i} lang={lang} viewLabel={viewLabel} />
        ))}
      </div>
    </DropsStack>
  );
}
