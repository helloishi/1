// The keyboard way to the town centres (L-2d §3.9): after the landmark buttons (FocusList), while Town centres is on
// and from z13, a hidden button per centre whose label point is in view, in reading order. Focus deepens its fill and
// shows its tooltip; Enter opens its card (focus goes to the card's heading, and back to this button on Escape).
// Named `{name}, town centre`.
import type { MapLibreMap } from 'maplibre-gl';
import { copy } from '../copy/en';
import {
  openTownCentre,
  pointTownCentre,
  unpointTownCentre,
} from '../features/townCentre/townCentreStore';
import { isInside } from '../lib/nearPolygon';
import { VisuallyHidden } from '../ui/VisuallyHidden';
import type { TownCentre, TownCentresFile } from './townCentreFeatures';
import { useCentresInView } from './useCentresInView';

export interface CentreFocusListProps {
  map: MapLibreMap;
  file: TownCentresFile;
}

export function CentreFocusList({ map, file }: CentreFocusListProps) {
  const centres = useCentresInView(map, file);
  if (centres.length === 0) return null;
  return (
    <VisuallyHidden as="div">
      <ul>
        {centres.map((centre) => (
          <li key={centre.id}>
            <button
              type="button"
              aria-label={copy.townCentre.focusName(centre.name)}
              onFocus={() => {
                pointTownCentre({ id: centre.id, by: 'focus' });
              }}
              onBlur={() => {
                unpointTownCentre('focus');
              }}
              onClick={(event) => {
                openTownCentre(centresHere(centre, file), centre.id, event.currentTarget);
              }}
            />
          </li>
        ))}
      </ul>
    </VisuallyHidden>
  );
}

/** The centres at this centre's label point, smallest first: its card's `Also here:` (L-2d §3.7). */
function centresHere(centre: TownCentre, file: TownCentresFile): number[] {
  return file.centres
    .filter((other) => other.id === centre.id || isInside(centre.label, other.polygons))
    .sort((a, b) => a.hectares - b.hectares || a.id - b.id)
    .map((other) => other.id);
}
