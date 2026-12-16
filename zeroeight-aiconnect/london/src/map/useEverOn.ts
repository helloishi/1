// Whether a Display layer has been on at any moment of this page: a layer's code loaded on its first switch-on stays
// mounted after it is switched off (L-2d §3.12: town centres), so switching back on loads nothing again.
import { useState } from 'react';
import { isLayerOn, type LayerToken } from '../state/layers';
import { useUrlState } from '../state/useUrlState';

export function useEverOn(token: LayerToken): boolean {
  const on = isLayerOn(token, useUrlState().layers);
  const [ever, setEver] = useState(on);
  if (on && !ever) setEver(true);
  return ever || on;
}
