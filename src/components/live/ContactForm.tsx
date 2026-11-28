"use client";

import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n/get-dictionary";
import { ApiError, postContact } from "@/lib/api";
import { type ContactErrors, type ContactField, validateContact } from "@/lib/contact-validation";
import s from "./ContactForm.module.css";
import { useSystemStatus } from "./StatusProvider";

type FormState = "idle" | "sending" | "sent" | "error" | "rate-limited" | "unavailable";

const FIELDS: ContactField[] = ["name", "email", "message"];

function mapServerErrors(details: string[] | undefined): ContactErrors | null {
  if (!details) return null;
  const errors: ContactErrors = {};
  for (const msg of details) {
    const field = FIELDS.find((f) => msg.toLowerCase().startsWith(f));
    if (field) errors[field] = field;
  }
  return Object.keys(errors).length ? errors : null;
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
  const sending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  const unavailable = state === "unavailable" || (status === "offline" && state !== "sent");
  const disabled = unavailable || state === "sending";

  useEffect(() => {
    if (Object.keys(errors).length) formRef.current?.querySelector<HTMLElement>(`#cf-${FIELDS.find((f) => errors[f])}`)?.focus();
  }, [errors]);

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

  const field = (name: ContactField, label: string, input: React.ReactNode) => (
    <div className={s.field}>
      <label htmlFor={`cf-${name}`}>{label}</label>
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
    <form ref={formRef} className={s.form} onSubmit={onSubmit} noValidate data-state={unavailable ? "unavailable" : state}>
      <p className={s.prompt} aria-hidden="true">
        {c.prompt}
      </p>
      {field("name", c.name, <input type="text" autoComplete="name" {...aria("name")} />)}
      {field("email", c.email, <input type="email" autoComplete="email" {...aria("email")} />)}
      {field("message", c.message, <textarea rows={5} {...aria("message")} />)}
      <div className={s.hp} aria-hidden="true">
        <label htmlFor="cf-website">{c.honeypot}</label>
        <input id="cf-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} />
      </div>
      <button type="submit" className={s.send} disabled={disabled} data-cursor="open">
        {state === "sending" ? c.sending : c.send}
      </button>
      <p className={s.outcome} role="status" aria-live="polite" data-outcome={state}>
        {outcome}
      </p>
      {unavailable && (
        <a className={s.mail} href={`mailto:${email}`}>
          {c.emailLink}
        </a>
      )}
    </form>
  );
}
