import type { Dictionary } from "@/i18n/get-dictionary";
import { MotionProvider } from "../MotionProvider";
import { Cursor } from "./Cursor";

export function SiteCursor({ dict }: { dict: Dictionary["cursor"] }) {
  return <MotionProvider><Cursor dict={dict} /></MotionProvider>;
}
