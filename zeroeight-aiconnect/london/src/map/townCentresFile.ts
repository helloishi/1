// The town centres file (L-2d §3.3, §3.5): public/geo/town-centres.geojson, built by scripts/geo from the GLA
// boundaries and the FSA register counts. Fetched once per page, on the first switch-on of `Town centres` (never at
// the start), and shared by the map layers, the focus list, the tooltip and the card through one store. No MapLibre
// here; its shape is townCentreFeatures.ts.

import { useSyncExternalStore } from 'react';
import { getStaticJson } from '../api/client';
import { createStore } from '../lib/store';
import { TOWN_CENTRES_FILE } from './style/basemapSources';
import { toTownCentresFile, type TownCentresFile } from './townCentreFeatures';

/** undefined until loaded; stays undefined when the file failed (the layer then simply draws nothing). */
const file = createStore<TownCentresFile | undefined>(undefined);
let load: Promise<void> | undefined;

/** Starts the one fetch of the page, if it has not started yet. */
export function loadTownCentres(): void {
  load ??= getStaticJson(TOWN_CENTRES_FILE)
    .then((json) => {
      file.set(toTownCentresFile(json));
    })
    .catch((error: unknown) => {
      const reason = error instanceof Error ? error.message : String(error);
      console.warn(`town centres unavailable (${reason}); drawing none`);
    });
}

export function useTownCentresFile(): TownCentresFile | undefined {
  return useSyncExternalStore(file.subscribe, file.get);
}
