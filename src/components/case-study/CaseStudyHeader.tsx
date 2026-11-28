import type { DropMeta } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./CaseStudy.module.css";

const KIND: Record<DropMeta["kind"], string> = {
  "case-study": "CASE STUDY",
  "side-project": "SIDE PROJECT",
};

type Props = { drop: DropMeta; dict: Dictionary["caseStudy"] };

export function CaseStudyHeader({ drop, dict }: Props) {
  const links = [
    { href: drop.links?.repo, label: dict.repo },
    { href: drop.links?.demo, label: dict.demo },
  ].filter((l): l is { href: string; label: string } => !!l.href);

  return (
    <header className={s.head}>
      <p className={s.kind}>{KIND[drop.kind]}</p>
      <h1 className={s.title}>{drop.title}</h1>
      <p className={s.summary}>{drop.summary}</p>
      {drop.metric && (
        <p className={s.metric}>
          <b>{drop.metric.value}</b> {drop.metric.label}
        </p>
      )}
      {drop.stack && drop.stack.length > 0 && (
        <ul className={s.chips}>
          {drop.stack.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      {links.length > 0 && (
        <p className={s.links}>
          {links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" data-cursor="open">
              {l.label} ↗
            </a>
          ))}
        </p>
      )}
    </header>
  );
}
