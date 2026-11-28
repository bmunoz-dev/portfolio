"use client";

import type { Dictionary } from "@/i18n/get-dictionary";
import s from "./StatusDot.module.css";
import { useSystemStatus } from "./StatusProvider";

export function StatusDot() {
  const state = useSystemStatus();
  return <span className={s.dot} data-status-dot data-state={state} aria-hidden="true" />;
}

export function StatusText({ labels }: { labels: Dictionary["status"] }) {
  const state = useSystemStatus();
  return <span data-status-text data-state={state}>{labels[state]}</span>;
}
