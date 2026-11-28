"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { getStatus, type SystemStatus } from "@/lib/api";
import { type StatusView, toStatusView } from "@/lib/status-view";

const POLL_MS = 60_000;
/** The API scales to zero: a cold start answers in ~5–10 s, so retry soon after a failure before slowing down. */
const BACKOFF_MS = [3_000, 6_000, 12_000];

const StatusContext = createContext<StatusView>("checking");

export function StatusProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    // Bumped on every start/stop/unmount, so a response that lands after a pause never schedules a poll.
    let run = 0;

    const schedule = (ms: number, id: number) => {
      if (id === run) timer = setTimeout(() => poll(id), ms);
    };
    const poll = (id: number) => {
      getStatus().then(
        (s) => {
          if (id !== run) return;
          failures = 0;
          setStatus(s);
          setError(false);
          schedule(POLL_MS, id);
        },
        () => {
          if (id !== run) return;
          setError(true);
          schedule(BACKOFF_MS[failures++] ?? POLL_MS, id);
        },
      );
    };
    const stop = () => {
      run++;
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const start = () => {
      stop();
      poll(run);
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return <StatusContext value={toStatusView(status, error)}>{children}</StatusContext>;
}

export function useSystemStatus(): StatusView {
  return useContext(StatusContext);
}
