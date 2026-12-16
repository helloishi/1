// The one note under the Period row (L-2 spec §2.4): on 1.6.0 Period and Model filter the answers of the open landmark,
// never the map, whose plaques carry no numbers until №3. Its id is the description of the Period group and `Up to`.
import { copy } from '../../copy/en';
import styles from './AppliesNote.module.css';

export interface AppliesNoteProps {
  /** For the aria-describedby of the controls it is about. */
  id: string;
}

export function AppliesNote({ id }: AppliesNoteProps) {
  return (
    <p id={id} className={styles.note}>
      {copy.filters.appliesNote}
    </p>
  );
}
