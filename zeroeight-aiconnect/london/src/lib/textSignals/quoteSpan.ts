// A short quote around a match (L-2e spec §0.1 "Quotes", §3): the sentence that holds it, or 150 characters around it,
// whichever is shorter, cut at word ends with `…` where cut. It never reaches over the access marker: it stops
// before it. Pure; the text is the reader's text (plainText), never the Markdown source.

/** At most this many characters of answer text in one quote (L-2e spec §0.1). PROPOSED L-2e. */
export const QUOTE_MAX = 150;

export interface QuoteSpan {
  /** The quote as shown, `…` included. */
  text: string;
  /** Where the match sits inside `text`, for its <mark> or its weight. */
  markStart: number;
  markEnd: number;
}

/**
 * The whole sentence around [start, end), never across the marker: [from, to) in the text. The quote is cut from it;
 * rules about "the sentence" (the one-place rule of Hidden gems) read all of it, never the cut quote.
 */
export function sentenceBounds(
  text: string,
  start: number,
  end: number,
  marker: string,
): { from: number; to: number } {
  let from = sentenceStart(text, start);
  let to = sentenceEnd(text, end);
  // Never across the marker: the sentence starts after a marker before the match and ends before one after it.
  const before = text.lastIndexOf(marker, start);
  if (before !== -1 && before + marker.length <= start) {
    from = Math.max(from, before + marker.length);
  }
  const after = text.indexOf(marker, end);
  if (after !== -1) to = Math.min(to, after);
  return { from, to };
}

export function quoteSpan(text: string, start: number, end: number, marker: string): QuoteSpan {
  let { from, to } = sentenceBounds(text, start, end, marker);

  let cutStart = false;
  let cutEnd = false;
  if (to - from > QUOTE_MAX) {
    const room = Math.max(0, QUOTE_MAX - (end - start));
    let a = Math.max(from, start - Math.floor(room / 2));
    let b = Math.min(to, a + QUOTE_MAX);
    a = Math.max(from, Math.min(a, b - QUOTE_MAX));
    // Cut at word ends, never inside a word.
    if (a > from) {
      const space = text.indexOf(' ', a);
      a = space === -1 || space >= start ? a : space + 1;
      cutStart = true;
    }
    if (b < to) {
      const space = text.lastIndexOf(' ', b);
      b = space <= end ? b : space;
      cutEnd = true;
    }
    from = a;
    to = b;
  }
  const raw = text.slice(from, to);
  const lead = raw.length - raw.trimStart().length;
  const body = raw.trim();
  const prefix = cutStart ? '…' : '';
  return {
    text: `${prefix}${body}${cutEnd ? '…' : ''}`,
    markStart: start - from - lead + prefix.length,
    markEnd: end - from - lead + prefix.length,
  };
}

/** After the last sentence end (., !, ? and a space) or line break before `index`. */
function sentenceStart(text: string, index: number): number {
  for (let i = index - 1; i > 0; i -= 1) {
    const c = text[i];
    if (c === '\n') return i + 1;
    if (/\s/.test(c ?? '') && /[.!?]/.test(text[i - 1] ?? '')) return i + 1;
  }
  return 0;
}

/** Up to and including the next sentence end, or the next line break. */
function sentenceEnd(text: string, index: number): number {
  for (let i = index; i < text.length; i += 1) {
    const c = text[i];
    if (c === '\n') return i;
    if (/[.!?]/.test(c ?? '') && (i + 1 >= text.length || /\s/.test(text[i + 1] ?? ''))) {
      return i + 1;
    }
  }
  return text.length;
}
