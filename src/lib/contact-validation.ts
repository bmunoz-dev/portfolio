export type ContactInput = { name: string; email: string; message: string };
export type ContactField = keyof ContactInput;
export type ContactErrors = Partial<Record<ContactField, string>>;

const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;

/** Mirrors the API rules. Values of the result are error codes (the field names). */
export function validateContact({ name, email, message }: ContactInput): ContactErrors | null {
  const errors: ContactErrors = {};
  const n = name.trim().length;
  const m = message.trim().length;
  if (n < 2 || n > 100) errors.name = "name";
  if (!EMAIL.test(email.trim())) errors.email = "email";
  if (m < 10 || m > 2000) errors.message = "message";
  return Object.keys(errors).length ? errors : null;
}
