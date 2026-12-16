// A value that follows its input only after the input has been still for `ms`. Pass a primitive (a string key, not
// a fresh array), so equal inputs do not restart the wait. Used for the 200 ms slice debounce (t:1300).
import { useEffect, useState } from 'react';

export function useDebouncedValue<T extends string | number | boolean | null | undefined>(
  value: T,
  ms: number,
): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebounced(value);
    }, ms);
    return () => {
      clearTimeout(timer);
    };
  }, [value, ms]);
  return debounced;
}
