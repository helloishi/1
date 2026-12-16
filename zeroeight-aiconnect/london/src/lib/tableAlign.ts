// GFM table alignment (`|:---|---:|`) without style attributes. react-markdown turns a cell's `align` into an inline
// `text-align` (hast-util-to-jsx-runtime), which breaks the no-style rule (spec §9.3). This rehype step moves it to
// `data-align` with logical values (t:581), which ui/Markdown.module.css styles. Pure, no React.

import type { Element, ElementContent, Root, RootContent } from 'hast';

/** GFM's physical alignments as logical ones, so right-to-left answers align as their authors meant. */
const LOGICAL_ALIGN: Partial<Record<string, string>> = {
  left: 'start',
  center: 'center',
  right: 'end',
};

/** A rehype plugin for react-markdown, placed before any plugin that adds elements. */
export function rehypeTableAlign() {
  return (tree: Root): void => {
    for (const child of tree.children) visit(child);
  };
}

function visit(node: RootContent | ElementContent): void {
  if (node.type !== 'element') return;
  if (node.tagName === 'th' || node.tagName === 'td') moveAlign(node);
  for (const child of node.children) visit(child);
}

function moveAlign(cell: Element): void {
  const { align, ...properties } = cell.properties;
  if (align === undefined) return;
  cell.properties = {
    ...properties,
    dataAlign: typeof align === 'string' ? LOGICAL_ALIGN[align] : undefined,
  };
}
