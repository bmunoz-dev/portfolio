import type { DropMeta } from "@/content/schemas";
import type { Locale } from "@/i18n/config";
import { DropCard } from "./DropCard";
import s from "./Drops.module.css";
import { SectionHeader } from "./SectionHeader";

type Props = { drops: DropMeta[]; lang: Locale };

export function Drops({ drops, lang }: Props) {
  return (
    <section id="work" className={s.drops} aria-labelledby="work-title" data-drops>
      <SectionHeader id="work-title" num="01" title="DROPS" />
      <div className={s.grid}>
        {drops.map((d, i) => (
          <DropCard key={d.slug} drop={d} index={i} lang={lang} />
        ))}
      </div>
    </section>
  );
}
