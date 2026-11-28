"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getStatus, type SystemStatus } from "@/lib/api";
import { type StatusView, toStatusView } from "@/lib/status-view";

const POLL_MS = 60_000;

const StatusContext = createContext<StatusView>("checking");

export function StatusProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setInterval> | undefined;

    const poll = () => {
      getStatus().then(
        (s) => {
          if (!alive) return;
          setStatus(s);
          setError(false);
        },
        () => {
          if (alive) setError(true);
        },
      );
    };
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      stop();
      poll();
      timer = setInterval(poll, POLL_MS);
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      alive = false;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <StatusContext value={toStatusView(status, error)}>{children}</StatusContext>;
}

export function useSystemStatus(): StatusView {
  return useContext(StatusContext);
}
