// Creates the map once the basemap frame and renderer are known (L-2 spec §3.7) and removes it on unmount; a WebGL
// failure goes to the no-WebGL state. The map is never recreated for a state change: state reaches it through
// imperative calls only (t:1299, t:1559; spec §6.1).
import { GPUInitializationError, type MapLibreMap } from 'maplibre-gl';
import { useEffect, useRef, useState, type RefObject } from 'react';
import type { BasemapChoice } from './archive';
import { createMap, type CreateMapOptions } from './createMap';
import type { GeoFrame } from './frame';
import { reportMapFailure } from './webgl';

export interface MapInstance {
  /** Put on the element the map fills. */
  containerRef: RefObject<HTMLDivElement | null>;
  /**
   * The map once its style has loaded (sources may still be loading); undefined before. Sources, layers and images
   * added later are re-checked on every `style.load`, which also follows a WebGL context restored after a loss.
   */
  map: MapLibreMap | undefined;
}

export function useMapInstance(
  frame: GeoFrame | undefined,
  choice: BasemapChoice | undefined,
  options: CreateMapOptions,
): MapInstance {
  const containerRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<MapLibreMap>();
  const { describedBy } = options;

  // React 19 StrictMode mounts twice in dev: each mount gets its own map and the first is removed.
  useEffect(() => {
    const container = containerRef.current;
    if (container === null || frame === undefined || choice === undefined) return;
    const created = createMapOrReport(container, frame, choice, { describedBy });
    if (created === undefined) return;
    created.once('style.load', () => {
      setMap(created);
    });
    // Fired when a lost context cannot be restored (t:1583).
    created.on('error', ({ error }) => {
      if (error instanceof GPUInitializationError) reportMapFailure();
    });
    return () => {
      created.remove();
    };
  }, [frame, choice, describedBy]);

  return { containerRef, map };
}

/** The map, or undefined when MapLibre cannot create a WebGL context although the probe said it could (t:1573). */
function createMapOrReport(
  container: HTMLElement,
  frame: GeoFrame,
  choice: BasemapChoice,
  options: CreateMapOptions,
): MapLibreMap | undefined {
  try {
    return createMap(container, frame, choice, options);
  } catch (error) {
    if (!(error instanceof GPUInitializationError)) throw error;
    reportMapFailure();
    return undefined;
  }
}
