// One line above the Places caption (L-2c §4.6, H §2 I2): `3 places were named in {k} of {N} answers here.`, from 24
// analysed answers (COMPARE_MIN) and three places. With one question picked it says `answers to “{question}”`, since
// contract 1.7.1 has no question category for "coffee answers". The three are the table's first by its default order.
import type { Id, Question } from '../../../api/model';
import { copy } from '../../../copy/en';
import { COMPARE_MIN } from '../../../lib/sampleRules';
import { concentration } from '../model/agreement';
import { cutQuestion } from '../model/labels';
import type { PlacesSummary } from '../model/summary';
import styles from './PlacesTab.module.css';

export interface ConcentrationLineProps {
  places: PlacesSummary;
  /** The URL's `q`. */
  q: readonly Id[];
  geoQuestions: readonly Question[] | undefined;
}

export function ConcentrationLine({ places, q, geoQuestions }: ConcentrationLineProps) {
  if (places.analysedCount < COMPARE_MIN) return null;
  const share = concentration(places.analysed, places.rows);
  if (share === undefined) return null;

  const [only, ...others] = q;
  const questionText =
    only === undefined || others.length > 0
      ? undefined
      : geoQuestions?.find((question) => question.id === only)?.text;

  return (
    <p className={styles.concentration}>
      {copy.places.concentration(
        share.k,
        share.n,
        questionText === undefined ? undefined : cutQuestion(questionText),
      )}
    </p>
  );
}
