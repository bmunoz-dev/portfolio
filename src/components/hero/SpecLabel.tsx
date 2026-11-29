import type { Profile } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { Barcode } from "./Barcode";
import s from "./Hero.module.css";

type Props = { spec: Profile["spec"]; displayName: string; labels: Dictionary["spec"] };

/** Garment-tag style spec sheet. Row keys come from the dictionary, values from the profile. */
export function SpecLabel({ spec, displayName, labels }: Props) {
  const rows: [string, string][] = [
    [labels.model, spec.model],
    [labels.role, spec.role],
    [labels.collection, spec.collection],
    [labels.material, spec.material],
  ];
  return (
    <div className={s.label} data-spec-label>
      <p className={s.labelHead}>
        <span>{labels.title}</span>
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
