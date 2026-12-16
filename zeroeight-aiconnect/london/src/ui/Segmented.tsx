// A single choice as joined segments, the selected one filled --ink (t:1524): the Period control (t:262). It is a
// WAI-ARIA radio group: one tab stop, arrow keys move and select.
import { useRef, type KeyboardEvent } from 'react';
import { cx } from '../lib/cx';
import styles from './Segmented.module.css';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedProps<T extends string> {
  /** The group's accessible name, from copy/en.ts. */
  label: string;
  /** The id of a note read with the group, such as the one under Period (L-2 spec §2.4). */
  describedBy?: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

const STEP_BY_KEY: Partial<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

export function Segmented<T extends string>({
  label,
  describedBy,
  options,
  value,
  onChange,
}: SegmentedProps<T>) {
  const segments = useRef(new Map<T, HTMLButtonElement>());

  function moveFrom(index: number, event: KeyboardEvent<HTMLButtonElement>): void {
    const step = STEP_BY_KEY[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const nextIndex = (index + step + options.length) % options.length;
    const next = options[nextIndex];
    if (next === undefined) return;
    onChange(next.value);
    segments.current.get(next.value)?.focus();
  }

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-describedby={describedBy}
      className={styles.group}
    >
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element === null) segments.current.delete(option.value);
              else segments.current.set(option.value, element);
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            className={cx(styles.segment, checked && styles.checked)}
            onClick={() => {
              onChange(option.value);
            }}
            onKeyDown={(event) => {
              moveFrom(index, event);
            }}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
