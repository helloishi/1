// The generic filter combobox (L-2 spec §2.5.1): "choose one from a list, with type-to-filter" as a select-looking
// text field, the APG editable combobox with list autocomplete. Neighbourhood (§2.5.2) and `Question` (§2.2) use it,
// later `More filters → Boroughs` (t:268). Its rules are lib/filterCombobox.ts; its list is FilterComboboxList.
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from 'react';
import { useAnnounce } from '../hooks/useAnnounce';
import {
  autoActiveIndex,
  filterOptions,
  isFiltering,
  optionId,
  selectComboboxAction,
  type ComboboxOption,
} from '../lib/filterCombobox';
import { FilterComboboxList } from './FilterComboboxList';
import { Icon } from './Icon';
import styles from './FilterCombobox.module.css';

export interface FilterComboboxProps {
  /** The visible label's id (an h3 or a span): the field's accessible name. */
  labelId: string;
  /** The listbox's accessible name. */
  listLabel: string;
  /** What the field shows while nothing is typed: the current choice, in words. */
  value: string;
  /** In display order. */
  options: readonly ComboboxOption[];
  /** The ticked row, or undefined for none. */
  chosenId: string | undefined;
  /** The "everything" row (`Whole London`, `All questions`): typing makes it active only when it is the only match. */
  allOptionId: string;
  /** The words shown, and said once, when the typed text matches nothing. */
  noMatches: string;
  /** Called on every choice, the chosen row's included; the caller decides what a choice changes. */
  onChoose: (id: string) => void;
}

export function FilterCombobox({
  labelId,
  listLabel,
  value,
  options,
  chosenId,
  allOptionId,
  noMatches,
  onChoose,
}: FilterComboboxProps) {
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const fullValueId = useId();

  const [open, setOpen] = useState(false);
  /** The typed text; null while the field shows `value`. */
  const [query, setQuery] = useState<string | null>(null);
  /** The option an arrow key made active; null leaves it to typing (lib/filterCombobox.autoActiveIndex). */
  const [movedTo, setMovedTo] = useState<string | null>(null);
  /** Whether the pointer press that is going on gave the field its focus (see onClick). */
  const focusedByPointer = useRef(false);

  // ---------------------------------------------------------------- what is shown

  const matches = useMemo(() => filterOptions(options, query), [options, query]);
  const expanded = open && matches.length > 0;
  const showNoMatches = query !== null && matches.length === 0;

  const movedIndex = movedTo === null ? -1 : matches.findIndex((option) => option.id === movedTo);
  const activeIndex = movedIndex >= 0 ? movedIndex : autoActiveIndex(matches, query, allOptionId);
  const chosenIndex = matches.findIndex((option) => option.id === chosenId);

  const fieldText = query ?? value;
  const valueOverflows = useTextOverflows(input, fieldText, query === null);
  const showFullValue = valueOverflows && query === null && !expanded;

  useAnnounce(showNoMatches ? noMatches : undefined);

  // After a choice or a restore the field shows the value again with its text selected, as on focus, so the next key
  // typed replaces it.
  useLayoutEffect(() => {
    const element = input.current;
    if (query === null && element !== null && document.activeElement === element) element.select();
  }, [fieldText, query]);

  // ---------------------------------------------------------------- changes

  function openList(active: number): void {
    setOpen(true);
    setMovedTo(matches[active]?.id ?? null);
  }

  /** Closes the list and gives the field its value back; never chooses. */
  function close(): void {
    setOpen(false);
    setQuery(null);
    setMovedTo(null);
  }

  function choose(option: ComboboxOption): void {
    close();
    // Focus stays in the field (rows keep it on mousedown); a caller may move it, as the narrow panel does.
    onChoose(option.id);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    // Enter and arrows belong to the input method while it is composing a character.
    if (event.nativeEvent.isComposing) return;
    // While the field shows the value, the first character typed replaces it whole, wherever a click left the caret:
    // the value is a choice, not text to edit.
    if (query === null && isCharacterKey(event)) event.currentTarget.select();
    const action = selectComboboxAction(
      { key: event.key, altKey: event.altKey },
      { expanded, activeIndex, count: matches.length, chosenIndex, edited: query !== null },
    );
    if (action === undefined) return;
    // Handled here, so the Escape layers (panel overlay, drawer) leave this key press alone.
    event.preventDefault();
    switch (action.type) {
      case 'open':
        openList(action.activeIndex);
        break;
      case 'move':
        setMovedTo(matches[action.activeIndex]?.id ?? null);
        break;
      case 'choose': {
        const option = matches[action.index];
        if (option !== undefined) choose(option);
        break;
      }
      case 'close':
      case 'restore':
        close();
        break;
    }
  }

  function onClick(): void {
    // A click that focused the field placed the caret after focus selected the text: select it again.
    if (focusedByPointer.current) input.current?.select();
    focusedByPointer.current = false;
    if (!expanded) {
      openList(-1);
    } else if (!isFiltering(query)) {
      close();
    }
    // With typed text the click only places the caret, and the list stays open.
  }

  function onType(text: string): void {
    setQuery(text);
    setOpen(true);
    // Typing hands the active option back to autoActiveIndex: the first match.
    setMovedTo(null);
  }

  // ---------------------------------------------------------------- markup

  return (
    <div className={styles.combobox}>
      <div className={styles.field}>
        <input
          ref={input}
          className={styles.input}
          type="text"
          role="combobox"
          aria-labelledby={labelId}
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={
            expanded && activeIndex >= 0 ? optionId(listId, activeIndex) : undefined
          }
          aria-describedby={showFullValue ? fullValueId : undefined}
          autoComplete="off"
          spellCheck={false}
          value={fieldText}
          onFocus={(event) => {
            event.currentTarget.select();
          }}
          onMouseDown={(event) => {
            focusedByPointer.current = document.activeElement !== event.currentTarget;
          }}
          onClick={onClick}
          onChange={(event) => {
            onType(event.currentTarget.value);
          }}
          onKeyDown={onKeyDown}
          onBlur={close}
        />
        <Icon name="chevron" className={styles.chevron} />
      </div>
      {showFullValue && (
        <p id={fullValueId} className={styles.fullValue} dir="auto">
          {value}
        </p>
      )}
      <FilterComboboxList
        id={listId}
        label={listLabel}
        shown={expanded}
        options={matches}
        activeIndex={activeIndex}
        chosenIndex={chosenIndex}
        onChoose={choose}
      />
      {showNoMatches && <p className={styles.noMatches}>{noMatches}</p>}
    </div>
  );
}

/** A key that types a character into the field (not a shortcut such as Ctrl+A or Cmd+V). */
function isCharacterKey(event: KeyboardEvent): boolean {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey;
}

/**
 * Whether the field's text is wider than the field (`scrollWidth > clientWidth`), measured while `measure` is true:
 * again whenever the text changes and on every resize. The first observation of a ResizeObserver gives the reading.
 */
function useTextOverflows(
  input: RefObject<HTMLInputElement | null>,
  text: string,
  measure: boolean,
): boolean {
  const [overflows, setOverflows] = useState(false);

  useEffect(() => {
    const element = input.current;
    if (element === null || !measure) return;
    const observer = new ResizeObserver(() => {
      setOverflows(element.scrollWidth > element.clientWidth);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [input, text, measure]);

  return overflows;
}
