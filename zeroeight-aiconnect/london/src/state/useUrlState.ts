// React reads the URL through useSyncExternalStore over urlState's subscribe, which fires on the app's own writes
// and on Back/Forward (spec §4.3).
import { useSyncExternalStore } from 'react';
import type { UrlState } from './urlSchema';
import { getUrlState, subscribeUrl } from './urlState';

export function useUrlState(): UrlState {
  return useSyncExternalStore(subscribeUrl, getUrlState);
}
