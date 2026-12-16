// The map's zoom after each move, for the overlays that depend on it (the credit's third line, L-2c §5.4). Updated
// when a move ends, not on every frame.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect, useState } from 'react';

export function useMapZoom(map: MapLibreMap): number {
  const [zoom, setZoom] = useState(() => map.getZoom());

  useEffect(() => {
    const update = (): void => {
      setZoom(map.getZoom());
    };
    update();
    map.on('moveend', update);
    return () => {
      map.off('moveend', update);
    };
  }, [map]);

  return zoom;
}
