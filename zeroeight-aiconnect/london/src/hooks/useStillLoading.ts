// True once something has been loading for STILL_LOADING_MS without a break: the cue for `Still loading…` (t:280).
import { useEffect, useState } from 'react';
import { STILL_LOADING_MS } from '../config';

export function useStillLoading(loading: boolean): boolean {
  const [overdue, setOverdue] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setOverdue(true);
    }, STILL_LOADING_MS);
    return () => {
      clearTimeout(timer);
      setOverdue(false);
    };
  }, [loading]);

  return loading && overdue;
}
