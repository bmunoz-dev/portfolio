import type { Profile } from "@/content/schemas";
import { Barcode } from "./Barcode";
import s from "./Hero.module.css";

type Props = { spec: Profile["spec"]; displayName: string };

/** Garment-tag style spec sheet. Row keys are brand labels, identical in every locale. */
export function SpecLabel({ spec, displayName }: Props) {
  const rows: [string, string][] = [
    ["MODEL", spec.model],
    ["ROLE", spec.role],
    ["COLLECTION", spec.collection],
    ["MATERIAL", spec.material],
  ];
  return (
    <div className={s.label} data-spec-label>
      <p className={s.labelHead}>
        <span>SPEC</span>
        <i aria-hidden="true">●</i>
      </p>
      <dl className={s.labelRows}>
        {rows.map(([k, v]) => (
          <div key={k} className={s.labelRow}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      <Barcode />
      <p className={s.serial}>
        <span>BM®</span>
        <span>{displayName}</span>
      </p>
    </div>
  );
}
