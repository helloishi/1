// The one polite live region (t:900): data updates, errors and loading texts are announced once, with the same
// strings as on screen. Any area calls lib/announcer.announce(); a new sequence makes a repeat heard again.
import { useSyncExternalStore } from 'react';
import { getAnnouncement, subscribeAnnouncements } from '../lib/announcer';
import { VisuallyHidden } from '../ui/VisuallyHidden';

export function LiveRegion() {
  const { text, sequence } = useSyncExternalStore(subscribeAnnouncements, getAnnouncement);
  return (
    <VisuallyHidden as="div" role="status">
      <span key={sequence}>{text}</span>
    </VisuallyHidden>
  );
}
