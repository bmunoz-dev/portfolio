import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./ContactForm.module.css";

export type Receipt = { name: string; email: string; at: Date };

const pad = (n: number) => String(n).padStart(2, "0");
const time = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const date = (d: Date) => `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`;

/**
 * What the terminal prints once a message is accepted: a sealed delivery receipt in the hero SPEC label's style
 * (light header, label/value rows, barcode) with an ENVIADO / SENT stamp. Times are the visitor's own clock.
 */
export function ContactReceipt({ receipt, labels }: { receipt: Receipt; labels: Dictionary["contact"]["receipt"] }) {
  const rows: [string, string, string?][] = [
    [labels.from, receipt.name],
    [labels.replyTo, receipt.email],
    [labels.date, `${date(receipt.at)} · ${time(receipt.at)}`],
    [labels.status, "202 ACCEPTED", s.receiptOk],
  ];
  return (
    <div className={s.receipt} data-contact-receipt>
      <p className={s.receiptHead}>
        <span>{labels.title}</span>
        <span>{time(receipt.at)}</span>
      </p>
      <dl className={s.receiptRows}>
        {rows.map(([k, v, cls]) => (
          <div key={k} className={s.receiptRow}>
            <dt>{k}</dt>
            <dd className={cls}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className={s.receiptCode} aria-hidden="true">
        <span className={s.receiptBars} />
        <span className={s.receiptSerial}>
          <span>BM®</span>
          <span>{labels.footer}</span>
        </span>
      </div>
      <span className={s.stamp} aria-hidden="true">
        {labels.stamp}
      </span>
    </div>
  );
}
