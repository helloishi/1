// The map's control row and credit (t:225, t:254, t:340, t:1523; spec §2.2, §6.5, §6.6; L-2 spec §2.8): `Display` at
// the row's start, `Whole London` and the zoom buttons at its end; the tour card above the row's start while the tour
// runs (L-2c §4.3); below, MapLibre's metric scale, a static N and the attribution.
import type { MapLibreMap } from 'maplibre-gl';
import { copy } from '../copy/en';
import { DisplayControl } from '../features/display/DisplayControl';
import { TourSlot } from '../features/tour/TourSlot';
import { useElementWidth } from '../hooks/useElementWidth';
import { clearView } from '../state/urlActions';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import type { BasemapChoice } from './archive';
import { Attribution } from './Attribution';
import type { Camera } from './interactions/camera';
import { FOLLOW, WHOLE_LONDON } from './interactions/cameraTarget';
import { USER_MOVE } from './interactions/moveEvents';
import { useMapZoom } from './useMapZoom';
import { useScaleBar } from './useScaleBar';
import styles from './MapControls.module.css';

export interface MapControlsProps {
  map: MapLibreMap;
  camera: Camera;
  /** The basemap renderer (L-2 spec §3.7): Display's lines, keys and the credit depend on it. */
  choice: BasemapChoice;
}

/**
 * Below this width of the visible map the extra credit line collapses to `+ {n} sources` (L-2c §5.4): at 1024 px with
 * the drawer open, or on a phone, the full line would wrap over the map. PROPOSED (needs owner).
 */
const CREDIT_FULL_MIN_PX = 600;

export function MapControls({ map, camera, choice }: MapControlsProps) {
  const scaleSlot = useScaleBar(map);
  const [cornerRef, cornerWidth] = useElementWidth();
  const zoom = useMapZoom(map);

  // `Whole London` removes `view` and leaves filters and the selection alone; the zoom buttons mark their moves as the
  // user's, so they write `view` like a gesture.
  function showWholeLondon(): void {
    camera.go(WHOLE_LONDON, FOLLOW);
    clearView();
  }

  return (
    <div ref={cornerRef} className={styles.corner}>
      <div className={styles.buttons}>
        {/* Before Display, so its popover draws over the tour card (L-2c §4.3). */}
        <TourSlot cornerWidth={cornerWidth} />
        <DisplayControl className={styles.display} tiled={choice.kind === 'tiled'} />
        <Button variant="text" className={styles.wholeLondon} onClick={showWholeLondon}>
          {copy.map.wholeLondon}
        </Button>
        <IconButton
          icon="plus"
          label={copy.a11y.zoomIn}
          className={styles.zoom}
          onClick={() => {
            map.zoomIn(undefined, USER_MOVE);
          }}
        />
        <IconButton
          icon="minus"
          label={copy.a11y.zoomOut}
          className={styles.zoom}
          onClick={() => {
            map.zoomOut(undefined, USER_MOVE);
          }}
        />
      </div>
      <div className={styles.credits}>
        {/* Visual aids only: the map never rotates, so the N never turns. */}
        <div className={styles.scaleAndNorth} aria-hidden="true">
          <div ref={scaleSlot} className={styles.scale} />
          <span className={styles.north}>{copy.map.north}</span>
        </div>
        <Attribution
          tiled={choice.kind === 'tiled'}
          narrow={cornerWidth > 0 && cornerWidth < CREDIT_FULL_MIN_PX}
          zoom={zoom}
        />
      </div>
    </div>
  );
}
