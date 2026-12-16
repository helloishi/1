// Whether this device can draw the map. MapLibre 6 needs WebGL 2; without it the map region shows `Interactive map
// isn't available on this device` and the rest of the page keeps working (t:1573; spec §3). A probe answers before
// the map loads; the map itself reports when it still cannot create, or restore, its context.
import { createStore } from '../lib/store';

let probed: boolean | undefined;
const mapFailed = createStore(false);

/** Probed once per page with a throwaway canvas, whose context is released at once. */
export function canDrawMap(): boolean {
  if (probed === undefined) {
    const gl = document.createElement('canvas').getContext('webgl2');
    probed = gl !== null;
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  return probed && !mapFailed.get();
}

/** MapLibre could not create its WebGL context, or restore it after a loss (GPUInitializationError). */
export function reportMapFailure(): void {
  mapFailed.set(true);
}

export const subscribeMapFailure = mapFailed.subscribe;
