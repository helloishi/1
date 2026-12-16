// The map's credit (t:340, t:804; L-2c §5.4, Q-1 night default): the OS and ONS lines always, exactly as before, and
// a third line naming only the extra open-data publishers whose data is drawn right now, in a fixed order: Historic
// England (Places to know, from z12), the GLA, OS and FSA (town centres, from z11; L-2d §3.10), Natural England (the
// Thames Path, z12–14), ORR and DfT NaPTAN (the station marks, from z11, archive map only). So the credit stays at two lines on the start view and whenever those layers
// are off or not drawn at this zoom. Pure.

import { copy } from '../copy/en';
import { isLayerOn, type LayerToken } from '../state/layers';
import { SIGHTS_MIN_ZOOM } from './style/sights';
import { STATION_MARKS_MIN_ZOOM } from './style/stations';
import { TOWN_CENTRES_MIN_ZOOM } from './style/townCentreLayers';
import { WALKS_END_ZOOM, WALKS_MIN_ZOOM } from './style/walks';

type ExtraSource = keyof typeof copy.map.extraCredits;

/** The order of the third line (L-2c §5.4), the layer that uses each source, and when its data is on the map. */
const EXTRA_SOURCES: readonly {
  source: ExtraSource;
  token: LayerToken;
  drawn: (zoom: number, tiled: boolean) => boolean;
}[] = [
  { source: 'sights', token: 'sights', drawn: (zoom) => zoom >= SIGHTS_MIN_ZOOM },
  { source: 'townCentres', token: 'centres', drawn: (zoom) => zoom >= TOWN_CENTRES_MIN_ZOOM },
  {
    source: 'walks',
    token: 'walks',
    drawn: (zoom) => zoom >= WALKS_MIN_ZOOM && zoom < WALKS_END_ZOOM,
  },
  // Only the archive's map draws the station marks the ORR and NaPTAN data size.
  {
    source: 'rail',
    token: 'rail',
    drawn: (zoom, tiled) => tiled && zoom >= STATION_MARKS_MIN_ZOOM,
  },
];

export interface CreditLines {
  /** The two lines that are always there. */
  always: readonly string[];
  /** The extra sources of the data drawn now, in order; empty when none. */
  extra: readonly string[];
}

export function creditLines(
  layersOn: readonly LayerToken[],
  tiled: boolean,
  zoom: number,
): CreditLines {
  const extra = EXTRA_SOURCES.filter(
    ({ token, drawn }) => isLayerOn(token, layersOn) && drawn(zoom, tiled),
  ).map(({ source }) => copy.map.extraCredits[source]);
  return { always: copy.map.attribution, extra };
}
