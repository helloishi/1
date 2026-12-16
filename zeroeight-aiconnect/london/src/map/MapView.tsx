// The map region's content: the MapLibre map with its basemap, tiled or simple (L-2 spec §3.7), then, once it is
// ready, the scene of landmarks, camera and overlays (MapScene). Loaded with a dynamic import, so MapLibre is its own
// chunk (t:937); the layout shows the no-WebGL message instead when the map cannot be drawn (t:1573). Spec §2.2, §6.
import { useId } from 'react';
import { copy } from '../copy/en';
import { VisuallyHidden } from '../ui/VisuallyHidden';
import { MapScene } from './MapScene';
import { useBasemapChoice } from './useBasemapChoice';
import { useGeoFrame } from './useGeoFrame';
import { useMapInstance } from './useMapInstance';
import styles from './MapView.module.css';

export interface MapViewProps {
  /** The open drawer's measured width in px, 0 when closed: the map's right padding (t:232; spec §6.5). */
  drawerWidth: number;
}

export function MapView({ drawerWidth }: MapViewProps) {
  const descriptionId = useId();
  const frame = useGeoFrame();
  const choice = useBasemapChoice(frame);
  const { containerRef, map } = useMapInstance(frame, choice, { describedBy: descriptionId });

  return (
    <div className={styles.mapView}>
      <VisuallyHidden as="p" id={descriptionId}>
        {copy.map.description}
      </VisuallyHidden>
      <div ref={containerRef} className={styles.canvas} />
      {map !== undefined && frame !== undefined && choice !== undefined && (
        <MapScene map={map} frame={frame} choice={choice} drawerWidth={drawerWidth} />
      )}
    </div>
  );
}
