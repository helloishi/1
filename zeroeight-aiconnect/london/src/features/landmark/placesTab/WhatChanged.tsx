// The body of `What changed in 7 days` (L-2e spec §4.5): the two weeks as dates, then either `Not enough answers yet
// to compare weeks: {a} and {b} of 24.` or the two alphabetical lists, and always the line that lists change by
// chance. Follows `q` and `llm`, ignores `period` and says so. Analytics through the shared queue and cache.
import { useMemo, useState } from 'react';
import type { Answer, Id, Model } from '../../../api/model';
import { useMentions } from '../../../api/queries';
import { copy } from '../../../copy/en';
import { formatDate, formatRange, type LondonDate } from '../../../lib/dates';
import { Button } from '../../../ui/Button';
import { SeparatedText } from '../../../ui/SeparatedText';
import { modelLabel } from '../model/labels';
import { answersOfWeeks, weekChange, weekWindows, type WeekPlace } from '../model/weekChange';
import styles from './WhatChanged.module.css';

export interface WhatChangedProps {
  all: readonly Answer[];
  llm: readonly Id[];
  q: readonly Id[];
  to: LondonDate;
  models: readonly Model[] | undefined;
  /** L-2h: some geo question here is asked on selected days only, so a week can miss its days. */
  someDays: boolean;
}

/** At most this many places per list before `+{n} more` (L-2e §4.5). */
const LIST_MAX = 8;

export function WhatChanged({ all, llm, q, to, models, someDays }: WhatChangedProps) {
  const windows = useMemo(() => weekWindows(to), [to]);
  const answers = useMemo(() => answersOfWeeks(all, windows, { llm, q }), [all, windows, llm, q]);
  const mentions = useMentions(answers.map((answer) => answer.id));
  const change = useMemo(
    () => (mentions.settled ? weekChange(answers, mentions.byAnswer, windows) : undefined),
    [mentions.settled, answers, mentions.byAnswer, windows],
  );

  return (
    <div className={styles.body}>
      <div className={styles.dates}>
        <p className={styles.line}>
          {copy.weekChange.windows(
            formatRange(windows.b.from, windows.b.to),
            formatRange(windows.a.from, windows.a.to),
          )}
        </p>
        <p className={styles.note}>{copy.weekChange.period(formatDate(to))}</p>
        {someDays && <p className={styles.note}>{copy.weekChange.someDays}</p>}
      </div>
      {change === undefined ? (
        <p className={styles.note}>{copy.weekChange.loading}</p>
      ) : (
        <>
          {change.oneWeekModels.map((id) => (
            <p key={id} className={styles.note}>
              {copy.weekChange.oneWeekOnly(modelLabel(models, id))}
            </p>
          ))}
          {change.enough ? (
            <div className={styles.lists}>
              <PlaceList
                heading={copy.weekChange.newList}
                places={change.appeared}
                own={change.countB}
                other={change.countA}
              />
              <PlaceList
                heading={copy.weekChange.oldList}
                places={change.gone}
                own={change.countA}
                other={change.countB}
              />
            </div>
          ) : (
            <p className={styles.line}>{copy.weekChange.notEnough(change.countA, change.countB)}</p>
          )}
        </>
      )}
      <p className={styles.note}>{copy.weekChange.chance}</p>
    </div>
  );
}

interface PlaceListProps {
  heading: string;
  places: readonly WeekPlace[];
  /** Analysed answers in the list's own week, and in the other. */
  own: number;
  other: number;
}

function PlaceList({ heading, places, own, other }: PlaceListProps) {
  const [all, setAll] = useState(false);
  const shown = all ? places : places.slice(0, LIST_MAX);
  const more = places.length - shown.length;
  return (
    <div className={styles.list}>
      <h4 className={styles.listHeading}>{heading}</h4>
      {places.length === 0 ? (
        <p className={styles.note}>{copy.weekChange.none}</p>
      ) : (
        <ul className={styles.places}>
          {shown.map((place) => (
            <li key={place.placeKey} className={styles.place}>
              <span dir="auto">{place.title}</span>
              <span className={styles.shares}>
                <SeparatedText text={copy.weekChange.row(place.named, own, other)} />
              </span>
            </li>
          ))}
          {more > 0 && (
            <li>
              <Button
                variant="text"
                onClick={() => {
                  setAll(true);
                }}
              >
                {copy.weekChange.more(more)}
              </Button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
