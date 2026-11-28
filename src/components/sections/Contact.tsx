import type { Profile } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ContactForm } from "@/components/live/ContactForm";
import s from "./Contact.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";

type Props = { profile: Profile; dict: Dictionary };

export function Contact({ profile, dict }: Props) {
  const rows = [
    { key: "EMAIL", href: `mailto:${profile.email}`, text: profile.email, cursor: "open" },
    { key: "LINKEDIN", href: profile.links.linkedin, text: profile.links.linkedin.replace(/^https?:\/\/(www\.)?/, ""), cursor: "open" },
    { key: "GITHUB", href: profile.links.github, text: profile.links.github.replace(/^https?:\/\//, ""), cursor: "open" },
    { key: "CV", href: profile.cvUrl, text: "CV.PDF ↓", cursor: "cv" },
  ];
  return (
    <section id="contact" className={sectionClass} aria-labelledby="contact-title">
      <SectionHeader id="contact-title" num="05" title="CONTACT" />
      <div className={s.layout}>
        <div>
          <h3 className={s.lead}>{dict.contact.title}</h3>
          <p className={s.intro}>{dict.contact.intro}</p>
          <div className={s.card}>
            <p className={s.head}>
              <span>CONTACT</span>
              <i aria-hidden="true">●</i>
            </p>
            <dl className={s.rows}>
              {rows.map((r) => (
                <div key={r.key} className={s.row}>
                  <dt>{r.key}</dt>
                  <dd>
                    <a href={r.href} data-cursor={r.cursor} download={r.cursor === "cv" || undefined}>
                      {r.text}
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
        <div id="contact-form-slot" className={s.slot}>
          <ContactForm dict={dict} email={profile.email} />
        </div>
      </div>
    </section>
  );
}
