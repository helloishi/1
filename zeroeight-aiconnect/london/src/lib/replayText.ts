// Answer Replay's text step (L-2e spec §4.1): a rehype plugin that keeps the first K characters of an answer's
// rendered text (text nodes only, never the Markdown source, so the Markdown stays valid), cut at a word end, and
// marks the named places it has reached as lit with the AI's number. Plus the typing pace. Pure, no React.
import type { Element, ElementContent, Root, RootContent } from 'hast';

/** Characters a second while typing: about 40 every 100 ms. PROPOSED L-2e. */
export const REPLAY_CHARS_PER_SECOND = 400;

/** Any answer finishes typing within this long: a long answer types faster. */
export const REPLAY_MAX_MS = 10_000;

/** The pace for a text of this many characters: the base pace, raised so it ends within REPLAY_MAX_MS. */
export function replayPace(total: number): number {
  return Math.max(REPLAY_CHARS_PER_SECOND, (total * 1000) / (REPLAY_MAX_MS * 0.95));
}

/** K moved forward to the end of the word it falls in, so a word never shows half typed. */
export function toWordEnd(text: string, k: number): number {
  if (k <= 0) return 0;
  if (k >= text.length) return text.length;
  const space = text.slice(k).search(/\s/);
  return space === -1 ? text.length : k + space;
}

export interface ReplayCutOptions {
  /** Visible characters to keep; Infinity keeps all. */
  visible: number;
  /** Ordinal → its badge number (the AI's list number); only these marks get a badge, once each. */
  badges: ReadonlyMap<number, number>;
  /** Draw the typing caret where the text stops (an empty `<mark data-caret>`, which CSS draws). */
  caret: boolean;
}

/** react-markdown drops whitespace-only text inside these, so it is not counted here either. */
const TABLE_PARTS: ReadonlySet<string> = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr']);

/**
 * A rehype plugin, after rehypeHighlightPlaces: keeps `visible` characters of text, drops what follows (an element
 * left empty is dropped too), and gives each place mark that is fully shown `data-lit`, the first one of each place
 * also `data-badge` with its number, which CSS draws.
 */
export function rehypeReplayCut(options: ReplayCutOptions) {
  return (tree: Root): void => {
    const state = { left: options.visible, badged: new Set<number>() };
    tree.children = tree.children.flatMap((child): RootContent[] =>
      child.type === 'doctype' ? [child] : cutNode(child, state, options, ''),
    );
  };
}

interface CutState {
  left: number;
  badged: Set<number>;
}

function cutNode(
  node: ElementContent,
  state: CutState,
  options: ReplayCutOptions,
  parentTag: string,
): ElementContent[] {
  if (state.left <= 0) return [];
  if (node.type === 'text') {
    if (TABLE_PARTS.has(parentTag) && node.value.trim() === '') return [node];
    if (node.value.length < state.left) {
      state.left -= node.value.length;
      return [node];
    }
    const kept = node.value.slice(0, state.left);
    state.left = 0;
    const caret: ElementContent[] = options.caret ? [CARET] : [];
    return kept === '' ? caret : [{ ...node, value: kept }, ...caret];
  }
  if (node.type !== 'element') return [node];
  const before = state.left;
  const children = node.children.flatMap((child) => cutNode(child, state, options, node.tagName));
  if (node.tagName === 'mark') return [litMark(node, children, state, options, before)];
  if (children.length === 0 && node.children.length > 0) return [];
  return [{ ...node, children }];
}

function litMark(
  node: Element,
  children: ElementContent[],
  state: CutState,
  options: ReplayCutOptions,
  before: number,
): Element {
  const length = textLength(node);
  const fullyShown = before >= length;
  if (!fullyShown) return { ...node, children };
  const ordinals = String(node.properties.dataOrdinal ?? '')
    .split(' ')
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0);
  const badge = ordinals.find((o) => options.badges.has(o) && !state.badged.has(o));
  const properties: Element['properties'] = { ...node.properties, dataLit: 'true' };
  if (badge !== undefined) {
    state.badged.add(badge);
    properties.dataBadge = String(options.badges.get(badge));
  }
  return { ...node, properties, children };
}

const CARET: Element = {
  type: 'element',
  tagName: 'mark',
  properties: { dataCaret: 'true' },
  children: [],
};

function textLength(node: ElementContent): number {
  if (node.type === 'text') return node.value.length;
  if (node.type !== 'element') return 0;
  return node.children.reduce((sum, child) => sum + textLength(child), 0);
}
