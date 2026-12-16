// GFM for reading only (tables, strikethrough, autolinks, task lists, footnotes): what remark-gfm adds to the parser,
// without its Markdown writer (mdast-util-to-markdown), which the map never uses. L-2h: about 7 KB gzip less app JS.
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';

interface ParserData {
  micromarkExtensions?: unknown[];
  fromMarkdownExtensions?: unknown[];
}

/** A remark plugin: the same parser extensions as remark-gfm with no options. */
export function remarkGfmRead(this: { data: () => object }): undefined {
  const data = this.data() as ParserData;
  (data.micromarkExtensions ??= []).push(gfm());
  (data.fromMarkdownExtensions ??= []).push(gfmFromMarkdown());
  return undefined;
}
