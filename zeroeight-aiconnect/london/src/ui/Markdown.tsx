// The safe renderer for untrusted AI text (t:1392; spec §5.7.3): the allowed elements only, headings demoted below
// the drawer's own, no raw HTML, no images (an outside request), absolute http(s) links only, table alignment without
// style attributes, and the named places marked (spec §5.5.7). No HTML string is ever injected.
import { memo, useMemo } from 'react';
import ReactMarkdown, { type Components, type Options } from 'react-markdown';
import type { Mention } from '../api/model';
import { rehypeHighlightPlaces, toHighlightTerms } from '../lib/highlight';
import { remarkGfmRead } from '../lib/remarkGfmRead';
import { rehypeTableAlign } from '../lib/tableAlign';
import { MarkdownLink } from './MarkdownLink';
import { MarkdownTable } from './MarkdownTable';
import styles from './Markdown.module.css';

export interface MarkdownProps {
  markdown: string;
  /** Places to mark in the text (spec §5.5.7). */
  mentions?: readonly Mention[];
  /** The URL's `m`: the marks of that mention get the active style (O-30). */
  activeOrdinal?: number | undefined;
  /**
   * One more rehype step after the place marks: Answer Replay's cut (lib/replayText.ts, L-2e §4.1). Passed in, so the
   * replay code stays in its own lazy chunk. Keep it stable (memoised) or the text is parsed on every render.
   */
  extraRehype?: Pluggable | undefined;
}

type Pluggable = NonNullable<Options['rehypePlugins']>[number];

/** Spec §5.7.3, plus `mark`, which only the highlight plugin creates: raw HTML never reaches the tree. */
const ALLOWED_ELEMENTS = [
  ...['p', 'strong', 'em', 'ul', 'ol', 'li', 'blockquote', 'code', 'pre', 'a', 'br', 'hr'],
  ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
  ...['table', 'thead', 'tbody', 'tr', 'th', 'td'],
  'mark',
];

/** h1→h4, h2→h5, h3 and lower→h6, so the drawer's outline (h2 title, h3 sections) stays intact. */
const COMPONENTS: Components = {
  h1: 'h4',
  h2: 'h5',
  h3: 'h6',
  h4: 'h6',
  h5: 'h6',
  h6: 'h6',
  a: MarkdownLink,
  table: MarkdownTable,
};

const REMARK_PLUGINS: Options['remarkPlugins'] = [remarkGfmRead];

const SAFE_PROTOCOLS: ReadonlySet<string> = new Set(['http:', 'https:']);

const NO_MENTIONS: readonly Mention[] = [];

/** Memoised: an answer is parsed again only when its text, its places or the active mention change. */
export const Markdown = memo(function Markdown({
  markdown,
  mentions = NO_MENTIONS,
  activeOrdinal,
  extraRehype,
}: MarkdownProps) {
  const terms = useMemo(() => toHighlightTerms(mentions), [mentions]);
  const rehypePlugins = useMemo<Options['rehypePlugins']>(
    () => [
      rehypeTableAlign,
      [rehypeHighlightPlaces, { terms, activeOrdinal }],
      ...(extraRehype === undefined ? [] : [extraRehype]),
    ],
    [terms, activeOrdinal, extraRehype],
  );

  return (
    <div className={styles.markdown}>
      <ReactMarkdown
        remarkPlugins={REMARK_PLUGINS}
        rehypePlugins={rehypePlugins}
        allowedElements={ALLOWED_ELEMENTS}
        unwrapDisallowed
        skipHtml
        urlTransform={safeUrl}
        components={COMPONENTS}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
});

/**
 * http and https only, written out as the absolute URL they parse to, so the browser cannot read `https:path` as a
 * link on this site. Other schemes, relative paths and fragments lose their href and show as text.
 */
function safeUrl(url: string): string | undefined {
  try {
    const parsed = new URL(url);
    return SAFE_PROTOCOLS.has(parsed.protocol) ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}
