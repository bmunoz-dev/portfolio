"use client";

import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import s from "./NotFound.module.css";

const subscribe = () => () => {};
/** Stands in for the path and the time in the server HTML; filled in right after hydration. */
const PENDING = "…";

type Props = { message: string; label: string };

/**
 * The 404 as the author's API would answer it: a curl prompt, the status line and a pretty-printed JSON body in
 * the API's error shape. The path and the timestamp only exist in the browser, so the server (and hydration)
 * render a stable placeholder and React fills them in right after.
 */
export function NotFoundTerminal({ message, label }: Props) {
  const pathname = usePathname();
  // One timestamp per mount: read lazily on the client, never on the server.
  const [clock] = useState(() => {
    let stamp: string | null = null;
    return () => (stamp ??= new Date().toISOString());
  });
  const timestamp = useSyncExternalStore(subscribe, clock, () => PENDING);
  const mounted = timestamp !== PENDING;
  const path = mounted ? pathname : PENDING;

  const body: [string, string | number][] = [
    ["statusCode", 404],
    ["error", "Not Found"],
    ["message", message],
    ["path", path],
    ["timestamp", timestamp],
  ];

  return (
    <figure className={s.terminal} data-error-card>
      <figcaption className="visually-hidden">{label}</figcaption>
      <p className={s.prompt}>
        visitor@portfolio:~$ curl -i <span className={s.str}>{path}</span>
      </p>
      <p className={s.status}>
        HTTP/1.1 <span className={s.num}>404 Not Found</span>
      </p>
      <p className={s.header}>content-type: application/json</p>
      <pre className={s.json} data-error-json>
        {"{\n"}
        {body.map(([key, value], i) => (
          <span key={key}>
            {"  "}
            <span className={s.key}>{JSON.stringify(key)}</span>
            {": "}
            <span className={typeof value === "number" ? s.num : s.str}>{JSON.stringify(value)}</span>
            {i < body.length - 1 ? ",\n" : "\n"}
          </span>
        ))}
        {"}"}
      </pre>
    </figure>
  );
}
