// Everything town centres add to a ready map (L-2d §3.5–§3.9), its own chunk, loaded on the first switch-on of
// `centres` (MapScene) and kept from then on: the file and the layers (useTownCentres), the mouse (useTownCentrePointer),
// the keyboard buttons after the landmarks' (CentreFocusList), the tooltip, and the card's slot. So the first map's
// code carries only the layer ids and the credit. A landmark's or a pictogram's tooltip wins over a centre's.
import type { MapLibreMap } from 'maplibre-gl';
import { usePointedTownCentre } from '../features/townCentre/townCentreStore';
import { TownCentreSlot } from '../features/townCentre/TownCentreSlot';
import { CentreFocusList } from './CentreFocusList';
import { TownCentreTooltip } from './TownCentreTooltip';
import { useTownCentresFile } from './townCentresFile';
import { useTownCentrePointer } from './useTownCentrePointer';
import { useTownCentres } from './useTownCentres';

export interface TownCentresLayerProps {
  map: MapLibreMap;
  /** A landmark's or a Places to know pictogram's tooltip is showing: no centre tooltip then. */
  otherTooltip: boolean;
}

export function TownCentresLayer({ map, otherTooltip }: TownCentresLayerProps) {
  useTownCentres(map);
  const file = useTownCentresFile();
  useTownCentrePointer(map, file);
  const pointing = usePointedTownCentre();
  const pointed = pointing === undefined ? undefined : file?.byId.get(pointing.id);

  return (
    <>
      {file !== undefined && <CentreFocusList map={map} file={file} />}
      {!otherTooltip && pointed !== undefined && (
        <TownCentreTooltip map={map} centre={pointed} at={pointing?.at} />
      )}
      <TownCentreSlot />
    </>
  );
}
