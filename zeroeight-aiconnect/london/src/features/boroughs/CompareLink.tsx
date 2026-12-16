// `Compare two boroughs` (L-2e §4.7): a text button in the left panel under the Neighbourhood lines, signed out too
// (open data). It opens the sheet (CompareHost); start code, so it stays tiny.
import { copy } from '../../copy/en';
import { Button } from '../../ui/Button';
import { openCompare } from './compareStore';
import styles from './CompareLink.module.css';

export function CompareLink() {
  return (
    <Button
      variant="text"
      className={styles.link}
      aria-haspopup="dialog"
      onClick={(event) => {
        openCompare(event.currentTarget);
      }}
    >
      {copy.compare.link}
    </Button>
  );
}
