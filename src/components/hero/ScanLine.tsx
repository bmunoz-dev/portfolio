import s from "./Hero.module.css";

export function ScanLine() {
  return <div className={s.scan} data-scanline aria-hidden="true" />;
}
