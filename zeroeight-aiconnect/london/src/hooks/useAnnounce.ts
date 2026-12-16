// Says a visible string once through the one polite live region whenever it changes (t:900; spec §3 "Data updates"):
// pass the text while it should be said, undefined otherwise. Loading texts, errors, empty results and arriving
// drawer data all use it.
import { useEffect } from 'react';
import { announce } from '../lib/announcer';

export function useAnnounce(text: string | undefined): void {
  useEffect(() => {
    if (text !== undefined && text !== '') announce(text);
  }, [text]);
}
