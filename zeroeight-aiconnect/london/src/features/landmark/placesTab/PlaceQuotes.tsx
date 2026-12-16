// An expanded Places row (t:461, t:476; spec §2.2): one item per answer that named the place, newest first. Each is
// an AIQuote with the service line and the mention's context as plain text (the service line alone when it has
// none), then `Read full answer`, which opens that answer with this mention highlighted (`m`).
import type { Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { openAnswer } from '../../../state/urlActions';
import { AIQuote } from '../../../ui/AIQuote';
import { Button } from '../../../ui/Button';
import { serviceLine } from '../model/labels';
import type { PlaceQuote } from '../model/summary';
import styles from './PlaceQuotes.module.css';

export interface PlaceQuotesProps {
  quotes: readonly PlaceQuote[];
  models: readonly Model[] | undefined;
}

export function PlaceQuotes({ quotes, models }: PlaceQuotesProps) {
  return (
    <ul className={styles.quotes}>
      {quotes.map(({ answer, mention }) => (
        <li key={answer.id} className={styles.item}>
          <AIQuote serviceLine={serviceLine(answer, models)}>{mention.quote ?? undefined}</AIQuote>
          <Button
            variant="text"
            className={styles.readFull}
            onClick={() => {
              openAnswer(answer.id, mention.ordinal);
            }}
          >
            {copy.answer.readFull}
          </Button>
        </li>
      ))}
    </ul>
  );
}
