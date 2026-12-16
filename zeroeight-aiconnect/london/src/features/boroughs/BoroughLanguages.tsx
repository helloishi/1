// The languages lines under the Neighbourhood facts (L-2e §4.6): Census 2021 main language of residents aged 3 and
// over, English as `{n} of {base}`, up to five other main languages with their counts as ONS publishes them, the rest
// as one number, the note and the credit. Official statistics, never joined to AI answers. A lazy chunk, mounted by
// NeighbourhoodFacts; nothing while the file loads, nothing for a borough the file lacks.
import { copy } from '../../copy/en';
import { formatInt } from '../../lib/numbers';
import { useBoroughLanguages } from './useBoroughLanguages';
import styles from './BoroughLanguages.module.css';

export interface BoroughLanguagesProps {
  /** The borough's ONS code, E09…. */
  code: string;
}

export function BoroughLanguages({ code }: BoroughLanguagesProps) {
  const row = useBoroughLanguages()?.get(code);
  if (row === undefined) return null;
  const t = copy.languages;

  return (
    <section className={styles.languages} aria-label={t.heading}>
      <h4 className={styles.heading}>{t.heading}</h4>
      <ul className={styles.lines}>
        <li>{t.english(formatInt(row.english), formatInt(row.base))}</li>
        {row.top.map((language) => (
          <li key={language.name}>{t.language(language.name, formatInt(language.count))}</li>
        ))}
        <li>{t.rest(formatInt(row.rest))}</li>
      </ul>
      <p className={styles.note}>{t.note}</p>
      <p className={styles.note}>{t.credit}</p>
    </section>
  );
}
