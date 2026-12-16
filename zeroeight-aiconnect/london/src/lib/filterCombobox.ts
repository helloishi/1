// The generic filter combobox's rules, pure (L-2 spec §2.5.1): which options match the typed text, which one is
// active by itself while typing, and what a key press does. The pattern is the APG editable combobox with list
// autocomplete and automatic selection; the search box keeps its own rules (features/filters/combobox.ts).

import { foldForSearch } from './fold';

/** One row of a filter combobox. Ids are strings, so any list fits: districts, questions, later boroughs. */
export interface ComboboxOption {
  id: string;
  label: string;
  /** Grey words at the end of the row, such as a count. */
  detail?: string;
  /** The label in --ink-3 too; the row stays selectable. */
  muted?: boolean;
}

/** A key press as the combobox reads it. */
export interface ComboboxKey {
  key: string;
  altKey: boolean;
}

/** What the combobox knows when a key is pressed. Indices count the options listed now. */
export interface ComboboxKeyState {
  /** The list is shown: open, with at least one option. */
  expanded: boolean;
  /** The active option, -1 for none. */
  activeIndex: number;
  /** How many options are listed (closed: how many opening would list). */
  count: number;
  /** The ticked option, -1 for none. */
  chosenIndex: number;
  /** The field holds typed text rather than the current value. */
  edited: boolean;
}

export type ComboboxKeyAction =
  /** Opens the list with this option active (-1: none). */
  | { type: 'open'; activeIndex: number }
  /** Makes another option active. */
  | { type: 'move'; activeIndex: number }
  /** Chooses the option at this index. */
  | { type: 'choose'; index: number }
  /** Closes the list and puts the current value back in the field. */
  | { type: 'close' }
  /** The list is closed already: puts the current value back in the field. */
  | { type: 'restore' };

// ---------------------------------------------------------------- type-to-filter

/** True when something other than spaces is typed: the field is filtering. */
export function isFiltering(query: string | null): query is string {
  return query !== null && query.trim() !== '';
}

/**
 * The options whose label contains the typed text, case- and diacritics-insensitively, in their own order. Nothing
 * typed lists them all. The "everything" row follows the same rule, so while typing it is listed only when its own
 * label matches (`whole`, `london`, `all`).
 */
export function filterOptions(
  options: readonly ComboboxOption[],
  query: string | null,
): readonly ComboboxOption[] {
  if (!isFiltering(query)) return options;
  const needle = foldForSearch(query.trim());
  return options.filter((option) => foldForSearch(option.label).includes(needle));
}

/**
 * The option made active by typing alone: the first match, so what Enter will choose is always shown. The
 * "everything" row only when it is the only match, since it is the one row typing never aims at. -1 with nothing
 * typed or nothing matching.
 */
export function autoActiveIndex(
  matches: readonly ComboboxOption[],
  query: string | null,
  allOptionId: string,
): number {
  if (!isFiltering(query)) return -1;
  const first = matches.findIndex((option) => option.id !== allOptionId);
  if (first >= 0) return first;
  return matches.length === 1 ? 0 : -1;
}

// ---------------------------------------------------------------- keys

/**
 * What a key press does (the key table of L-2 spec §2.5.1); undefined = nothing here, so the key keeps its usual
 * meaning: Escape then reaches the Escape layers (hooks/useEscapeLayer.ts). Tab and blur are handled by the field.
 */
export function selectComboboxAction(
  press: ComboboxKey,
  state: ComboboxKeyState,
): ComboboxKeyAction | undefined {
  const { expanded, activeIndex, count, chosenIndex, edited } = state;
  const { key, altKey } = press;

  if (altKey) {
    // Alt+ArrowDown opens without moving; no other Alt combination means anything here.
    if (key !== 'ArrowDown' || expanded || count === 0) return undefined;
    return { type: 'open', activeIndex: -1 };
  }

  switch (key) {
    case 'ArrowDown': {
      if (count === 0) return undefined;
      if (expanded) return { type: 'move', activeIndex: (activeIndex + 1) % count };
      // Opens on the ticked row, or else the first.
      return { type: 'open', activeIndex: chosenIndex >= 0 ? chosenIndex : 0 };
    }
    case 'ArrowUp': {
      if (count === 0) return undefined;
      const previous = activeIndex > 0 ? activeIndex - 1 : count - 1;
      if (expanded) return { type: 'move', activeIndex: previous };
      // Opens on the ticked row, or else the last.
      return { type: 'open', activeIndex: chosenIndex >= 0 ? chosenIndex : count - 1 };
    }
    case 'Enter':
      // Closed: there is no form to submit. Open with nothing active: only closes, never picks the first row,
      // which is the "everything" row (`Whole London`, `All questions`).
      if (!expanded) return undefined;
      return activeIndex >= 0 ? { type: 'choose', index: activeIndex } : { type: 'close' };
    case 'Escape':
      if (expanded) return { type: 'close' };
      return edited ? { type: 'restore' } : undefined;
    default:
      return undefined;
  }
}

/** The DOM id of an option, for aria-activedescendant. */
export function optionId(listId: string, index: number): string {
  return `${listId}-option-${String(index)}`;
}
