import type { StackGroup } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./Material.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";

type Props = { groups: StackGroup[]; dict: Dictionary };

export function Material({ groups, dict }: Props) {
  return (
    <section id="material" className={sectionClass} aria-labelledby="material-title">
      <SectionHeader id="material-title" num="03" title="MATERIAL" />
      <div className={s.grid}>
        {groups.map((g) => (
          <div key={g.category} className={s.group}>
            <h3 className={s.head}>{dict.material[g.category]}</h3>
            <ul className={s.items}>
              {g.items.map((i) => (
                <li key={i.name}>
                  <span className={s.name}>{i.name}</span>
                  <span className={s.context}>{i.context}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
