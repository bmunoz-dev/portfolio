import type { Profile } from "@/content/schemas";
import type { Dictionary } from "@/i18n/get-dictionary";
import { MedellinClock } from "@/components/layout/MedellinClock";
import { ContactForm } from "@/components/live/ContactForm";
import { linkLabel } from "@/lib/link-label";
import { ContactWord } from "./ContactWord";
import { CopyEmail } from "./CopyEmail";
import s from "./Contact.module.css";
import { sectionClass } from "./SectionHeader";

type Props = { profile: Profile; dict: Dictionary };

/**
 * 04 CONTACT as the "Sello": the word in outlined Anybody runs edge to edge as the title, and the form, a flat
 * cobalt block, is stamped over its lower right. The channels sit in a ruled card beside it; a strip of real data
 * closes the section. While a message goes out the word fills letter by letter (CSS reads the form's data-state).
 */
export function Contact({ profile, dict }: Props) {
  const c = dict.contact;
  // Readable text instead of raw URLs; email takes the whole top row, the others share the one below.
  const channels = [
    { key: c.email.toUpperCase(), href: `mailto:${profile.email}`, text: profile.email, cursor: "open", mark: "→", mail: true },
    { key: "LINKEDIN", href: profile.links.linkedin, text: linkLabel(profile.links.linkedin), cursor: "open", mark: "↗", external: true },
    { key: "GITHUB", href: profile.links.github, text: linkLabel(profile.links.github), cursor: "open", mark: "↗", external: true },
    { key: "CV", href: profile.cvUrl, text: c.downloadCv, cursor: "cv", mark: "↓", download: true },
  ];
  return (
    <section id="contact" className={`${sectionClass} ${s.contact}`} aria-labelledby="contact-title" data-cursor="write">
      <span className={`${s.axis} ${s.axisL}`} aria-hidden="true" />
      <span className={`${s.axis} ${s.axisM}`} aria-hidden="true" />
      <span className={`${s.axis} ${s.axisR}`} aria-hidden="true" />
      <ContactWord id="contact-title" num="04" word={dict.nav.contact} />
      <div className={s.body}>
        <div className={s.side}>
          <p className={s.intro}>{c.intro}</p>
          <ul className={s.card} data-contact-card>
            {channels.map((ch) => (
              <li key={ch.key} className={ch.mail ? `${s.cell} ${s.mailCell}` : s.cell}>
                <a
                  className={s.link}
                  href={ch.href}
                  data-cursor={ch.cursor}
                  data-dir={ch.download ? "down" : undefined}
                  download={ch.download || undefined}
                  target={ch.external ? "_blank" : undefined}
                  rel={ch.external ? "noopener noreferrer" : undefined}
                >
                  <span className={s.key}>
                    {ch.key}
                    <span className={s.mark} aria-hidden="true">
                      {ch.mark}
                    </span>
                  </span>
                  <span className={ch.mail ? `${s.value} ${s.mailValue}` : s.value} data-contact-value>
                    <span>{ch.text}</span>
                  </span>
                </a>
                {ch.mail && <CopyEmail email={profile.email} copy={c.copy} copied={c.copied} label={c.copyLabel} className={s.copy} />}
              </li>
            ))}
          </ul>
        </div>
        <div id="contact-form-slot" className={s.slot}>
          <ContactForm dict={dict} email={profile.email} />
        </div>
      </div>
      <p className={s.strip}>
        <span>{dict.nav.poster.place}</span>
        <span>
          {c.localTime} <MedellinClock />
        </span>
        <span>{c.replyNote}</span>
      </p>
    </section>
  );
}
