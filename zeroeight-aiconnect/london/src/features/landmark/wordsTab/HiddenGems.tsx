// "Hidden gems" (L-2e spec §4.3, I29): places AI called a hidden gem (or one of the published phrases) in the readable
// answers here, alphabetical, each with its fraction and one short quote, the phrase in ink weight. What AI said, not
// our view: no scale, no map badge, no counter across London.
import { useMemo } from 'react';
import type { Model } from '../../../api/model';
import { copy } from '../../../copy/en';
import { findGems } from '../../../lib/textSignals/gems';
import type { TextAnswer } from '../../../lib/textSignals/readableAnswers';
import { SignalQuotes } from './SignalQuotes';
import { WordsSection } from './WordsSection';
import styles from './WordsTab.module.css';

export interface HiddenGemsProps {
  answers: readonly TextAnswer[];
  models: readonly Model[] | undefined;
}

export function HiddenGems({ answers, models }: HiddenGemsProps) {
  const result = useMemo(() => findGems(answers, copy.answer.accessRemoved), [answers]);

  return (
    <WordsSection heading={copy.gems.heading}>
      {result.places.length === 0 && result.withoutPlace === 0 ? (
        <p className={styles.line}>{copy.gems.none(result.read)}</p>
      ) : (
        <>
          <ul className={styles.rows}>
            {result.places.map((place) => (
              <li key={place.placeKey} className={styles.gem}>
                <p className={styles.line}>
                  {copy.gems.line(place.title, place.phrases, place.answers, result.read)}
                </p>
                <SignalQuotes quotes={[place.quote]} models={models} emphasis="weight" />
              </li>
            ))}
          </ul>
          {result.withoutPlace > 0 && (
            <p className={styles.line}>{copy.gems.withoutPlace(result.withoutPlace)}</p>
          )}
          <p className={styles.note}>{copy.gems.footer}</p>
        </>
      )}
    </WordsSection>
  );
}
