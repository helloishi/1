// Everything that needs a ready map (spec §6.4–§6.8): the landmark layers and walking rings, the stations, the late
// basemap files, Places to know, the selected borough (L-2c §2), the Display visibility (L-2 spec §2.8–§2.9, §3.10),
// the camera (start view, drawer padding, URL), hover and clicks, and the overlays in tab order: the focus list, then
// the controls with the attribution. The tooltips take no focus. L-2d §3: town centres (their layers, keyboard buttons,
// tooltip and card), a chunk of their own from the first switch-on. L-2e §4.9: Streets AI names, a chunk of its own;
// §4.8 Night view; §4.10 the exports' picture of the map.
import type { MapLibreMap } from 'maplibre-gl';
import { lazy, Suspense } from 'react';
import { useSession } from '../auth/useSession';
import { isLayerOn } from '../state/layers';
import { useOpenLandmark } from '../state/useOpenLandmark';
import { useUrlState } from '../state/useUrlState';
import { BASEMAP_LAYER, FONT_MEDIUM, labelHalo } from './style/basemap';
import { STATIONS_SOURCE } from './style/stations';
import { readMapTokens } from './style/tokens';
import { useEverOn } from './useEverOn';
import type { BasemapChoice } from './archive';
import { FocusList } from './FocusList';
import type { GeoFrame } from './frame';
import { MapControls } from './MapControls';
import { Tooltip } from './Tooltip';
import { useCamera } from './useCamera';
import { useCameraFollowsUrl } from './useCameraFollowsUrl';
import { useDrawerPadding } from './useDrawerPadding';
import { useEuropePrefetch } from './useEuropePrefetch';
import { useLandmarkLayers } from './useLandmarkLayers';
import { useLateLayers } from './useLateLayers';
import { useLayerVisibility } from './useLayerVisibility';
import { useMapPicture } from './useMapPicture';
import { useMapTheme } from './useMapTheme';
import { useMapInteractions } from './useMapInteractions';
import { usePointedLandmark } from './usePointedLandmark';
import { useSelectedBorough } from './useSelectedBorough';
import { useSights } from './useSights';
import { useSightTooltip } from './useSightTooltip';
import { useStartView } from './useStartView';
import { useStationLabels } from './useStationLabels';
import { SightTooltip } from './SightTooltip';

const TownCentresLayer = lazy(async () => ({
  default: (await import('./TownCentresLayer')).TownCentresLayer,
}));

/** L-2e §4.9: Streets AI names, its own chunk, while a landmark is open and the row or the Words tab needs it. */
const NamedStreetsLayer = lazy(async () => ({
  default: (await import('./NamedStreetsLayer')).NamedStreetsLayer,
}));

/**
 * L-2i §B: Areas AI names, while a landmark is open and its row is on (on by default). In the Streets AI names chunk
 * (re-exported there): both read the same answers, and one chunk is smaller than two (the app JS budget).
 */
const NamedAreasLayer = lazy(async () => ({
  default: (await import('./NamedStreetsLayer')).NamedAreasLayer,
}));

/** The street layers Streets AI names acts on (L-2e §4.9), and their ink, handed to its chunk. */
const STREET_LAYERS = {
  lines: [
    BASEMAP_LAYER.roadsSmall,
    BASEMAP_LAYER.roadsMinor,
    BASEMAP_LAYER.roadsMain,
    BASEMAP_LAYER.roadsB,
  ],
  labels: [BASEMAP_LAYER.roadLabelsMinor, BASEMAP_LAYER.roadLabelsB, BASEMAP_LAYER.roadLabelsMain],
};
const streetInk = (): string => readMapTokens().ink;
/** L-2i §B: the look of Areas AI names, read at each (re)build. */
const areaLook = () => {
  const tokens = readMapTokens();
  return { ink: tokens.ink, surface: tokens.surface, font: FONT_MEDIUM, halo: labelHalo(tokens) };
};

export interface MapSceneProps {
  map: MapLibreMap;
  frame: GeoFrame;
  /** The basemap renderer the map was created with (L-2 spec §3.7). */
  choice: BasemapChoice;
  /** The open drawer's measured width in px, 0 when closed (t:232). */
  drawerWidth: number;
}

export function MapScene({ map, frame, choice, drawerWidth }: MapSceneProps) {
  const camera = useCamera(map, frame);
  // Before the start view, so the start's jump already carries the drawer's padding.
  useDrawerPadding(camera, drawerWidth);
  useStartView(camera, drawerWidth);
  useCameraFollowsUrl(map, camera);
  useLandmarkLayers(map);
  useStationLabels(map, choice);
  // L-2c §2: the late basemap files, Places to know and the selected borough.
  useLateLayers(map, choice);
  useSights(map);
  useSelectedBorough(map);
  useLayerVisibility(map);
  // L-2e §4.8: Night view rebuilds the style; the hooks above add their layers again on `style.load`.
  useMapTheme(map, frame, choice);
  // L-2e §4.10: the postcard and the print take their picture of this map.
  useMapPicture(map, frame, choice);

  const [pointed, pointer] = usePointedLandmark();
  useMapInteractions(map, camera, pointer);
  const pointedSight = useSightTooltip(map, pointed !== undefined);
  const centresWanted = useEverOn('centres');
  const openLandmark = useOpenLandmark();
  const signedIn = useSession() === 'signedIn';
  const { layers, tab } = useUrlState();
  useEuropePrefetch(map, signedIn);
  // Signed out the row does nothing (L-2e §6); signed in it acts, and the Words tab needs the street names too.
  const streetsShown = signedIn && isLayerOn('aistreets', layers);
  const areasShown = signedIn && isLayerOn('aiareas', layers);
  const streetsWanted =
    streetsShown || (openLandmark !== undefined && (tab === 'words' || tab === 'sources'));

  return (
    <>
      <FocusList map={map} pointer={pointer} />
      {centresWanted && (
        <Suspense fallback={null}>
          {/* L-2d §3.7: a landmark wins, then a pictogram, then a town centre. */}
          <TownCentresLayer
            map={map}
            otherTooltip={pointed !== undefined || pointedSight !== undefined}
          />
        </Suspense>
      )}
      {streetsWanted && (
        <Suspense fallback={null}>
          <NamedStreetsLayer
            map={map}
            choice={choice}
            landmarkId={openLandmark}
            shown={streetsShown}
            layers={STREET_LAYERS}
            stationsSource={STATIONS_SOURCE}
            ink={streetInk}
          />
        </Suspense>
      )}
      {areasShown && openLandmark !== undefined && (
        <Suspense fallback={null}>
          <NamedAreasLayer map={map} landmarkId={openLandmark} look={areaLook} />
        </Suspense>
      )}
      {pointed !== undefined && <Tooltip map={map} landmark={pointed} />}
      {pointed === undefined && pointedSight !== undefined && (
        <SightTooltip map={map} sight={pointedSight} />
      )}
      <MapControls map={map} camera={camera} choice={choice} />
    </>
  );
}
