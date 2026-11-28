import type { Dictionary } from "@/i18n/get-dictionary";
import { apiUrl } from "@/lib/env";
import s from "./Footer.module.css";

export function Footer({ dict }: { dict: Dictionary }) {
  return (
    <footer className={s.footer}>
      <span>© {new Date().getUTCFullYear()} BM® STUDIO</span>
      <a className={s.api} href={`${apiUrl()}/docs`} data-cursor="open">
        <span>{dict.footer.apiDocs}</span>
        <span className={s.code}>API · /docs</span>
      </a>
      <span aria-hidden="true">END.</span>
    </footer>
  );
}
