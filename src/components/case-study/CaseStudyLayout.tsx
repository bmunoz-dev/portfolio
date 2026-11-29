import type { Dictionary } from "@/i18n/get-dictionary";
import type { TocItem } from "@/lib/toc";
import s from "./CaseStudy.module.css";
import { Toc } from "./Toc";

type Props = { dict: Dictionary; header: React.ReactNode; toc: TocItem[]; children: React.ReactNode };

/** Header (intro + spec card) on top; below it a sticky table of contents beside the MDX body. Nav and footer come from the layout. */
export function CaseStudyLayout({ dict, header, toc, children }: Props) {
  return (
    <main id="main" className={s.main}>
      {header}
      <div className={s.layout}>
        {toc.length > 0 && <Toc items={toc} label={dict.caseStudy.toc} />}
        <div className={s.body}>{children}</div>
      </div>
    </main>
  );
}
