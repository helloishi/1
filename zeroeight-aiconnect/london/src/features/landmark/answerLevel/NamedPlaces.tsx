// `Places AI named` at the answer level (t:503; spec §2.2): the mentions in ordinal order, each with its number in the
// AI's list (`–` when the position is null, c:60), the place title and its context as plain text. A row click marks
// that place in the answer, scrolls to it and sets `m` (replace). An answer with no analysis yet has an empty list.
// Websites and apps it named are left out and said in one line (L-2g §4). L-2i: one place = one row (lib/answerPlaces:
// grouped by the name key, the first position kept, the best quote, `mentioned again` when the answer repeats it, e.g.
// in a summary table); the row marks its first mention, and is active or lit when any of its mentions is.
import type { AnswerMentions } from '../../../api/model';
import type { QueryView } from '../../../api/queries';
import { copy } from '../../../copy/en';
import { answerPlaceRows } from '../../../lib/answerPlaces';
import { cx } from '../../../lib/cx';
import { formatInt } from '../../../lib/numbers';
import { setMention } from '../../../state/urlActions';
import { SkeletonRows } from '../../../ui/SkeletonRows';
import type { ReplayMarks } from './replay/replayMarks';
import styles from './NamedPlaces.module.css';

export interface NamedPlacesProps {
  mentions: QueryView<AnswerMentions>;
  /** The URL's `m`. */
  activeOrdinal: number | undefined;
  /** While Answer Replay runs (L-2e §4.1): rows tick as their place lights; the others wait, faded. */
  replay?: ReplayMarks | undefined;
}

const SKELETON_ROWS = 3;

export function NamedPlaces({ mentions, activeOrdinal, replay }: NamedPlacesProps) {
  return (
    <section className={styles.section}>
      <h3 className={styles.heading}>{copy.places.answerHeading}</h3>
      {mentions.status === 'pending' && <SkeletonRows rows={SKELETON_ROWS} />}
      {mentions.data?.kind === 'mentions' && (
        <ol className={styles.list}>
          {answerPlaceRows(mentions.data.mentions).map((row) => {
            const { first, members } = row;
            const ordinals = members.map((member) => member.ordinal);
            const active = activeOrdinal !== undefined && ordinals.includes(activeOrdinal);
            const lit = replay !== undefined && ordinals.some((o) => replay.lit.has(o));
            const notShown =
              replay !== undefined && !lit && ordinals.every((o) => replay.notShown.has(o));
            const waiting = replay !== undefined && !lit && !notShown;
            return (
              <li key={first.id}>
                <button
                  type="button"
                  aria-pressed={active}
                  className={cx(
                    styles.row,
                    active && styles.active,
                    waiting && styles.waiting,
                    (lit || notShown) && styles.lit,
                  )}
                  onClick={() => {
                    setMention(first.ordinal);
                  }}
                >
                  <span className={styles.position}>
                    {first.position === null ? copy.places.noPosition : formatInt(first.position)}
                  </span>
                  <span className={styles.body}>
                    <span className={styles.title} dir="auto">
                      {row.title}
                      {(lit || notShown) && <span className={styles.tick} aria-hidden="true" />}
                    </span>
                    {row.alsoWritten.length > 0 && (
                      <span className={styles.note} dir="auto">
                        {copy.places.alsoWritten(row.alsoWritten)}
                      </span>
                    )}
                    {row.quote !== null && (
                      <span className={styles.quote} dir="auto">
                        {row.quote}
                      </span>
                    )}
                    {members.length > 1 && (
                      <span className={styles.note}>
                        {copy.places.mentionedAgain(members.length)}
                      </span>
                    )}
                    {notShown && <span className={styles.note}>{copy.replay.notShown}</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {mentions.data?.kind === 'mentions' && mentions.data.hidden.length > 0 && (
        <p className={styles.hidden}>{copy.places.hiddenSites(mentions.data.hidden.length)}</p>
      )}
    </section>
  );
}
