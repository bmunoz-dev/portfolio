import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import en from "@/i18n/dictionaries/en.json";

const postContact = vi.fn();
let status = "online";

vi.mock("@/lib/api", async (orig) => ({ ...(await orig<typeof import("@/lib/api")>()), postContact: (b: unknown) => postContact(b) }));
vi.mock("./StatusProvider", () => ({ useSystemStatus: () => status }));

import { ApiError } from "@/lib/api";
import { ContactForm } from "./ContactForm";

const dict = en;
const formProps = { dict, email: "me@example.com", fullName: "Bayrol Muñoz" };
const renderForm = () => render(<ContactForm {...formProps} />);

const type = (label: string, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
function fillValid() {
  type(dict.contact.name, "Ada Lovelace");
  type(dict.contact.email, "ada@example.com");
  type(dict.contact.message, "Hola, me interesa tu perfil");
}
const submit = () => fireEvent.click(screen.getByRole("button", { name: dict.contact.send }));

beforeEach(() => {
  postContact.mockReset();
  status = "online";
});

describe("ContactForm", () => {
  it("shows field errors without calling the API", async () => {
    renderForm();
    submit();
    expect(postContact).not.toHaveBeenCalled();
    const name = screen.getByLabelText(dict.contact.name);
    expect(name).toHaveAttribute("aria-invalid", "true");
    expect(name).toHaveFocus();
    expect(screen.getByLabelText(dict.contact.email)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(dict.contact.errors.name)).toBeInTheDocument();
  });

  it("shows rate-limited copy on 429 and keeps the typed text", async () => {
    postContact.mockRejectedValue(new ApiError(429));
    renderForm();
    fillValid();
    submit();
    expect(await screen.findByText(dict.contact.rateLimited)).toBeInTheDocument();
    expect(screen.getByLabelText(dict.contact.name)).toHaveValue("Ada Lovelace");
  });

  it("sends the honeypot as website and shows sent state, clearing the form", async () => {
    postContact.mockResolvedValue(undefined);
    renderForm();
    fillValid();
    submit();
    expect(await screen.findByText(dict.contact.success)).toBeInTheDocument();
    expect(postContact).toHaveBeenCalledWith({
      name: "Ada Lovelace",
      email: "ada@example.com",
      message: "Hola, me interesa tu perfil",
      website: "",
    });
    // The fields give way to the receipt; "write another" brings them back, empty, with focus on the name.
    expect(screen.queryByLabelText(dict.contact.name)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: dict.contact.receipt.again }));
    expect(screen.getByLabelText(dict.contact.name)).toHaveValue("");
    expect(screen.getByLabelText(dict.contact.name)).toHaveFocus();
  });

  it("maps server 400 messages to fields", async () => {
    postContact.mockRejectedValue(Object.assign(new ApiError(400), { details: ["email must be an email"] }));
    renderForm();
    fillValid();
    submit();
    await waitFor(() => expect(screen.getByLabelText(dict.contact.email)).toHaveAttribute("aria-invalid", "true"));
  });

  it("focuses the direct email action after a failed submission", async () => {
    postContact.mockRejectedValue(new ApiError("network"));
    renderForm();
    fillValid();
    submit();
    const email = await screen.findByRole("link", { name: dict.contact.outOfService.action });
    expect(email).toHaveAttribute("href", "mailto:me@example.com");
    expect(email).toHaveFocus();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  it("replaces the form fields with an announced closure plate when the backend is offline", () => {
    status = "offline";
    renderForm();
    expect(screen.getByRole("heading", { name: "OUT OF SERVICE" })).toBeVisible();
    expect(screen.getByText(dict.contact.outOfService.note)).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent(dict.contact.fallback);
    expect(screen.getByRole("link", { name: dict.contact.outOfService.action })).not.toHaveFocus();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: dict.contact.send })).not.toBeInTheDocument();
  });

  it("shows the form when the backend is up", () => {
    renderForm();
    expect(screen.getByLabelText(dict.contact.name)).toBeEnabled();
    expect(screen.queryByRole("heading", { name: "OUT OF SERVICE" })).not.toBeInTheDocument();
  });

  it("clears a latched unavailable state when the backend recovers, keeping the typed text", async () => {
    postContact.mockRejectedValueOnce(new ApiError("network")).mockResolvedValueOnce(undefined);
    const { rerender } = renderForm();
    fillValid();
    submit();
    expect(await screen.findByRole("link", { name: dict.contact.outOfService.action })).toBeInTheDocument();
    expect(screen.queryByLabelText(dict.contact.name)).not.toBeInTheDocument();
    status = "offline";
    rerender(<ContactForm {...formProps} />);
    status = "degraded";
    rerender(<ContactForm {...formProps} />);
    expect(screen.getByLabelText(dict.contact.name)).toBeEnabled();
    expect(screen.getByLabelText(dict.contact.name)).toHaveValue("Ada Lovelace");
    expect(screen.getByLabelText(dict.contact.email)).toHaveValue("ada@example.com");
    expect(screen.getByLabelText(dict.contact.message)).toHaveValue("Hola, me interesa tu perfil");
    expect(screen.queryByRole("link", { name: dict.contact.outOfService.action })).toBeNull();
    submit();
    expect(await screen.findByText(dict.contact.success)).toBeInTheDocument();
  });

  it("treats an invalid API response like a network failure", async () => {
    postContact.mockRejectedValue(new ApiError("invalid"));
    renderForm();
    fillValid();
    submit();
    expect(await screen.findByRole("link", { name: dict.contact.outOfService.action })).toBeInTheDocument();
  });

  it("allows retry after a generic error", async () => {
    postContact.mockRejectedValueOnce(new ApiError(500)).mockResolvedValueOnce(undefined);
    renderForm();
    fillValid();
    submit();
    expect(await screen.findByText(dict.contact.error)).toBeInTheDocument();
    submit();
    expect(await screen.findByText(dict.contact.success)).toBeInTheDocument();
  });

  it("does not double submit", async () => {
    let resolve!: () => void;
    postContact.mockReturnValue(new Promise<void>((r) => (resolve = r)));
    renderForm();
    fillValid();
    submit();
    const btn = screen.getByRole("button", { name: dict.contact.sending });
    expect(btn).toBeDisabled();
    fireEvent.submit(btn.closest("form")!);
    expect(postContact).toHaveBeenCalledTimes(1);
    await act(async () => resolve());
  });
  it("sends with Ctrl + Enter from the message, like a terminal editor", async () => {
    postContact.mockResolvedValue(undefined);
    renderForm();
    fillValid();
    fireEvent.keyDown(screen.getByLabelText(dict.contact.message), { key: "Enter", ctrlKey: true });
    expect(await screen.findByText(dict.contact.success)).toBeInTheDocument();
    expect(postContact).toHaveBeenCalledTimes(1);
  });

  it("counts message characters as 0 / 2000", () => {
    const { container } = renderForm();
    fireEvent.change(screen.getByLabelText(dict.contact.message), { target: { value: "Hola" } });
    expect(container).toHaveTextContent("4 / 2000");
    expect(container.querySelector("[data-mode]")).toBeNull();
  });

  it("shows the live API state in the block head", () => {
    status = "degraded";
    const { container } = renderForm();
    expect(container.querySelector("[data-api-state]")).toHaveTextContent(`API · ${dict.status.degraded}`);
  });

  it.each(["checking", "degraded", "online", "offline"])(
    "marks the API state once, as it is (%s), in the block head and nowhere else",
    (state) => {
      status = state;
      const { container } = renderForm();
      expect(container.querySelector("[data-api-state]")).toHaveAttribute("data-api-state", state);
      expect(container.querySelector("form")).not.toHaveAttribute("data-api");
    },
  );

  it("names the block after the endpoint and sends with the site's ENVIAR cursor", () => {
    const { container } = renderForm();
    expect(container.querySelector("[data-block-head]")).toHaveTextContent(`${dict.contact.message} · POST /contact`);
    expect(screen.getByRole("button", { name: dict.contact.send })).toHaveAttribute("data-cursor", "send");
    expect(container).not.toHaveTextContent("EOF");
  });

  it("prints a sealed receipt with what was sent and moves focus to write another", async () => {
    postContact.mockResolvedValue(undefined);
    const { container } = renderForm();
    fillValid();
    submit();
    // Generous timeout: under a full parallel run the async submit can take longer than waitFor's 1 s default.
    const receipt = await waitFor(
      () => {
        const r = container.querySelector("[data-contact-receipt]");
        expect(r).not.toBeNull();
        return r!;
      },
      { timeout: 5000 },
    );
    expect(receipt).toHaveTextContent(dict.contact.receipt.title);
    expect(receipt).toHaveTextContent("Ada Lovelace");
    expect(receipt).toHaveTextContent("ada@example.com");
    expect(receipt).toHaveTextContent("202 ACCEPTED");
    expect(receipt).toHaveTextContent(dict.contact.receipt.stamp);
    await waitFor(() => expect(screen.getByRole("button", { name: dict.contact.receipt.again })).toHaveFocus());
    // Screen readers still hear the success sentence through the live region.
    expect(screen.getByRole("status")).toHaveTextContent(dict.contact.success);
  });
});
