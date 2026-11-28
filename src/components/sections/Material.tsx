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
          <div key={g.category} className={s.group} data-material-group>
            <h3 className={s.head}>
              <span>{dict.material[g.category]}</span>
              <span className={s.count} aria-hidden="true">
                {String(g.items.length).padStart(2, "0")}
              </span>
            </h3>
            <ul className={s.items}>
              {g.items.map((i) => (
                <li key={i.name} className={s.item}>
                  <span className={s.text}>
                    <span className={s.name}>{i.name}</span>
                    <span className={s.context}>{i.context}</span>
                  </span>
                  <span className={s.years} data-material-years>
                    {i.years} {i.years === 1 ? dict.material.year : dict.material.years}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
