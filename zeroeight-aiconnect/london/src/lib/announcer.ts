// The one polite live region's message store (t:900; spec §3 "Data updates"). Any area announces a visible string
// once with announce() (or hooks/useAnnounce); app/LiveRegion renders it. Each call gets a new sequence number, so a
// repeat is announced again.
import { createStore } from './store';

export interface Announcement {
  text: string;
  sequence: number;
}

const announcement = createStore<Announcement>({ text: '', sequence: 0 });

export function announce(text: string): void {
  announcement.set({ text, sequence: announcement.get().sequence + 1 });
}

export const getAnnouncement = announcement.get;
export const subscribeAnnouncements = announcement.subscribe;
