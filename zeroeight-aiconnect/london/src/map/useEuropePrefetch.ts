// L-2i C: the Europe view's chunk and geo/europe.json, fetched in the background a few seconds after the first London
// map is idle, signed in only, once per page; never before or during the first screen, so the 2.5 s first map holds.
// A later click on `Questions from other countries` then shows Europe at once.
import { useQueryClient } from '@tanstack/react-query';
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect } from 'react';
import { prefetchEuropeMap } from '../features/europe/useEuropeData';

/** After the first `idle`, wait this long, then for the browser's own idle time. */
const AFTER_IDLE_MS = 4000;
let done = false;

export function useEuropePrefetch(map: MapLibreMap, signedIn: boolean): void {
  const client = useQueryClient();
  useEffect(() => {
    if (!signedIn || done) return;
    let timer: number | undefined;
    const start = (): void => {
      timer = window.setTimeout(() => {
        const run = (): void => {
          done = true;
          void import('../features/europe/EuropeView');
          prefetchEuropeMap(client);
        };
        if ('requestIdleCallback' in window) window.requestIdleCallback(run);
        else run();
      }, AFTER_IDLE_MS);
    };
    map.once('idle', start);
    return () => {
      map.off('idle', start);
      window.clearTimeout(timer);
    };
  }, [map, signedIn, client]);
}
