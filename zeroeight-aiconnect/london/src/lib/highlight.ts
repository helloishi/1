// Named places in answer text (spec §5.5.7, O-26): each mention's place title is found in the rendered text nodes,
// case-insensitive, exact substring, every occurrence, and wrapped in <mark data-ordinal>. It runs on the hast tree
// after Markdown parsing, never on the Markdown source, so syntax cannot break. Pure, no React.

import type { Element, ElementContent, Root, RootContent, Text } from 'hast';
import type { AnswerMentions, Mention } from '../api/model';

/** One place title to find, with the ordinals of every mention that carries it (O-23). */
export interface HighlightTerm {
  title: string;
  ordinals: readonly number[];
}

/** A found piece of one text node, [start, end) in UTF-16 code units, with the ordinals of the mentions it marks. */
export interface HighlightRange {
  start: number;
  end: number;
  ordinals: number[];
}

export interface HighlightOptions {
  /** From toHighlightTerms: longest title first. */
  terms: readonly HighlightTerm[];
  /** The URL's `m`: its marks get aria-current, which the Markdown styles as the active mention (O-30). */
  activeOrdinal?: number | undefined;
}

// ---------------------------------------------------------------- finding

/** The mentions to mark in an answer's text: none while they load or when the answer has no analysis yet (spec §3). */
export function mentionsToMark(result: AnswerMentions | undefined): readonly Mention[] | undefined {
  return result?.kind === 'mentions' ? result.mentions : undefined;
}

/**
 * One term per distinct title, longest first, so a title inside another (`Hyatt` in `Hyatt Regency Sochi`) never
 * makes nested or overlapping marks. Blank titles are skipped: they would match everywhere.
 */
export function toHighlightTerms(mentions: readonly Mention[]): HighlightTerm[] {
  const ordinalsByTitle = new Map<string, number[]>();
  for (const { place, ordinal } of mentions) {
    if (place.title.trim() === '') continue;
    const ordinals = ordinalsByTitle.get(place.title);
    if (ordinals === undefined) ordinalsByTitle.set(place.title, [ordinal]);
    else ordinals.push(ordinal);
  }
  return [...ordinalsByTitle]
    .map(([title, ordinals]) => ({ title, ordinals }))
    .sort((a, b) => b.title.length - a.title.length);
}

/**
 * Every occurrence of every term in one text node, in text order, never overlapping: a range already taken by a
 * longer title is not marked again, and titles that differ only in case share one mark. Folding is toLowerCase();
 * where it changes the length of the text or of a title (some characters fold to two code units), that pair is
 * matched case-sensitively so offsets never move.
 */
function findHighlights(text: string, terms: readonly HighlightTerm[]): HighlightRange[] {
  const foldedText = text.toLowerCase();
  const textFoldsSafely = foldedText.length === text.length;
  const taken: HighlightRange[] = [];

  for (const term of terms) {
    const foldedTitle = term.title.toLowerCase();
    const caseless = textFoldsSafely && foldedTitle.length === term.title.length;
    const haystack = caseless ? foldedText : text;
    const needle = caseless ? foldedTitle : term.title;
    if (needle === '') continue;

    let start = haystack.indexOf(needle);
    while (start !== -1) {
      const end = start + needle.length;
      const same = taken.find((other) => other.start === start && other.end === end);
      const free = !taken.some((other) => start < other.end && other.start < end);
      if (same !== undefined) same.ordinals.push(...term.ordinals);
      else if (free) taken.push({ start, end, ordinals: [...term.ordinals] });
      // After a refused match the search goes on inside it: a later occurrence there may still be free.
      start = haystack.indexOf(needle, free ? end : start + 1);
    }
  }
  return taken.sort((a, b) => a.start - b.start);
}

// ---------------------------------------------------------------- the rehype plugin

/** A rehype plugin for react-markdown: wraps each found title in `<mark data-ordinal="…">`, one text node at a time. */
export function rehypeHighlightPlaces(options: HighlightOptions) {
  return (tree: Root): void => {
    tree.children = tree.children.flatMap((child): RootContent[] =>
      child.type === 'doctype' ? [child] : markNode(child, options),
    );
  };
}

/** A title split across Markdown nodes (half of it in **bold**) is not matched: each text node stands alone. */
function markNode(node: ElementContent, options: HighlightOptions): ElementContent[] {
  if (node.type === 'text') return splitText(node, options);
  if (node.type === 'element') {
    node.children = node.children.flatMap((child) => markNode(child, options));
  }
  return [node];
}

function splitText(node: Text, options: HighlightOptions): ElementContent[] {
  const ranges = findHighlights(node.value, options.terms);
  if (ranges.length === 0) return [node];

  const parts: ElementContent[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start > cursor) parts.push(textNode(node.value.slice(cursor, range.start)));
    parts.push(markElement(node.value.slice(range.start, range.end), range.ordinals, options));
    cursor = range.end;
  }
  if (cursor < node.value.length) parts.push(textNode(node.value.slice(cursor)));
  return parts;
}

function markElement(
  value: string,
  ordinals: readonly number[],
  options: HighlightOptions,
): Element {
  const active = options.activeOrdinal !== undefined && ordinals.includes(options.activeOrdinal);
  return {
    type: 'element',
    tagName: 'mark',
    properties: { dataOrdinal: ordinals.join(' '), ariaCurrent: active ? 'true' : undefined },
    children: [textNode(value)],
  };
}

function textNode(value: string): Text {
  return { type: 'text', value };
}
