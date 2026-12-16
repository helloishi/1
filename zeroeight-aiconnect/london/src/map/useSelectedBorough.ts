// The selected borough's outline (L-2c §2.1, Q-8 night default): when `hood` names a district whose title is a
// borough's name, both renderers draw that borough's outline (style/boroughSelected.ts) by its ONS code. The borough
// names come from borough-labels.geojson, read by the app once on the first chosen district (the same small file
// MapLibre draws the borough names from); no district, no match or no file: no outline.
import type { MapLibreMap } from 'maplibre-gl';
import { useEffect, useMemo } from 'react';
import { useDistricts } from '../api/queries';
import { boroughOfDistrict } from '../features/filters/boroughOfDistrict';
import { useUrlState } from '../state/useUrlState';
import { BOROUGH_SELECTED_LAYERS, boroughCodeFilter } from './style/boroughSelected';
import { useBoroughNames } from './useBoroughNames';

export function useSelectedBorough(map: MapLibreMap): void {
  const { hood } = useUrlState();
  const districts = useDistricts().data;
  const boroughs = useBoroughNames(hood !== undefined);

  const code = useMemo(() => {
    if (hood === undefined || boroughs === undefined) return '';
    const title = districts?.find((district) => district.id === hood)?.title ?? null;
    return boroughOfDistrict(title, boroughs)?.code ?? '';
  }, [hood, districts, boroughs]);

  useEffect(() => {
    const apply = (): void => {
      for (const layer of BOROUGH_SELECTED_LAYERS) {
        if (map.getLayer(layer) !== undefined) map.setFilter(layer, boroughCodeFilter(code));
      }
    };
    apply();
    map.on('style.load', apply);
    return () => {
      map.off('style.load', apply);
    };
  }, [map, code]);
}
