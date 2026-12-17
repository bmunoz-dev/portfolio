import type { ComponentProps } from "react";
import { headingId } from "@/lib/slug";

const isExternal = (href?: string) => !!href && /^https?:\/\//i.test(href);

export const mdxComponents = {
  h2: ({ children, ...props }: ComponentProps<"h2">) => (
    <h2 {...props} id={headingId(children)}>
      {children}
    </h2>
  ),
  a: ({ href, children, ...props }: ComponentProps<"a">) =>
    isExternal(href) ? (
      <a {...props} href={href} target="_blank" rel="noopener noreferrer" data-cursor="open">
        {children}
      </a>
    ) : (
      <a {...props} href={href} data-cursor="open">
        {children}
      </a>
    ),
};
