import { describe, expect, it } from "vitest";
import { validateContact } from "./contact-validation";

const ok = { name: "Ada", email: "ada@example.com", message: "Hola, me interesa tu perfil" };

describe("validateContact", () => {
  it("accepts valid input", () => expect(validateContact(ok)).toBeNull());

  it("flags all three invalid fields", () =>
    expect(Object.keys(validateContact({ name: "A", email: "x", message: "short" })!)).toEqual(["name", "email", "message"]));

  it("trims before measuring", () => {
    expect(validateContact({ ...ok, name: " A " })).toHaveProperty("name");
    expect(validateContact({ ...ok, message: "         x" })).toHaveProperty("message");
  });

  it("enforces upper bounds", () => {
    expect(validateContact({ ...ok, name: "a".repeat(101) })).toHaveProperty("name");
    expect(validateContact({ ...ok, name: "a".repeat(100) })).toBeNull();
    expect(validateContact({ ...ok, message: "a".repeat(2001) })).toHaveProperty("message");
    expect(validateContact({ ...ok, message: "a".repeat(2000) })).toBeNull();
  });

  it("rejects malformed emails", () => {
    for (const email of ["a@b", "a b@c.de", "@c.de", "a@.de"]) expect(validateContact({ ...ok, email })).toHaveProperty("email");
  });
});
