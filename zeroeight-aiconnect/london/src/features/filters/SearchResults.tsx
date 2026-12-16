// The search box's list popup: one listbox, landmarks first, then neighbourhoods, each row with its type in grey, or
// `Not asked yet` for a landmark with no geo question (t:1429; spec §2.2 item 3; L-2 §2.10). Focus stays in the input;
// the active option is kept scrolled into view.
import { useEffect, useRef } from 'react';
import { notAskedWords } from '../../state/seenByTitle';
import { copy } from '../../copy/en';
import { cx } from '../../lib/cx';
import { optionId } from './combobox';
import { ResultRow } from './ResultRow';
import { resultKey, type SearchResult } from './searchMatch';
import styles from './SearchResults.module.css';

export interface SearchResultsProps {
  /** The listbox's id, for the input's aria-controls. */
  id: string;
  open: boolean;
  results: readonly SearchResult[];
  activeIndex: number;
  onChoose: (result: SearchResult) => void;
}

export function SearchResults({ id, open, results, activeIndex, onChoose }: SearchResultsProps) {
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    list.current?.children.item(activeIndex)?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  return (
    <ul
      ref={list}
      id={id}
      role="listbox"
      aria-label={copy.search.placeholder}
      className={styles.list}
      hidden={!open}
    >
      {open &&
        results.map((result, index) => (
          <li
            key={resultKey(result)}
            id={optionId(id, index)}
            role="option"
            aria-selected={index === activeIndex}
            className={cx(styles.option, index === activeIndex && styles.active)}
            // Keeps focus in the input, where the combobox's keys live.
            onMouseDown={(event) => {
              event.preventDefault();
            }}
            onClick={() => {
              onChoose(result);
            }}
          >
            <ResultRow title={result.title} type={greyType(result)} />
          </li>
        ))}
    </ul>
  );
}

/** The grey words at the end of a row: the landmark's type, `Not asked yet` in its place, or `Neighbourhood`. */
function greyType(result: SearchResult): string | null {
  if (result.kind === 'neighbourhood') return copy.search.typeNeighbourhood;
  return result.notAsked ? notAskedWords() : result.type;
}
