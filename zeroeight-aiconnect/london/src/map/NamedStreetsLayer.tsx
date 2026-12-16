// Streets AI names on the map (L-2e spec §4.9), its own chunk: mounted while a landmark is open and either the
// Display row is on or the Words tab needs the names. It reads the street names around the landmark from the tiles
// (useStreetCandidates), matches them against the answers (useStreetMatches) and, with the row on, fades the others
// and says so in a caption at the top of the map.
import type { MapLibreMap } from 'maplibre-gl';
import type { Id } from '../api/model';
import { useLandmarks } from '../api/queries';
import { copy } from '../copy/en';
import { useStreetMatches } from '../features/streets/useStreetMatches';
import { SeparatedText } from '../ui/SeparatedText';
import type { BasemapChoice } from './archive';
import { useMapZoom } from './useMapZoom';
import type { StreetLayers } from './style/namedStreets';
import { useNamedStreets } from './useNamedStreets';
import { STREET_NAMES_MIN_ZOOM, useStreetCandidates } from './useStreetCandidates';
import styles from './NamedStreetsLayer.module.css';

// L-2i §B: Areas AI names ships in this chunk (map/MapScene).
export { NamedAreasLayer } from './NamedAreasLayer';

export interface NamedStreetsLayerProps {
  map: MapLibreMap;
  choice: BasemapChoice;
  /** undefined: no landmark open; with the row on, the caption asks for one and nothing fades. */
  landmarkId: Id | undefined;
  /** Display's `Streets AI names` is on. */
  shown: boolean;
  /** From the map chunk (basemap.ts, stations.ts, tokens.ts): see style/namedStreets.ts. */
  layers: StreetLayers;
  stationsSource: string;
  ink: () => string;
}

export function NamedStreetsLayer(props: NamedStreetsLayerProps) {
  if (props.landmarkId === undefined) {
    return props.shown ? (
      <p className={styles.caption} role="status">
        {copy.streets.captionNoLandmark}
      </p>
    ) : null;
  }
  return <LandmarkStreets {...props} landmarkId={props.landmarkId} />;
}

function LandmarkStreets({
  map,
  choice,
  landmarkId,
  shown,
  layers,
  stationsSource,
  ink,
}: NamedStreetsLayerProps & { landmarkId: Id }) {
  const landmark = useLandmarks().data?.find(({ id }) => id === landmarkId);
  useStreetCandidates(map, landmark, choice, stationsSource);
  const { streets, read, naming } = useStreetMatches(landmarkId);
  const names = shown ? streets?.map(({ name }) => name) : undefined;
  useNamedStreets(map, names, layers, ink);
  const zoom = useMapZoom(map);

  if (!shown) return null;
  const caption = (() => {
    if (zoom < STREET_NAMES_MIN_ZOOM) return copy.streets.captionZoom;
    if (streets === undefined) return copy.streets.waiting;
    if (streets.length === 0) return copy.streets.captionNone(read);
    return copy.streets.caption(naming, read);
  })();
  return (
    <p className={styles.caption} role="status">
      <SeparatedText
        text={choice.kind === 'simple' ? copy.streets.captionSimple(caption) : caption}
      />
    </p>
  );
}
