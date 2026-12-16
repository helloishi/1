// Draws the station marks and the Places to know pictograms only when the map first needs one (L-2c §5.3 "lazy
// icons"): MapLibre 6 calls the map's missing-image resolver the first time a visible symbol asks for an image it
// lacks, and this resolver paints that one shape on a canvas, synchronously, at the screen's pixel ratio. So the start
// view (z9–10, no station marks yet) paints nothing new, and the pictograms are drawn on the first switch-on of Places
// to know. No files are fetched and no data: URL is decoded, so the CSP is untouched. After a style rebuild the images
// are gone and MapLibre asks again, and they are painted in the map's theme of that moment (L-2e §4.8 Night view).

import type { MapLibreMap } from 'maplibre-gl';
import { readMapTokens, type MapTokens } from '../style/tokens';
import type { RuntimeShape, ShapeRole } from './runtimeShapes';
import { sightShapeFor } from './sightShapes';
import { stationShapeFor } from './stationShapes';

/** Answers the map's requests for run-time marks, for the map's life (the map's only missing-image resolver). */
export function provideRuntimeIcons(map: MapLibreMap): void {
  map.setMissingStyleImageResolver((id) => {
    if (map.hasImage(id)) return;
    const found = shapeFor(id, readMapTokens());
    if (found === undefined) return; // not ours: the landmark icons are registered elsewhere
    const pixelRatio = map.getPixelRatio();
    map.addImage(id, rasterise(found.shape, found.colours, pixelRatio), { pixelRatio });
  });
}

type RoleColours = Readonly<Record<ShapeRole, string>>;

/** The shape behind an image name, with the colours of its family. */
function shapeFor(
  name: string,
  tokens: MapTokens,
): { shape: RuntimeShape; colours: RoleColours } | undefined {
  const station = stationShapeFor(name);
  if (station !== undefined) {
    // Stations: --ink-2 marks with a --surface inside and halo (L-2c §2.2).
    return {
      shape: station,
      colours: { mark: tokens.ink2, inside: tokens.surface, halo: tokens.surface },
    };
  }
  const sight = sightShapeFor(name);
  if (sight !== undefined) {
    // Pictograms: --ink-3 lines on a --bg halo (L-2c §2.4).
    return { shape: sight, colours: { mark: tokens.ink3, inside: tokens.bg, halo: tokens.bg } };
  }
  return undefined;
}

/** Paints the steps in order on a canvas of the shape's size × the pixel ratio. */
function rasterise(shape: RuntimeShape, colours: RoleColours, pixelRatio: number): ImageData {
  const width = Math.ceil(shape.width * pixelRatio);
  const height = Math.ceil(shape.height * pixelRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context === null) throw new Error('no 2D canvas for the map marks');
  context.scale(pixelRatio, pixelRatio);
  context.lineCap = 'round';
  context.lineJoin = 'round';
  for (const step of shape.steps) {
    const path = new Path2D(step.d);
    if (step.fill !== undefined) {
      context.fillStyle = colours[step.fill];
      context.fill(path);
    }
    if (step.stroke !== undefined) {
      context.strokeStyle = colours[step.stroke];
      context.lineWidth = step.strokeWidth ?? 1;
      context.stroke(path);
    }
  }
  return context.getImageData(0, 0, width, height);
}
