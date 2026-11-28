import { MDXRemote } from "next-mdx-remote/rsc";
import type { ComponentProps } from "react";
import { headingId } from "@/lib/slug";

const isExternal = (href?: string) => !!href && /^https?:\/\//i.test(href);

const components = {
  h2: ({ children, ...props }: ComponentProps<"h2">) => (
    <h2 {...props} id={headingId(children)}>
      {children}
    </h2>
  ),
  a: ({ href, children, ...props }: ComponentProps<"a">) =>
    isExternal(href) ? (
      <a {...props} href={href} target="_blank" rel="noopener noreferrer">
        {children}
      </a>
    ) : (
      <a {...props} href={href}>
        {children}
      </a>
    ),
};

/** Renders a drop's MDX body on the server. Content is repo-authored, so MDX is not sandboxed further. */
export function Mdx({ source }: { source: string }) {
  return <MDXRemote source={source} components={components} />;
}
