// One quote of a text signal: the answer it comes from and the short span shown (quoteSpan). Shared by words, hidden
// gems and their components. Pure types.
import type { TextAnswer } from './readableAnswers';
import type { QuoteSpan } from './quoteSpan';

export interface SignalQuote {
  item: TextAnswer;
  span: QuoteSpan;
}

/** At most this many quotes under one word or place (L-2e spec §0.1). PROPOSED L-2e. */
export const QUOTES_PER_ITEM = 3;
