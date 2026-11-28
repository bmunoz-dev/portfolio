"use client";

import type { Dictionary } from "@/i18n/get-dictionary";
import { useSystemStatus } from "./StatusProvider";

export function StatusFoot({ labels }: { labels: Dictionary["statusFoot"] }) {
  const state = useSystemStatus();
  return (
    <span data-status-foot data-state={state} aria-live="polite">
      {labels[state]}
    </span>
  );
}
