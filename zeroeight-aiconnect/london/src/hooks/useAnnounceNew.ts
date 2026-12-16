// Says a visible string once through the live region when it differs from the last one this hook said (t:900): for a
// text that drops out for a render and comes back unchanged, as the drawer header's line does on every filter change.
// Each mount starts afresh, so a newly opened level is always said. Otherwise as useAnnounce.ts.
import { useEffect, useRef } from 'react';
import { announce } from '../lib/announcer';

export function useAnnounceNew(text: string | undefined): void {
  const lastSaid = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (text === undefined || text === '' || text === lastSaid.current) return;
    lastSaid.current = text;
    announce(text);
  }, [text]);
}
