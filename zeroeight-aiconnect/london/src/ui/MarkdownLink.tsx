// A link inside AI text (spec §5.7.3). Markdown's URL filter has already removed any href that is not http(s); such a
// link is rendered as its text. Kept links carry the TZ's rel values (t:1392) plus `noreferrer`, matching the page's
// no-referrer policy (spec §2.1), so the map URL with its filters never reaches the linked site.
import type { ComponentPropsWithoutRef } from 'react';
import type { ExtraProps } from 'react-markdown';

const LINK_REL = 'nofollow noopener ugc noreferrer';

export function MarkdownLink({ href, children }: ComponentPropsWithoutRef<'a'> & ExtraProps) {
  if (href === undefined) return <>{children}</>;
  return (
    <a href={href} rel={LINK_REL}>
      {children}
    </a>
  );
}
