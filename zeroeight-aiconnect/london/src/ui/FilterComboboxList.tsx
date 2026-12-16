// The filter combobox's list (L-2 spec §2.5.1): one inline listbox under the field, each row its label, grey detail
// and the chip's tick on the chosen row. Focus stays in the field; the active row is kept scrolled into view.
import { useEffect, useRef } from 'react';
import { cx } from '../lib/cx';
import { optionId, type ComboboxOption } from '../lib/filterCombobox';
import styles from './FilterComboboxList.module.css';
import tick from './tick.module.css';

export interface FilterComboboxListProps {
  /** The listbox's id, for the field's aria-controls and the options' ids. */
  id: string;
  /** The listbox's accessible name. */
  label: string;
  shown: boolean;
  options: readonly ComboboxOption[];
  /** The active option (aria-activedescendant), -1 for none. */
  activeIndex: number;
  /** The ticked option, -1 for none. */
  chosenIndex: number;
  onChoose: (option: ComboboxOption) => void;
}

export function FilterComboboxList({
  id,
  label,
  shown,
  options,
  activeIndex,
  chosenIndex,
  onChoose,
}: FilterComboboxListProps) {
  const list = useRef<HTMLUListElement>(null);

  // The active row stays in view; a list opened with nothing active shows its chosen row.
  const inView = activeIndex >= 0 ? activeIndex : chosenIndex;
  useEffect(() => {
    if (shown) list.current?.children.item(inView)?.scrollIntoView({ block: 'nearest' });
  }, [shown, inView]);

  return (
    <ul
      ref={list}
      id={id}
      role="listbox"
      aria-label={label}
      className={styles.list}
      hidden={!shown}
      // Keeps focus in the field, where the combobox's keys live: on a row and on the list's own scrollbar.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
    >
      {shown &&
        options.map((option, index) => (
          <li
            key={option.id}
            id={optionId(id, index)}
            role="option"
            aria-selected={index === activeIndex}
            className={cx(
              styles.option,
              index === activeIndex && styles.active,
              option.muted === true && styles.muted,
            )}
            onClick={() => {
              onChoose(option);
            }}
          >
            <span className={styles.tickSlot} aria-hidden="true">
              <span className={cx(tick.tick, index === chosenIndex && tick.tickShown)} />
            </span>
            <span className={styles.label} dir="auto">
              {option.label}
            </span>
            {option.detail !== undefined && (
              <span className={styles.detail} dir="auto">
                {option.detail}
              </span>
            )}
          </li>
        ))}
    </ul>
  );
}
