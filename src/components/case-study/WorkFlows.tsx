import type { CSSProperties } from "react";
import { fill } from "@/components/sections/workGroup";
import type { WorkFlow } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { CaseTabs } from "./CaseTabs";
import f from "./WorkFlows.module.css";

type Props = { flows: WorkFlow[]; t: Dictionary["work"] };

/**
 * How a work area works now: each walkthrough is a row of steps, with the steps this work added marked "new" and,
 * under them, what happens when it does not go ahead. Several walkthroughs are tabs.
 */
export function WorkFlows({ flows, t }: Props) {
  const items = flows.map((flow) => ({
    title: flow.title,
    content: (
      <>
        <ol className={f.steps} style={{ "--n": flow.steps.length } as CSSProperties}>
          {flow.steps.map((step, j) => (
            <li key={step.title} className={f.step} data-new={step.new ? true : undefined}>
              <span className={f.dot} aria-hidden="true" />
              <span className={f.k}>
                {fill(t.step, { n: j + 1 })}
                {step.new && <span className={f.badge}>{t.new}</span>}
              </span>
              <span className={f.title}>{step.title}</span>
              <span className={f.text}>{step.text}</span>
            </li>
          ))}
        </ol>
        {flow.branch && (
          <div className={f.branch} data-branch>
            <span className={f.k}>{flow.branch.when}</span>
            <span className={f.text}>{flow.branch.text}</span>
          </div>
        )}
      </>
    ),
  }));
  return <CaseTabs label={t.flows} items={items} panelClassName={f.flow} name="flows" />;
}
