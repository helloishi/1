// Turns the SVG shapes into map images: each shape is drawn once through a data:image/svg+xml URL, which the CSP
// allows (img-src data:), at the screen's pixel ratio so plaques stay crisp. No sprite files are fetched (spec §6.4).

import type { MapLibreMap, StyleImageMetadata } from 'maplibre-gl';
import { ICON_NAMES, ICON_SHAPES, type IconColours, type IconName, type IconShape } from './shapes';

export interface IconImage {
  name: IconName;
  image: HTMLImageElement;
  metadata: Partial<StyleImageMetadata>;
}

/** Decodes every shape once; the result is added to the map with registerIcons, again after a style rebuild. */
export function loadIcons(colours: IconColours, pixelRatio: number): Promise<IconImage[]> {
  return Promise.all(
    ICON_NAMES.map(async (name) => {
      const shape = ICON_SHAPES[name];
      const side = Math.round(shape.size * pixelRatio);
      const image = await rasterise(shape, colours, side);
      return { name, image, metadata: metadataFor(shape, side / shape.size) };
    }),
  );
}

/** Adds the images the map does not have yet. */
export function registerIcons(map: MapLibreMap, icons: readonly IconImage[]): void {
  for (const { name, image, metadata } of icons) {
    if (!map.hasImage(name)) map.addImage(name, image, metadata);
  }
}

async function rasterise(
  shape: IconShape,
  colours: IconColours,
  side: number,
): Promise<HTMLImageElement> {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${String(side)}" height="${String(side)}" ` +
    `viewBox="0 0 ${String(shape.size)} ${String(shape.size)}">${shape.body(colours)}</svg>`;
  const image = new Image(side, side);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  return image;
}

/** The pixel ratio, plus the 9-slice bands in image pixels for a stretchable shape. */
function metadataFor(shape: IconShape, ratio: number): Partial<StyleImageMetadata> {
  if (shape.nineSlice === undefined) return { pixelRatio: ratio };
  const [from, to] = shape.nineSlice.stretch;
  const [left, top, right, bottom] = shape.nineSlice.content;
  const band: [number, number] = [from * ratio, to * ratio];
  return {
    pixelRatio: ratio,
    stretchX: [band],
    stretchY: [band],
    content: [left * ratio, top * ratio, right * ratio, bottom * ratio],
  };
}
