import type { StackGroup, StackItem, StackUsage } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./Material.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";
import { Tape } from "./Tape";
import { TechIcon, TechIconSprite } from "./TechIcon";

type Props = { groups: StackGroup[]; dict: Dictionary };

/** Mark order: real-world development first, then own projects, then training. */
const USAGES = ["work", "projects", "studies"] as const satisfies readonly StackUsage[];

/**
 * Hidden copies after the real list. The animation and a drag can each shift the track (1 + 3 lists) by up to one
 * list, so half of it is always left to cover the screen: two lists of six tiles outrun any viewport.
 */
const COPIES = [1, 2, 3];

const MARK: Record<StackUsage, string> = { work: s.markWork, projects: s.markProjects, studies: s.markStudies };

/**
 * Two tapes of logo tiles, each under its own subtitle, that run on their own (the first to the left, the second to
 * the right) and can be dragged with the mouse. Each tape lists its tiles four times so the loop has no seam; the
 * copies are hidden from assistive tech and from focus, and with reduced motion they disappear and the real list
 * wraps into a still grid.
 */
export function Material({ groups, dict }: Props) {
  const t = dict.material;
  const half = Math.ceil(groups.length / 2);
  const tapes = [groups.slice(0, half), groups.slice(half)].filter((g) => g.length > 0);

  return (
    <section
      id="material"
      className={sectionClass}
      aria-labelledby="material-title"
      data-cursor="explore"
    >
      <SectionHeader id="material-title" num="02" title="MATERIAL" />
      <TechIconSprite names={groups.flatMap((g) => g.items.map((i) => i.name))} />
      <div className={s.tapes}>
        {tapes.map((part, n) => {
          const tiles = part.flatMap((g) => g.items.map((item) => ({ item, category: t[g.category] })));
          const label = part.map((g) => t[g.category]).join(" · ");
          return (
            <div key={n} className={s.block}>
              <h3 className={s.subtitle}>{label}</h3>
              <Tape direction={n % 2 === 0 ? "left" : "right"}>
                <div className={s.track} data-material-track>
                  <ul className={s.list} aria-label={label}>
                    {tiles.map(({ item, category }) => (
                      <Tile key={item.name} item={item} category={category} usedIn={t.usedIn} live />
                    ))}
                  </ul>
                  {COPIES.map((c) => (
                    <ul key={c} className={`${s.list} ${s.copy}`} aria-hidden="true" inert>
                      {tiles.map(({ item, category }) => (
                        <Tile key={item.name} item={item} category={category} usedIn={t.usedIn} />
                      ))}
                    </ul>
                  ))}
                </div>
              </Tape>
            </div>
          );
        })}
      </div>
    </section>
  );
}

type TileProps = { item: StackItem; category: string; usedIn: Record<StackUsage, string>; live?: boolean };

function Tile({ item, category, usedIn, live }: TileProps) {
  return (
    <li className={s.tile} data-material-item={live ? "" : undefined}>
      <span className={s.category}>{category}</span>
      <TechIcon name={item.name} className={s.icon} />
      <span className={s.name}>{item.name}</span>
      <span className={s.marks}>
        {USAGES.filter((u) => item.usedIn.includes(u)).map((u) => (
          <span key={u} className={s.usage} data-material-usage={live ? u : undefined}>
            <span className={`${s.mark} ${MARK[u]}`} aria-hidden="true" />
            {usedIn[u]}
          </span>
        ))}
      </span>
    </li>
  );
}
