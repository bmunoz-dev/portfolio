import type { ChangelogEntry } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ChangelogType } from "@/motion/changelog/ChangelogType";
import s from "./Changelog.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";

type Props = { entries: ChangelogEntry[]; dict: Dictionary };

export function Changelog({ entries, dict }: Props) {
  return (
    <section id="changelog" className={sectionClass} aria-labelledby="changelog-title" data-cursor="read">
      <SectionHeader id="changelog-title" num="02" title="CHANGELOG" />
      <ChangelogType className={s.list} data-changelog>
        {entries.map((e) => (
          <li key={`${e.version}-${e.company}`} className={s.entry} data-changelog-entry>
            <p className={s.version} data-changelog-version>
              {e.version}
            </p>
            <div className={s.body}>
              <p className={s.meta}>
                {e.company} · {e.period}
              </p>
              <p className={s.summary} data-changelog-summary>
                {e.summary}
              </p>
            </div>
            {e.impact && (
              <div className={s.impact} data-changelog-impact>
                <p className={s.impactLabel}>{dict.changelog.impact}</p>
                <p className={s.impactText}>{e.impact}</p>
              </div>
            )}
          </li>
        ))}
      </ChangelogType>
    </section>
  );
}
