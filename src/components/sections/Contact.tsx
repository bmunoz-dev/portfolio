import type { Profile } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ContactForm } from "@/components/live/ContactForm";
import { linkLabel } from "@/lib/link-label";
import { CopyEmail } from "./CopyEmail";
import s from "./Contact.module.css";
import { SectionHeader, sectionClass } from "./SectionHeader";

type Props = { profile: Profile; dict: Dictionary };

export function Contact({ profile, dict }: Props) {
  const c = dict.contact;
  // Readable text instead of raw URLs; a typed tile per row (no drawn look-alikes of brand logos).
  const rows = [
    { key: "EMAIL", tile: "@", href: `mailto:${profile.email}`, text: profile.email, cursor: "open", mark: "→" },
    { key: "LINKEDIN", tile: "in", href: profile.links.linkedin, text: linkLabel(profile.links.linkedin), cursor: "open", mark: "↗", external: true },
    { key: "GITHUB", tile: "GH", href: profile.links.github, text: linkLabel(profile.links.github), cursor: "open", mark: "↗", external: true },
    { key: "CV", tile: "CV", href: profile.cvUrl, text: c.downloadCv, cursor: "cv", mark: "↓", download: true },
  ];
  return (
    <section id="contact" className={sectionClass} aria-labelledby="contact-title" data-cursor="write">
      <SectionHeader id="contact-title" num="05" title="CONTACT" />
      <div className={s.layout}>
        <div>
          <h3 className={s.lead}>{dict.contact.title}</h3>
          <p className={s.intro}>{dict.contact.intro}</p>
          <div className={s.card} data-contact-card>
            <p className={s.head}>
              <span>CONTACT</span>
              <i aria-hidden="true">●</i>
            </p>
            <ul className={s.rows}>
              {rows.map((r) => (
                <li key={r.key} className={s.row}>
                  <span className={s.tile} aria-hidden="true">
                    {r.tile}
                  </span>
                  <span className={s.key}>{r.key}</span>
                  <a
                    className={s.value}
                    href={r.href}
                    data-cursor={r.cursor}
                    download={r.download || undefined}
                    target={r.external ? "_blank" : undefined}
                    rel={r.external ? "noopener noreferrer" : undefined}
                  >
                    <span>{r.text}</span>
                    {r.key !== "EMAIL" && (
                      <span className={s.mark} aria-hidden="true">
                        {r.mark}
                      </span>
                    )}
                  </a>
                  {r.key === "EMAIL" && (
                    <CopyEmail email={profile.email} copy={c.copy} copied={c.copied} label={c.copyLabel} className={s.copy} />
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div id="contact-form-slot" className={s.slot}>
          <ContactForm dict={dict} email={profile.email} />
        </div>
      </div>
    </section>
  );
}
