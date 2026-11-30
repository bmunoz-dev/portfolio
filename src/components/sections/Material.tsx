import type { StackGroup, StackUsage } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./Material.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";

type Props = { groups: StackGroup[]; dict: Dictionary };

/** Column order: real-world development first, then own projects, then training. */
const USAGES = ["work", "projects", "studies"] as const satisfies readonly StackUsage[];

const MARK: Record<StackUsage, string> = { work: s.markWork, projects: s.markProjects, studies: s.markStudies };

/**
 * A matrix: one row per technology, one column per place it was used. On wide screens it reads as two tables side
 * by side; on phones each row folds into the name, its context and the places it was used, as labelled marks.
 */
export function Material({ groups, dict }: Props) {
  const t = dict.material;
  const half = Math.ceil(groups.length / 2);
  const tables = [groups.slice(0, half), groups.slice(half)].filter((g) => g.length > 0);

  return (
    <section id="material" className={sectionClass} aria-labelledby="material-title" data-cursor="explore">
      <SectionHeader id="material-title" num="03" title="MATERIAL" />
      <div className={s.grid}>
        {tables.map((part, n) => (
          <table key={n} className={s.table}>
            <thead>
              <tr>
                <th scope="col" className={s.techHead}>
                  {t.technology}
                </th>
                {USAGES.map((u) => (
                  <th key={u} scope="col" className={u === "work" ? `${s.colHead} ${s.colWork}` : s.colHead}>
                    <span className={s.colTitle}>{t.usedIn[u]}</span>
                    <span className={s.colNote}>{t.usedInNote[u]}</span>
                  </th>
                ))}
              </tr>
            </thead>
            {part.map((g) => (
              <tbody key={g.category} data-material-group>
                <tr className={s.groupRow}>
                  <th scope="colgroup" colSpan={USAGES.length + 1}>
                    {t[g.category]}
                  </th>
                </tr>
                {g.items.map((i) => (
                  <tr key={i.name} className={s.row} data-material-item>
                    <th scope="row" className={s.tech}>
                      <span className={s.name}>{i.name}</span>
                      <span className={s.context}>{i.context}</span>
                    </th>
                    {USAGES.map((u) => {
                      const on = i.usedIn.includes(u);
                      return (
                        <td
                          key={u}
                          className={`${s.cell} ${u === "work" ? s.cellWork : ""} ${on ? s.on : s.off}`}
                          data-material-usage={on ? u : undefined}
                        >
                          {on ? (
                            <>
                              <span className={`${s.mark} ${MARK[u]}`} aria-hidden="true" />
                              {/* Visible on phones, where there is no column header to read it from. */}
                              <span className={s.cellLabel}>{t.usedIn[u]}</span>
                            </>
                          ) : (
                            <>
                              <span className={s.dash} aria-hidden="true" />
                              <span className="visually-hidden">{t.notUsed}</span>
                            </>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        ))}
      </div>
    </section>
  );
}
