// Calls a function only after it has stopped being called for `ms`. Used for writing `view` after the camera
// settles (t:1568), rebuilding the focus list (spec §6.8) and waiting on slice changes (t:1300).

export interface Debounced<Args extends unknown[]> {
  (...args: Args): void;
  /** Drops a pending call, for example when its component unmounts. */
  cancel(): void;
}

export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  ms: number,
): Debounced<Args> {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const debounced = (...args: Args): void => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      fn(...args);
    }, ms);
  };
  debounced.cancel = (): void => {
    clearTimeout(timer);
  };
  return debounced;
}
