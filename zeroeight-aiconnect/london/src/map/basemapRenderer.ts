// Which basemap renderer the page settled on, for readers outside the map chunk: the service panel's `Build` line
// says `Simple base map` when the archive did not open (L-2c §4.2). Set once by useBasemapChoice. No MapLibre here.
import { createStore } from '../lib/store';

export type BasemapRenderer = 'tiled' | 'simple';

/** undefined until the archive's header check has settled (at most 2 s after the frame loads). */
export const basemapRenderer = createStore<BasemapRenderer | undefined>(undefined);
