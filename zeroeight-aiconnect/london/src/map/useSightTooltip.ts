// The Places to know tooltip (L-2c §2.4): pictograms are not clickable and take no focus, but hovering one for
// 120 ms (t:1571's delay) shows `{name} · {type}`. A landmark under the pointer always wins: while a landmark is
// pointed, or one is under the pointer, no pictogram tooltip shows. A camera move ends it, like the landmark's.
import type { MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import { useEffect, useState } from 'react';
import { TOOLTIP_DELAY_MS } from '../config';
import type { LngLat } from '../lib/coordinates';
import { SIGHT_KINDS, type SightKind } from '../state/sights';
import { pickAt } from './interactions/pick';
import { SIGHT_LAYERS } from './style/sights';

export interface PointedSight {
  id: number;
  name: string;
  kind: SightKind;
  position: LngLat;
}

/** The pictogram the mouse rests on, or undefined. `landmarkPointed` stops it while a landmark tooltip shows. */
export function useSightTooltip(
  map: MapLibreMap,
  landmarkPointed: boolean,
): PointedSight | undefined {
  const [pointed, setPointed] = useState<PointedSight>();

  useEffect(() => {
    if (landmarkPointed) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let hoveredId: number | undefined;

    const leave = (): void => {
      clearTimeout(timer);
      hoveredId = undefined;
      setPointed(undefined);
    };

    const onMouseMove = (event: MapMouseEvent): void => {
      const sight = pictogramAt(map, event);
      if (sight === undefined) {
        if (hoveredId !== undefined) leave();
        return;
      }
      if (sight.id === hoveredId) return;
      leave();
      hoveredId = sight.id;
      timer = setTimeout(() => {
        setPointed(sight);
      }, TOOLTIP_DELAY_MS);
    };

    map.on('mousemove', onMouseMove);
    map.on('mouseout', leave);
    map.on('movestart', leave);
    return () => {
      clearTimeout(timer);
      map.off('mousemove', onMouseMove);
      map.off('mouseout', leave);
      map.off('movestart', leave);
    };
  }, [map, landmarkPointed]);

  return landmarkPointed ? undefined : pointed;
}

/** The top pictogram drawn under the pointer, unless a landmark is there too. */
function pictogramAt(map: MapLibreMap, event: MapMouseEvent): PointedSight | undefined {
  const layers = SIGHT_LAYERS.filter((id) => map.getLayer(id) !== undefined);
  if (layers.length === 0) return undefined;
  if (pickAt(map, event.point) !== undefined) return undefined;
  const [feature] = map.queryRenderedFeatures([event.point.x, event.point.y], { layers });
  if (feature === undefined || feature.geometry.type !== 'Point') return undefined;
  const { name, kind } = feature.properties as Record<string, unknown>;
  const knownKind = SIGHT_KINDS.find((known) => known === kind);
  if (typeof feature.id !== 'number' || typeof name !== 'string' || knownKind === undefined) {
    return undefined;
  }
  const [lng, lat] = feature.geometry.coordinates;
  if (lng === undefined || lat === undefined) return undefined;
  return { id: feature.id, name, kind: knownKind, position: { lng, lat } };
}
