import type { WorkScreen } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { CaseTabs } from "./CaseTabs";
import sc from "./WorkScreens.module.css";

type Props = { screens: WorkScreen[]; t: Dictionary["work"] };

/**
 * How a work area looks now: each screen drawn plainly, as a form of labelled fields, with numbered pins on the
 * fields that changed and, beside it, the note of each number. Several screens are tabs.
 */
export function WorkScreens({ screens, t }: Props) {
  const items = screens.map((screen) => ({
    title: screen.title,
    content: (
      <>
        <figure className={sc.mock} data-screen>
          <span className={sc.bar} aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div className={sc.sheet}>
            <span className={sc.heading}>{screen.heading}</span>
            {screen.sections.map((section) => (
              <div key={section.label} className={sc.section}>
                <span className={sc.sub}>{section.label}</span>
                <dl className={sc.fields}>
                  {section.fields.map((field) => (
                      <div key={field.label} className={sc.field}>
                        <dt>{field.label}</dt>
                        <dd>
                          <span className={sc.value} data-kind={field.kind}>
                            {field.value}
                            {field.kind === "select" && <span aria-hidden="true">▾</span>}
                          </span>
                          {field.pin && (
                            <span className={sc.pin} data-pin={field.pin}>
                              <span className="visually-hidden">{t.note} </span>
                              {field.pin}
                            </span>
                          )}
                        </dd>
                      </div>
                    ))}
                </dl>
              </div>
            ))}
          </div>
        </figure>
        <ol className={sc.notes} data-notes>
          {screen.notes.map((note, i) => (
            <li key={note.title}>
              <span className={sc.num} aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <span className={sc.title}>{note.title}</span>
                <span className={sc.text}>{note.text}</span>
              </span>
            </li>
          ))}
        </ol>
      </>
    ),
  }));
  return <CaseTabs label={t.screens} items={items} panelClassName={sc.screen} name="screens" />;
}
