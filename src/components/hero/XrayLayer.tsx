import { useMemo, type Ref } from "react";
import { highlightXray } from "@/lib/xray-highlight";
import s from "./Hero.module.css";

type Props = {
  lines: [string, string];
  /** The real code behind the active route. */
  code: string;
  /** The body of the active route's response (or its local copy). */
  data: Record<string, unknown>;
  ref?: Ref<HTMLDivElement>;
};

/** One line of the headline copy, letter boxes like the real one so the outlines land on its glyphs. */
function Line({ text }: { text: string }) {
  return (
    <span className={`${s.line} ${s.xline}`}>
      {[...text].map((c, i) => (
        <span key={i} className={s.xchar}>
          {c === " " ? "\u00a0" : c}
        </span>
      ))}
    </span>
  );
}

/**
 * What the wand's light reveals under the headline: the same headline as a lavender wireframe with dashed guide
 * lines, a fine purple grid, and behind them the route's code and response body. Decorative only: hidden from
 * assistive tech and inert. Its mask is a circle read from `--lumos-x`, `--lumos-y` and `--lumos-r` (LumosWand);
 * until those are set nothing shows. While the pinned hero descends, the scroll pin moves the code
 * (`data-xray-code`) and the outlined headline (`data-xray-head`).
 */
export function XrayLayer({ lines, code, data, ref }: Props) {
  const parts = useMemo(() => highlightXray(`${code.trimEnd()}\n\n${JSON.stringify(data, null, 2)}`), [code, data]);

  return (
    <div ref={ref} className={s.xray} aria-hidden="true" inert>
      <pre className={s.xcode} data-xray-code>
        {parts.map((p, i) =>
          p.tone === "plain" ? (
            p.text
          ) : (
            <span key={i} className={p.tone === "keyword" ? s.xkey : s.xval}>
              {p.text}
            </span>
          ),
        )}
      </pre>
      <div className={s.xtitle}>
        <div className={`${s.headline} ${s.xhead}`} data-xray-head>
          <Line key={`1:${lines[0]}`} text={lines[0]} />
          <Line key={`2:${lines[1]}`} text={lines[1]} />
        </div>
      </div>
    </div>
  );
}
