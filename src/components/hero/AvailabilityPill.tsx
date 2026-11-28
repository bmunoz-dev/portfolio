import s from "./Hero.module.css";

export function AvailabilityPill({ text }: { text: string }) {
  return <span className={s.pill}>{text}</span>;
}
