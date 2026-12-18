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

export function ContactForm({ dict, email, fullName }: { dict: Dictionary; email: string; fullName: string }) {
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
  const mailRef = useRef<HTMLAnchorElement>(null);
  const focusMailNext = useRef(false);
  const focusNameNext = useRef(false);
  const sending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const unavailable = state === "unavailable" || (status === "offline" && state !== "sent");
  const disabled = unavailable || state === "sending";

  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>(`#cf-${FIELDS.find((f) => errors[f])}`)?.focus();
  }, [errors]);

  // Keep keyboard focus in the form as an attempted send changes what it contains.
  useEffect(() => {
    if (unavailable && focusMailNext.current) {
      focusMailNext.current = false;
      mailRef.current?.focus();
    } else if (state === "sent") {
      againRef.current?.focus();
    } else if (!unavailable && state === "idle" && focusNameNext.current) {
      focusNameNext.current = false;
      formRef.current?.querySelector<HTMLElement>("#cf-name")?.focus();
    }
  }, [state, unavailable]);

  const writeAnother = () => {
    focusNameNext.current = true;
    setReceipt(null);
    setState("idle");
  };

  const set = (field: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [field]: e.target.value }));

  async function onSubmit(e: React.SubmitEvent<HTMLFormElement>) {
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
      else if (code === 503 || code === "timeout" || code === "network" || code === "invalid") {
        const active = document.activeElement;
        focusMailNext.current = active === document.body || Boolean(formRef.current?.contains(active));
        setState("unavailable");
      } else setState("error");
    } finally {
      sending.current = false;
    }
  }

  const outcome =
    unavailable ? c.fallback : state === "sent" ? c.success : state === "error" ? c.error : state === "rate-limited" ? c.rateLimited : "";

  // Ctrl/⌘ + Enter sends from any field, like committing a message in a terminal editor.
  const onKeyDown = (e: React.KeyboardEvent<HTMLFormElement>) => {
    if (!disabled && e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  // A labelled field: the label above, the input on a line below; its error prints under it.
  const field = (name: ContactField, label: string, input: React.ReactNode) => (
    <div className={s.field} data-field={name}>
      <label htmlFor={`cf-${name}`} className={s.label}>
        {label}
      </label>
      {input}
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
      className={unavailable ? `${s.form} ${s.closure}` : s.form}
      onSubmit={onSubmit}
      onKeyDown={onKeyDown}
      noValidate
      data-state={unavailable ? "unavailable" : state}
    >
      <p className={s.head} data-block-head aria-hidden="true">
        <span>{unavailable ? "POST /contact" : `${c.message} · POST /contact`}</span>
        <span className={unavailable ? s.byline : s.api} data-api-state={status}>
          {unavailable ? fullName : `API · ${dict.status[status]}`}
        </span>
      </p>
      <div className={unavailable ? s.plateBody : s.body}>
        {unavailable ? (
          <>
            <h3 className={s.plateTitle}>
              <span>{c.outOfService.lead}</span>{" "}
              <span>{c.outOfService.emphasis}</span>
            </h3>
            <p className={s.plateNote}>{c.outOfService.note}</p>
          </>
        ) : state === "sent" && receipt ? (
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
            {field("message", c.message, <textarea rows={3} placeholder={c.placeholder} {...aria("message")} />)}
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
        {/* Keep the status mounted so the plate and the receipt are announced when they appear. */}
        <p
          className={unavailable || state === "sent" || !outcome ? "visually-hidden" : s.outcome}
          role="status"
          aria-live="polite"
          data-outcome={unavailable ? "unavailable" : state}
        >
          {outcome}
        </p>
      </div>
      {unavailable && (
        <a ref={mailRef} className={s.plateAction} href={`mailto:${email}`} data-cursor="open">
          {c.outOfService.action}
          <span className={s.arrow} aria-hidden="true">↗</span>
        </a>
      )}
    </form>
  );
}
