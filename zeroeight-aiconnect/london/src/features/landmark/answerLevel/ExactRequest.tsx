// `Exact request`, open by default (t:502, t:1883; 18.6 wins over t:1386): `Text sent to the model`, `Asked: {date}`
// and `Answer ID {id}`. The system prompt, `Model requested / served`, `Web search: on` and `Location sent` have no
// data on 1.6.0 and are left out (B-4, №9).
import type { Answer } from '../../../api/model';
import { copy } from '../../../copy/en';
import { formatDate } from '../../../lib/dates';
import { Disclosure } from '../../../ui/Disclosure';
import styles from './ExactRequest.module.css';

export interface ExactRequestProps {
  answer: Answer;
}

export function ExactRequest({ answer }: ExactRequestProps) {
  return (
    <Disclosure summary={copy.answer.exactRequest} defaultOpen>
      <div className={styles.lines}>
        {/* request_text as plain text, exactly as sent, whatever its language (c:416); no line when it is null. */}
        {answer.requestText !== null && (
          <div className={styles.textSent}>
            <p className={styles.label}>{copy.answer.textSent}</p>
            <p className={styles.request} dir="auto">
              {answer.requestText}
            </p>
          </div>
        )}
        <p className={styles.line}>{copy.answer.asked(formatDate(answer.londonDate))}</p>
        <p className={styles.line}>{copy.answer.id(answer.id)}</p>
      </div>
    </Disclosure>
  );
}
