// Whether keyboard focus is somewhere inside an element, for the drawer's focus handling (useFocusWhenLost). A focused
// control that is removed fires no blur, so after a level change this still says true until focus really leaves.
import { useState, type FocusEvent } from 'react';

export interface FocusInside {
  focusInside: boolean;
  /** Spread on the element to watch. */
  handlers: {
    onFocus: () => void;
    onBlur: (event: FocusEvent<HTMLElement>) => void;
  };
}

export function useFocusInside(): FocusInside {
  const [focusInside, setFocusInside] = useState(false);
  return {
    focusInside,
    handlers: {
      onFocus: () => {
        setFocusInside(true);
      },
      onBlur: (event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocusInside(false);
      },
    },
  };
}
