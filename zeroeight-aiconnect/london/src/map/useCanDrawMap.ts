// canDrawMap(), kept live for the layout: it turns false when the map reports that WebGL failed after all, and the
// layout then shows the no-WebGL message in the map region (t:1573; spec §3).
import { useSyncExternalStore } from 'react';
import { canDrawMap, subscribeMapFailure } from './webgl';

export function useCanDrawMap(): boolean {
  return useSyncExternalStore(subscribeMapFailure, canDrawMap);
}
