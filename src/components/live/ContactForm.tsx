"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ApiError, postContact } from "@/lib/api";
import { type ContactErrors, type ContactField, validateContact } from "@/lib/contact-validation";
import s from "./ContactForm.module.css";
import { ContactReceipt, type Receipt } from "./ContactReceipt";
import { useSystemStatus } from "./StatusProvider";

type FormState = "idle" | "sending" | "sent" | "error" | "rate-limited" | "unavailable";

const FIELDS: ContactField[] = ["name", "email", "message"];
/** Same ceiling as the API's validation (and lib/contact-validation). */
const MESSAGE_MAX = 2000;

function mapServerErrors(details: string[] | undefined): ContactErrors | null {
  if (!details) return null;
  const errors: ContactErrors = {};
  for (const msg of details) {
    const field = FIELDS.find((f) => msg.toLowerCase().startsWith(f));
    if (field) errors[field] = field;
  }
  return Object.keys(errors).length ? errors : null;
}

/** The board nailed over the message box while the API is down: the last word drops to its own line, hollow. */
function OffSign({ dict }: { dict: Dictionary }) {
  const c = dict.contact;
  const words = c.outOfService.split(" ");
  const last = words.pop();
  return (
    <span className={s.offSign} aria-hidden="true" data-off-sign>
      <span className={s.offHead}>
        <span>POST /contact</span>
        <span className={s.offState}>{dict.status.offline}</span>
      </span>
      <span className={s.offWord}>
        <span>{words.join(" ")}</span>
        <span className={s.offHollow}>{last}</span>
      </span>
      <span className={s.offNote}>{c.outOfServiceNote}</span>
      <span className={s.offTape} />
    </span>
  );
}

export function ContactForm({ dict, email }: { dict: Dictionary; email: string }) {
  const c = dict.contact;
  const status = useSystemStatus();
  const [state, setState] = useState<FormState>("idle");
  const [values, setValues] = useState({ name: "", email: "", message: "", website: "" });
  const [errors, setErrors] = useState<ContactErrors>({});
  // When the backend comes back (status → online/degraded), a latched "unavailable" clears; typed text stays.
  const [seenStatus, setSeenStatus] = useState(status);
  if (status !== seenStatus) {
    setSeenStatus(status);
    if ((status === "online" || status === "degraded") && state === "unavailable") setState("idle");
  }
  // What was sent, kept for the receipt after the fields are cleared.
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const againRef = useRef<HTMLButtonElement>(null);
  const focusNameNext = useRef(false);
  const sending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const unavailable = state === "unavailable" || (status === "offline" && state !== "sent");
  const disabled = unavailable || state === "sending";

  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>(`#cf-${FIELDS.find((f) => errors[f])}`)?.focus();
  }, [errors]);

  // The fields go away when the receipt prints: focus moves to "write another", and back to the name after it.
  useEffect(() => {
    if (state === "sent") againRef.current?.focus();
    else if (state === "idle" && focusNameNext.current) {
      focusNameNext.current = false;
      formRef.current?.querySelector<HTMLElement>("#cf-name")?.focus();
    }
  }, [state]);

  const writeAnother = () => {
    focusNameNext.current = true;
    setReceipt(null);
    setState("idle");
  };

  const set = (field: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (sending.current || disabled) return;
    const invalid = validateContact(values);
    setErrors(invalid ?? {});
    if (invalid) {
      setState("idle");
      return;
    }
    sending.current = true;
    setState("sending");
    try {
      await postContact({ name: values.name.trim(), email: values.email.trim(), message: values.message.trim(), website: values.website });
      setReceipt({ name: values.name.trim(), email: values.email.trim(), at: new Date() });
      setValues({ name: "", email: "", message: "", website: "" });
      setState("sent");
    } catch (err) {
      const code = err instanceof ApiError ? err.status : undefined;
      if (code === 400) {
        const server = mapServerErrors((err as ApiError).details);
        if (server) setErrors(server);
        setState("error");
      } else if (code === 429) setState("rate-limited");
      else if (code === 503 || code === "timeout" || code === "network" || code === "invalid") setState("unavailable");
      else setState("error");
    } finally {
      sending.current = false;
    }
  }

  const outcome =
    state === "sent" ? c.success : state === "error" ? c.error : state === "rate-limited" ? c.rateLimited : unavailable ? c.fallback : "";

  // Ctrl/⌘ + Enter sends from any field, like committing a message in a terminal editor.
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  // A labelled field: the label above, the input on a line below; its error prints under it.
  const field = (name: ContactField, label: string, input: React.ReactNode, over?: React.ReactNode) => (
    <div className={s.field} data-field={name}>
      <label htmlFor={`cf-${name}`} className={s.label}>
        {label}
      </label>
      {input}
      {over}
      {errors[name] && (
        <p id={`cf-${name}-err`} className={s.err}>
          {c.errors[name]}
        </p>
      )}
    </div>
  );
  const aria = (name: ContactField) => ({
    id: `cf-${name}`,
    name,
    value: values[name],
    onChange: set(name),
    disabled,
    "aria-invalid": errors[name] ? (true as const) : undefined,
    "aria-describedby": errors[name] ? `cf-${name}-err` : undefined,
    className: s.input,
  });

  return (
    <form
      ref={formRef}
      className={s.form}
      onSubmit={onSubmit}
      onKeyDown={onKeyDown}
      noValidate
      data-state={unavailable ? "unavailable" : state}
    >
      <p className={s.head} data-block-head aria-hidden="true">
        <span>{c.message} · POST /contact</span>
        <span className={s.api} data-api-state={status}>
          API · {dict.status[status]}
        </span>
      </p>
      <div className={s.body}>
        {state === "sent" && receipt ? (
          <div className={s.sent}>
            <ContactReceipt receipt={receipt} labels={c.receipt} />
            <button ref={againRef} type="button" className={s.again} onClick={writeAnother} data-cursor="open">
              {c.receipt.again}
            </button>
          </div>
        ) : (
          <>
            {field("name", c.name, <input type="text" autoComplete="name" {...aria("name")} />)}
            {field("email", c.email, <input type="email" autoComplete="email" {...aria("email")} />)}
            {field(
              "message",
              c.message,
              <textarea rows={3} placeholder={c.placeholder} {...aria("message")} />,
              // The sign is decoration: the fallback line below already says the same to a screen reader.
              unavailable && <OffSign dict={dict} />,
            )}
            <div className={s.hp} aria-hidden="true">
              <label htmlFor="cf-website">{c.honeypot}</label>
              <input id="cf-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} />
            </div>
            <div className={s.actions}>
              <button type="submit" className={s.send} disabled={disabled} data-cursor="send">
                {state === "sending" ? c.sending : c.send}
                <span className={s.arrow} aria-hidden="true">
                  →
                </span>
              </button>
              <span className={s.keys} aria-hidden="true">
                <kbd>Ctrl</kbd> + <kbd>Enter</kbd> {c.shortcut} · {values.message.length} / {MESSAGE_MAX}
              </span>
            </div>
          </>
        )}
        {/* On success the receipt says it visually; the live region still announces it. */}
        <p
          className={state === "sent" ? "visually-hidden" : s.outcome}
          role="status"
          aria-live="polite"
          data-outcome={state}
        >
          {outcome}
        </p>
        {unavailable && (
          <a className={s.mail} href={`mailto:${email}`}>
            {c.emailLink}
          </a>
        )}
      </div>
    </form>
  );
}
