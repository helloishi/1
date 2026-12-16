// The search box's keyboard rules, as a pure function: the WAI-ARIA combobox pattern with a list popup. Arrow keys
// move the active option (wrapping), Enter chooses it (or the first one), Escape closes the list, then clears the
// text, and only then lets Escape go on to the panel overlay or the drawer (spec §4.4).

/** The DOM id of an option, for aria-activedescendant; shared with the filter combobox (L-2 spec §2.5.1). */
export { optionId } from '../../lib/filterCombobox';

export type ComboboxAction =
  | { type: 'move'; index: number }
  | { type: 'choose'; index: number }
  | { type: 'close' }
  | { type: 'clear' };

export interface ComboboxState {
  open: boolean;
  /** -1 while no option is active. */
  activeIndex: number;
  /** How many options there are. */
  count: number;
  hasText: boolean;
}

/** What a key press does; undefined = nothing here, so the key keeps its usual meaning. */
export function comboboxAction(key: string, state: ComboboxState): ComboboxAction | undefined {
  const { open, activeIndex, count, hasText } = state;
  switch (key) {
    case 'ArrowDown':
      if (count === 0) return undefined;
      return { type: 'move', index: open ? (activeIndex + 1) % count : 0 };
    case 'ArrowUp':
      if (count === 0) return undefined;
      return { type: 'move', index: open && activeIndex > 0 ? activeIndex - 1 : count - 1 };
    case 'Enter':
      if (!open || count === 0) return undefined;
      return { type: 'choose', index: Math.max(activeIndex, 0) };
    case 'Escape':
      if (open) return { type: 'close' };
      return hasText ? { type: 'clear' } : undefined;
    default:
      return undefined;
  }
}
