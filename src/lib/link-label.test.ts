import { describe, expect, it } from "vitest";
import { linkLabel } from "./link-label";

describe("linkLabel", () => {
  it("turns a GitHub profile URL into its @handle", () => {
    expect(linkLabel("https://github.com/bmunoz-dev")).toBe("@bmunoz-dev");
    expect(linkLabel("https://github.com/bmunoz-dev/")).toBe("@bmunoz-dev");
  });

  it("turns a LinkedIn profile URL into the person's name, decoded and without the id suffix", () => {
    expect(linkLabel("https://www.linkedin.com/in/bayrol-mu%C3%B1oz-212a3638b/")).toBe("Bayrol Muñoz");
    expect(linkLabel("https://linkedin.com/in/ada-lovelace")).toBe("Ada Lovelace");
  });

  it("falls back to host and path for anything else, never a percent-encoded string", () => {
    expect(linkLabel("https://example.com/some%20page/")).toBe("example.com/some page");
  });
});
