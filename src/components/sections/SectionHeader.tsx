import s from "./SectionHeader.module.css";

type Props = { id: string; num: string; title: string };

/** `01 DROPS`-style heading; `id` is what the section's aria-labelledby points at. */
export function SectionHeader({ id, num, title }: Props) {
  return (
    <h2 id={id} className={s.title}>
      <span className={s.num}>{num}</span> {title}
    </h2>
  );
}

export const sectionClass = s.section;
