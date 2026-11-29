"use client";

import { useEffect, useRef, useState } from "react";

type Props = { email: string; copy: string; copied: string; label: string; className?: string };

/** Copies the email address; many recruiters prefer pasting it over opening a mail client. */
export function CopyEmail({ email, copy, copied, label, className }: Props) {
  const [done, setDone] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const onClick = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      return; // No clipboard access (insecure context, denied): the mailto link next to it still works.
    }
    setDone(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setDone(false), 2000);
  };

  return (
    <button type="button" className={className} onClick={onClick} aria-label={label} data-cursor="open">
      <span aria-live="polite">{done ? copied : copy}</span>
    </button>
  );
}
