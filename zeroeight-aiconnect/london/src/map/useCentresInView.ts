// The town centres for the focus list (L-2d §3.9): while `centres` is on and the zoom is at least 13, every centre
// whose label point is in the part of the map the drawer leaves visible, in reading order of that point (north to
// south, then west to east). Rebuilt 300 ms after the map settles, like the landmarks; the same centres keep the
// same list, so focus on a button stays put.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect, useState } from 'react';
import { VIEW_WRITE_MS } from '../config';
import { debounce } from '../lib/debounce';
import { isLayerOn } from '../state/layers';
import { useUrlState } from '../state/useUrlState';
import { TOWN_CENTRES_DOTTED_ZOOM } from './style/townCentreLayers';
import type { TownCentre, TownCentresFile } from './townCentreFeatures';

const NONE: readonly TownCentre[] = [];

export function useCentresInView(
  map: MapLibreMap,
  file: TownCentresFile | undefined,
): readonly TownCentre[] {
  const on = isLayerOn('centres', useUrlState().layers);
  const [centres, setCentres] = useState<readonly TownCentre[]>(NONE);

  useEffect(() => {
    if (!on || file === undefined) return;
    const rebuild = debounce(() => {
      const next = centresInView(map, file);
      setCentres((current) => (sameIds(current, next) ? current : next));
    }, VIEW_WRITE_MS);
    rebuild();
    map.on('idle', rebuild);
    return () => {
      rebuild.cancel();
      map.off('idle', rebuild);
    };
  }, [map, file, on]);

  return on && file !== undefined ? centres : NONE;
}

function centresInView(map: MapLibreMap, file: TownCentresFile): readonly TownCentre[] {
  if (map.getZoom() < TOWN_CENTRES_DOTTED_ZOOM) return NONE;
  const { clientWidth, clientHeight } = map.getContainer();
  const visibleWidth = clientWidth - (map.getPadding().right ?? 0);
  if (visibleWidth <= 0) return NONE;
  return file.centres
    .filter((centre) => {
      const { x, y } = map.project(centre.label);
      return x >= 0 && x <= visibleWidth && y >= 0 && y <= clientHeight;
    })
    .sort((a, b) => b.label.lat - a.label.lat || a.label.lng - b.label.lng);
}

function sameIds(a: readonly TownCentre[], b: readonly TownCentre[]): boolean {
  return a.length === b.length && a.every((centre, i) => centre.id === b[i]?.id);
}
