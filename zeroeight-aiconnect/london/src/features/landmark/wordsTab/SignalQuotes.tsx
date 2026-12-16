// Quotes under a word or a place in the Words tab (L-2e spec §0.1 "Quotes"): at most 3, each a short span of the
// adapted answer as written, the matched words marked, with the model, the London date and `Show answer`; then the
// line that the sources a model used are not passed to the map.
import type { Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import type { SignalQuote } from '../../../lib/textSignals/signalQuote';
import { openAnswer } from '../../../state/urlActions';
import { AIQuote } from '../../../ui/AIQuote';
import { Button } from '../../../ui/Button';
import { serviceLine } from '../model/labels';
import styles from './WordsTab.module.css';

export interface SignalQuotesProps {
  quotes: readonly SignalQuote[];
  models: readonly Model[] | undefined;
  /** How the matched words stand out: a mark (words) or ink weight only (hidden gems). */
  emphasis: 'mark' | 'weight';
}

export function SignalQuotes({ quotes, models, emphasis }: SignalQuotesProps) {
  return (
    <>
      <ul className={styles.quotes}>
        {quotes.map(({ item, span }) => {
          const Emphasis = emphasis === 'mark' ? 'mark' : 'strong';
          return (
            <li
              key={`${String(item.answer.id)}-${String(span.markStart)}`}
              className={styles.quote}
            >
              <AIQuote serviceLine={serviceLine(item.answer, models)}>
                {span.text.slice(0, span.markStart)}
                <Emphasis className={styles.emphasis}>
                  {span.text.slice(span.markStart, span.markEnd)}
                </Emphasis>
                {span.text.slice(span.markEnd)}
              </AIQuote>
              <Button
                variant="text"
                className={styles.showAnswer}
                onClick={() => {
                  openAnswer(item.answer.id);
                }}
              >
                {copy.signals.showAnswer}
              </Button>
            </li>
          );
        })}
      </ul>
      <p className={styles.note}>{copy.signals.noSources}</p>
    </>
  );
}
