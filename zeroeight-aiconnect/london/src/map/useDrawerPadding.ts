// While the drawer is open the map gets a right padding equal to its width, so the centre shifts left and the
// selected landmark stays in view (t:232; spec §6.5 "Drawer open or close"). The camera eases the padding, or
// re-aims a flight under way; MapLibre makes the ease instant under prefers-reduced-motion (t:901).
import { useEffect } from 'react';
import type { Camera } from './interactions/camera';

export function useDrawerPadding(camera: Camera, drawerWidth: number): void {
  useEffect(() => {
    camera.setDrawerWidth(drawerWidth);
  }, [camera, drawerWidth]);
}
