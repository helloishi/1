// Hover over the map (spec §6.5): a pointer cursor over plaques and groups, and after 120 ms the landmark's title in
// the tooltip (t:1571), the only way to read titles below z12 (t:1062). Groups get no tooltip. A camera move ends the
// hover, as the plaque leaves the still mouse; the next mouse move finds what is under it now.

import type { MapLibreMap, MapMouseEvent } from 'maplibre-gl';
import type { Id } from '../../api/model';
import { TOOLTIP_DELAY_MS } from '../../config';
import type { Pointer } from '../usePointedLandmark';
import { pickAt } from './pick';

/** Set on the map container while the pointer is over something clickable; MapView.module.css shows the cursor. */
const POINTER_ATTRIBUTE = 'data-pointer';

/** Starts following the mouse; returns the function that stops. */
export function followHover(map: MapLibreMap, pointer: Pointer): () => void {
  const container = map.getContainer();
  let hoveredId: Id | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const leave = (): void => {
    clearTimeout(timer);
    hoveredId = undefined;
    pointer.unpoint('hover');
  };

  const onMouseMove = (event: MapMouseEvent): void => {
    const picked = pickAt(map, event.point);
    container.toggleAttribute(POINTER_ATTRIBUTE, picked !== undefined);
    if (picked?.kind !== 'landmark') {
      if (hoveredId !== undefined) leave();
      return;
    }
    if (picked.id === hoveredId) return;
    leave();
    hoveredId = picked.id;
    timer = setTimeout(() => {
      pointer.point({ ...picked, by: 'hover' });
    }, TOOLTIP_DELAY_MS);
  };

  const onMouseOut = (): void => {
    container.removeAttribute(POINTER_ATTRIBUTE);
    leave();
  };

  map.on('mousemove', onMouseMove);
  map.on('mouseout', onMouseOut);
  map.on('movestart', leave);
  return () => {
    clearTimeout(timer);
    container.removeAttribute(POINTER_ATTRIBUTE);
    map.off('mousemove', onMouseMove);
    map.off('mouseout', onMouseOut);
    map.off('movestart', leave);
  };
}
