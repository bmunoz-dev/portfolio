import { fill } from "@/components/sections/workGroup";
import type { WorkFlow } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { CaseTabs } from "./CaseTabs";
import f from "./WorkFlows.module.css";

type Props = { flows: WorkFlow[]; t: Dictionary["work"] };

/**
 * How a work area works now: each walkthrough reads down a numbered line of steps, with the steps this work added
 * marked "new" and, after them, what happens when it does not go ahead. Several walkthroughs make an index beside it.
 */
export function WorkFlows({ flows, t }: Props) {
  const items = flows.map((flow) => ({
    title: flow.title,
    content: (
      <>
        <ol className={f.steps}>
          {flow.steps.map((step, j) => (
            <li key={step.title} className={f.step} data-new={step.new ? true : undefined}>
              <span className={f.n}>
                <span className="visually-hidden">{fill(t.step, { n: j + 1 })}</span>
                <span aria-hidden="true">{String(j + 1).padStart(2, "0")}</span>
              </span>
              <span className={f.title}>
                {step.title}
                {step.new && <span className={f.badge}>{t.new}</span>}
              </span>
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
  return <CaseTabs label={t.flows} items={items} panelClassName={f.flow} name="flows" layout="index" />;
}
