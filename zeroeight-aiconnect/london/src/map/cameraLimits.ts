// The camera limits that keep London whole at any screen shape (spec §6.1). MapLibre's maxBounds keeps the whole
// viewport inside the bounds on both axes, so the frame as it is would force a wide screen to zoom in until London
// is cut north and south. Pure: Web Mercator maths only.
import type { LngLatBox } from '../lib/coordinates';

export interface Size {
  width: number;
  height: number;
}

/**
 * The frame grown symmetrically, in Mercator units, along the axis where the container is relatively longer, until
 * both have the same aspect ratio. Recompute whenever the container resizes.
 */
export function cameraLimits(frame: LngLatBox, container: Size): LngLatBox {
  if (container.width <= 0 || container.height <= 0) return frame;
  const [west, south, east, north] = frame;
  let left = mercatorX(west);
  let right = mercatorX(east);
  let top = mercatorY(north);
  let bottom = mercatorY(south);

  const width = right - left;
  const height = bottom - top;
  const containerAspect = container.width / container.height;

  if (containerAspect > width / height) {
    const grow = (height * containerAspect - width) / 2;
    left -= grow;
    right += grow;
  } else {
    const grow = (width / containerAspect - height) / 2;
    top -= grow;
    bottom += grow;
  }
  return [lngOf(left), latOf(bottom), lngOf(right), latOf(top)];
}

// Web Mercator in the unit square: x grows east, y grows south.
function mercatorX(lng: number): number {
  return (lng + 180) / 360;
}
function mercatorY(lat: number): number {
  const sin = Math.sin((lat * Math.PI) / 180);
  return 0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI);
}
function lngOf(x: number): number {
  return x * 360 - 180;
}
function latOf(y: number): number {
  return (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
}
