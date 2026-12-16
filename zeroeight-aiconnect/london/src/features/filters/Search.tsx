// The search box (t:261, t:1429; spec §2.2 item 3; L-2 spec §2.7): one combobox over landmark and neighbourhood
// titles. A landmark selects it (`anchor`, push); a neighbourhood sets `hood` (replace); the map moves to it. Nothing
// found: the words with the query, said once typing pauses (PROPOSED, O-19). Nothing shows on focus (№3, №18).
import { useId, useState, type KeyboardEvent, type Ref } from 'react';
import { TYPING_ANNOUNCE_MS } from '../../config';
import { copy } from '../../copy/en';
import { useAnnounce } from '../../hooks/useAnnounce';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { selectLandmark, selectNeighbourhood } from '../../state/urlActions';
import { Icon } from '../../ui/Icon';
import { comboboxAction, optionId } from './combobox';
import { resultKey, type SearchResult } from './searchMatch';
import { SearchResults } from './SearchResults';
import { useSearchMatches } from './useSearchMatches';
import styles from './Search.module.css';

export interface SearchProps {
  /** The text field, for the narrow-width overlay, which opens on it (spec §2.3). */
  inputRef?: Ref<HTMLInputElement>;
}

export function Search({ inputRef }: SearchProps) {
  const [text, setText] = useState('');
  /** The active result by identity (searchMatch.resultKey), null for none. */
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const { results, ready } = useSearchMatches(text);
  const listId = useId();

  const query = text.trim();
  const hasText = query !== '';
  const open = hasText && !dismissed && results.length > 0;
  const nothingFound = hasText && ready && results.length === 0;
  const nothingFoundText = nothingFound ? copy.search.noResults(query) : undefined;
  // Found by identity: data arriving mid-typing (/questions puts the not-asked landmarks last) can reorder or shrink
  // the list under the active option, and Enter must choose the row that was highlighted and announced.
  const active =
    activeKey === null ? -1 : results.findIndex((result) => resultKey(result) === activeKey);
  const activeOption = open && active >= 0 ? optionId(listId, active) : undefined;

  // The words change with every key of a query that matches nothing, so they are said only once typing pauses.
  const announcement = useDebouncedValue(nothingFoundText, TYPING_ANNOUNCE_MS);
  useAnnounce(announcement);

  function changeText(next: string): void {
    setText(next);
    setActiveKey(null);
    setDismissed(false);
  }

  function choose(result: SearchResult): void {
    if (result.kind === 'landmark') {
      selectLandmark(result.id);
    } else {
      selectNeighbourhood(result.id);
    }
    changeText('');
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    // Enter and arrows belong to the input method while it is composing a character.
    if (event.nativeEvent.isComposing) return;
    const action = comboboxAction(event.key, {
      open,
      activeIndex: active,
      count: results.length,
      hasText,
    });
    if (action === undefined) return;
    // Handled here, so the Escape layers (panel overlay, drawer) leave this key press alone.
    event.preventDefault();
    switch (action.type) {
      case 'move': {
        const result = results[action.index];
        setDismissed(false);
        setActiveKey(result === undefined ? null : resultKey(result));
        break;
      }
      case 'choose': {
        const result = results[action.index];
        if (result !== undefined) choose(result);
        break;
      }
      case 'close':
        setDismissed(true);
        setActiveKey(null);
        break;
      case 'clear':
        changeText('');
        break;
    }
  }

  return (
    <div className={styles.search}>
      <div className={styles.field}>
        <Icon name="search" className={styles.icon} />
        <input
          ref={inputRef}
          className={styles.input}
          type="text"
          role="combobox"
          aria-label={copy.search.placeholder}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={activeOption}
          placeholder={copy.search.placeholder}
          autoComplete="off"
          spellCheck={false}
          value={text}
          onChange={(event) => {
            changeText(event.currentTarget.value);
          }}
          onKeyDown={onKeyDown}
        />
      </div>
      <SearchResults
        id={listId}
        open={open}
        results={results}
        activeIndex={active}
        onChoose={choose}
      />
      {nothingFoundText !== undefined && <p className={styles.nothingFound}>{nothingFoundText}</p>}
    </div>
  );
}
