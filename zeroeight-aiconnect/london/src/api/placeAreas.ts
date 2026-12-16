// L-2i: the area names of the name rule (lib/placeNames, docs/L-2g-names-spec.md "Level 2") are a data file, not
// code: Vite emits src/lib/placeAreas.data.json under assets/ (`?url`) and this reads it once through getStaticJson,
// from our own base path. api/queries/mentions awaits it beside the first answer's analysis, so every key that counts
// already knows the areas. A failed read is not kept, so the next query tries again.
import { BASE } from '../config';
import areasUrl from '../lib/placeAreas.data.json?url';
import { readPlaceAreas, setPlaceAreas } from '../lib/placeNames';
import { getStaticJson } from './client';

let loading: Promise<void> | undefined;

/** A Vite asset URL (`?url`) as a path under BASE for getStaticJson. L-2i: also the named areas file. */
export function assetPath(url: string): string {
  return url.startsWith(BASE) ? url.slice(BASE.length) : url.replace(/^\//, '');
}

/** Reads the area names once. */
export function loadPlaceAreas(): Promise<void> {
  loading ??= getStaticJson(assetPath(areasUrl))
    .then((json) => {
      setPlaceAreas(readPlaceAreas(json));
    })
    .catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  return loading;
}
