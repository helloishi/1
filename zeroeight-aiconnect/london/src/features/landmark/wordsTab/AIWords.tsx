// "In AI's words" (L-2e spec §4.2, I28; Q-1, Q-4): the words of our published list AI used in at least 5 of the
// readable answers here, each `AI said “quiet” in 7 of 31 answers here` (only the spellings AI wrote), by count, then alphabetically (words, not
// places). A row opens up to 3 quotes. No colour scale, no bars, no comparison with elsewhere.
import { useId, useMemo, useState } from 'react';
import type { Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { cx } from '../../../lib/cx';
import type { TextAnswer } from '../../../lib/textSignals/readableAnswers';
import { WORD_LIST } from '../../../lib/textSignals/wordList';
import { WORD_MIN_ANSWERS, countWords } from '../../../lib/textSignals/words';
import { Icon } from '../../../ui/Icon';
import { SignalQuotes } from './SignalQuotes';
import { WordsSection } from './WordsSection';
import styles from './WordsTab.module.css';

export interface AIWordsProps {
  answers: readonly TextAnswer[];
  models: readonly Model[] | undefined;
}

export function AIWords({ answers, models }: AIWordsProps) {
  const result = useMemo(() => countWords(answers, copy.answer.accessRemoved), [answers]);
  const [open, setOpen] = useState<string>();
  const baseId = useId();

  return (
    <WordsSection heading={copy.words.heading}>
      {result.kind === 'tooFew' ? (
        <p className={styles.line}>{copy.words.tooFew(result.read)}</p>
      ) : result.words.length === 0 ? (
        <p className={styles.line}>{copy.words.none(WORD_LIST.length, result.read)}</p>
      ) : (
        <>
          <p className={styles.note}>{copy.words.caption(WORD_MIN_ANSWERS)}</p>
          <ul className={styles.rows}>
            {result.words.map((word) => {
              const expanded = open === word.word;
              const regionId = `${baseId}-${word.word}`;
              return (
                <li key={word.word} className={styles.row}>
                  <button
                    type="button"
                    className={styles.toggle}
                    aria-expanded={expanded}
                    aria-controls={regionId}
                    onClick={() => {
                      setOpen(expanded ? undefined : word.word);
                    }}
                  >
                    <Icon
                      name="chevron"
                      className={cx(styles.chevron, expanded && styles.chevronOpen)}
                    />
                    <span>{copy.words.line(word.found, word.answers, result.read)}</span>
                  </button>
                  <div id={regionId} hidden={!expanded} className={styles.region}>
                    {expanded && (
                      <SignalQuotes quotes={word.quotes} models={models} emphasis="mark" />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </WordsSection>
  );
}
