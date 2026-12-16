// The mouse over town centres (L-2d §3.7). A landmark under the pointer always wins, then a Places to know pictogram,
// then a centre:
//   - hover: a pointer cursor over a centre, and after 120 ms (t:1571's delay) its tooltip, `{name} · {kind}`, above the
//     pointer and following it inside the centre (a big centre's label point is often off screen); a camera move ends
//     it, like the landmark's;
//   - click or tap: opens the card of the smallest centre under it, with the others as `Also here:`; a landmark plaque
//     or ring under the click opens the drawer instead (interactions/select.ts) and leaves the card alone; a click
//     outside every centre closes the card.
import type { MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import { useEffect } from 'react';
import { TOOLTIP_DELAY_MS } from '../config';
import type { LngLat } from '../lib/coordinates';
import {
  closeTownCentre,
  openTownCentre,
  pointTownCentre,
  unpointTownCentre,
} from '../features/townCentre/townCentreStore';
import { pickAt } from './interactions/pick';
import { SIGHT_LAYERS } from './style/sights';
import { TOWN_CENTRE_LAYER } from './style/townCentreLayers';
import type { TownCentresFile } from './townCentreFeatures';

/** Set on the map container over a centre; MapView.module.css shows the pointer cursor (as data-pointer). */
const POINTER_ATTRIBUTE = 'data-pointer-centre';

export function useTownCentrePointer(map: MapLibreMap, file: TownCentresFile | undefined): void {
  useEffect(() => {
    if (file === undefined) return;
    const container = map.getContainer();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let hoveredId: number | undefined;
    let shown = false;
    let at: LngLat = { lng: 0, lat: 0 };

    const leave = (): void => {
      clearTimeout(timer);
      hoveredId = undefined;
      shown = false;
      container.removeAttribute(POINTER_ATTRIBUTE);
      unpointTownCentre('hover');
    };

    const onMouseMove = (event: MapMouseEvent): void => {
      const [id] = centresAt(map, file, event, true);
      if (id === undefined) {
        if (hoveredId !== undefined) leave();
        return;
      }
      container.setAttribute(POINTER_ATTRIBUTE, '');
      at = { lng: event.lngLat.lng, lat: event.lngLat.lat };
      if (id === hoveredId) {
        if (shown) pointTownCentre({ id, by: 'hover', at });
        return;
      }
      clearTimeout(timer);
      unpointTownCentre('hover');
      hoveredId = id;
      shown = false;
      timer = setTimeout(() => {
        shown = true;
        pointTownCentre({ id, by: 'hover', at });
      }, TOOLTIP_DELAY_MS);
    };

    const onClick = (event: MapMouseEvent): void => {
      if (pickAt(map, event.point) !== undefined) return; // the landmark's drawer opens instead
      const here = centresAt(map, file, event, false);
      if (here.length === 0) closeTownCentre();
      else openTownCentre(here);
    };

    map.on('mousemove', onMouseMove);
    map.on('mouseout', leave);
    map.on('movestart', leave);
    map.on('click', onClick);
    return () => {
      leave();
      map.off('mousemove', onMouseMove);
      map.off('mouseout', leave);
      map.off('movestart', leave);
      map.off('click', onClick);
    };
  }, [map, file]);
}

/**
 * The ids of the centres drawn under the pointer, smallest first (L-2d §3.7 overlaps); none while a landmark is under
 * it, or, for hover, a pictogram.
 */
function centresAt(
  map: MapLibreMap,
  file: TownCentresFile,
  event: MapMouseEvent,
  hover: boolean,
): number[] {
  if (map.getLayer(TOWN_CENTRE_LAYER.fill) === undefined) return [];
  if (hover && pickAt(map, event.point) !== undefined) return [];
  const point: [number, number] = [event.point.x, event.point.y];
  if (hover) {
    const sights = SIGHT_LAYERS.filter((id) => map.getLayer(id) !== undefined);
    if (sights.length > 0 && map.queryRenderedFeatures(point, { layers: sights }).length > 0) {
      return [];
    }
  }
  const ids = new Set<number>();
  for (const feature of map.queryRenderedFeatures(point, { layers: [TOWN_CENTRE_LAYER.fill] })) {
    const id: unknown = feature.properties.id;
    if (typeof id === 'number' && file.byId.has(id)) ids.add(id);
  }
  return [...ids].sort(
    (a, b) => (file.byId.get(a)?.hectares ?? 0) - (file.byId.get(b)?.hectares ?? 0) || a - b,
  );
}
