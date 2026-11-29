const titleCase = (word: string) => word.charAt(0).toLocaleUpperCase() + word.slice(1);

/**
 * A short, readable label for a profile link, so the page never prints a raw (percent-encoded) URL:
 * GitHub → "@handle"; LinkedIn → the person's name from the slug (LinkedIn's trailing id dropped);
 * anything else → host and path.
 */
export function linkLabel(href: string): string {
  const url = new URL(href);
  const host = url.hostname.replace(/^www\./, "");
  const parts = decodeURIComponent(url.pathname).split("/").filter(Boolean);
  if (host === "github.com" && parts[0]) return `@${parts[0]}`;
  if (host === "linkedin.com" && parts[0] === "in" && parts[1]) {
    const words = parts[1].split("-");
    // LinkedIn appends an id like "212a3638b" when the plain name is taken.
    if (words.length > 1 && /\d/.test(words[words.length - 1])) words.pop();
    return words.map(titleCase).join(" ");
  }
  return [host, ...parts].join("/");
}
