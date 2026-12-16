// The 33 borough codes and names, read by the app from borough-labels.geojson (the same small file MapLibre draws
// the borough names from) once per page, on first need: the selected borough's outline and the area-name rule that
// keeps a borough's name from showing twice at z12 (L-2c §2.1). A failed load says so once and gives no names.
import { useEffect, useState } from 'react';
import { getStaticJson } from '../api/client';
import type { Borough } from '../features/filters/boroughOfDistrict';
import { isRecord } from './pointFeature';
import { BOROUGH_NAMES_FILE } from './style/basemapSources';

let namesLoad: Promise<readonly Borough[]> | undefined;

/** undefined until wanted and loaded; [] for good when the file fails. */
export function useBoroughNames(wanted: boolean): readonly Borough[] | undefined {
  const [names, setNames] = useState<readonly Borough[]>();

  useEffect(() => {
    if (!wanted) return;
    let cancelled = false;
    namesLoad ??= loadBoroughNames();
    void namesLoad.then((loaded) => {
      if (!cancelled) setNames(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [wanted]);

  return names;
}

/** Never rejects. */
async function loadBoroughNames(): Promise<readonly Borough[]> {
  try {
    const json = await getStaticJson(BOROUGH_NAMES_FILE);
    const features =
      isRecord(json) && Array.isArray(json.features) ? (json.features as unknown[]) : [];
    return features.flatMap((feature) => {
      const properties = isRecord(feature) ? feature.properties : undefined;
      if (!isRecord(properties)) return [];
      const { code, name } = properties;
      return typeof code === 'string' && typeof name === 'string' ? [{ code, name }] : [];
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`borough names unavailable (${reason}); no borough outline`);
    return [];
  }
}
