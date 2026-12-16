// A picture of the map around a landmark for the postcard and the print (L-2e §4.10): always the day map. With Night
// view on, the style is switched to day, pictured and switched back (one rebuild each way; a short flash is accepted).
// The canvas is read inside MapLibre's own `render` event right after a repaint: its WebGL buffer is not kept between
// frames (no preserveDrawingBuffer), so read any later it would be blank. Nothing is stored or sent: the caller turns
// the result into a data: URL. A lost WebGL context or an empty frame give undefined. A lazy chunk asked for through
// features/share/shareStore (MapScene provides it). It imports only types: what it needs from the map chunk (the theme
// switch, the credits) comes in `MapAccess`, so the map chunk is never split by it.
import type { MapLibreMap } from 'maplibre-gl';
import type { MapPicture } from '../features/share/shareStore';
import type { LngLat } from '../lib/coordinates';
import type { MapTheme } from './style/tokens';

/** What the picture needs from the map chunk (MapScene). */
export interface MapAccess {
  /** The theme the map is drawn in now. */
  theme: MapTheme;
  setTheme: (theme: MapTheme) => void;
  /** The extra credits of the layers drawn now (map/creditLines.ts). */
  extraCredits: () => readonly string[];
}

/** How long to wait for tiles before taking the picture anyway. */
const IDLE_WAIT_MS = 4000;

/**
 * The largest part of the map with this width:height `aspect` around `position`, kept inside the map, at the screen's
 * pixel ratio. When the landmark is not in the middle half of that crop (the user panned away, or it sits near an
 * edge), the camera jumps to it for the picture (same zoom) and back afterwards, so the card never shows another area
 * under the landmark's name.
 */
export async function snapshotAround(
  map: MapLibreMap,
  access: MapAccess,
  position: LngLat,
  aspect: number,
): Promise<MapPicture | undefined> {
  const night = access.theme === 'night';
  const camera = landmarkInCrop(map, position, aspect)
    ? undefined
    : {
        center: map.getCenter(),
        zoom: map.getZoom(),
        bearing: map.getBearing(),
        pitch: map.getPitch(),
      };
  try {
    if (night) access.setTheme('day');
    if (camera !== undefined) map.jumpTo({ center: [position.lng, position.lat] });
    await whenMapIdle(map, IDLE_WAIT_MS);
    const canvas = await new Promise<HTMLCanvasElement | undefined>((resolve) => {
      map.once('render', () => {
        resolve(cropAround(map.getCanvas(), map.project(position), map.getPixelRatio(), aspect));
      });
      map.triggerRepaint();
    });
    return canvas === undefined ? undefined : { canvas, extraCredits: access.extraCredits() };
  } catch (error) {
    console.warn('map snapshot failed', error);
    return undefined;
  } finally {
    if (camera !== undefined) map.jumpTo(camera);
    if (night) access.setTheme('night');
  }
}

/**
 * Whether the landmark sits in the middle half of the crop as the map is now (the crop is kept on the canvas, so it is
 * off-centre near an edge). Off-canvas, or near the crop's edge, the camera goes to the landmark for the picture.
 */
function landmarkInCrop(map: MapLibreMap, position: LngLat, aspect: number): boolean {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  const point = map.project(position);
  const cropWidth = Math.min(width, height * aspect);
  const cropHeight = cropWidth / aspect;
  const left = clamp(point.x - cropWidth / 2, 0, width - cropWidth);
  const top = clamp(point.y - cropHeight / 2, 0, height - cropHeight);
  return (
    point.x >= left + cropWidth / 4 &&
    point.x <= left + (cropWidth * 3) / 4 &&
    point.y >= top + cropHeight / 4 &&
    point.y <= top + (cropHeight * 3) / 4
  );
}

/** Resolves once the map has drawn everything it is loading (the next `idle`), or after `timeoutMs` at most. */
function whenMapIdle(map: MapLibreMap, timeoutMs: number): Promise<void> {
  return new Promise((resolve) => {
    const done = (): void => {
      clearTimeout(timer);
      map.off('idle', done);
      resolve();
    };
    const timer = setTimeout(done, timeoutMs);
    map.on('idle', done);
    map.triggerRepaint();
  });
}

function cropAround(
  source: HTMLCanvasElement,
  point: { x: number; y: number },
  pixelRatio: number,
  aspect: number,
): HTMLCanvasElement | undefined {
  const { width, height } = source;
  if (width === 0 || height === 0) return undefined;
  const cropWidth = Math.min(width, height * aspect);
  const cropHeight = cropWidth / aspect;
  const left = clamp(point.x * pixelRatio - cropWidth / 2, 0, width - cropWidth);
  const top = clamp(point.y * pixelRatio - cropHeight / 2, 0, height - cropHeight);
  const out = document.createElement('canvas');
  out.width = Math.round(cropWidth);
  out.height = Math.round(cropHeight);
  const context = out.getContext('2d');
  if (context === null) return undefined;
  context.drawImage(source, left, top, cropWidth, cropHeight, 0, 0, out.width, out.height);
  return isBlank(context, out) ? undefined : out;
}

/** Every sampled pixel the same colour, or fully transparent: the buffer was read outside its frame. */
function isBlank(context: CanvasRenderingContext2D, canvas: HTMLCanvasElement): boolean {
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const step = 4 * 97; // every 97th pixel is plenty for a map
  const [r0, g0, b0, a0] = [data[0], data[1], data[2], data[3]];
  if (a0 === 0) return true;
  for (let i = step; i < data.length; i += step) {
    if (data[i] !== r0 || data[i + 1] !== g0 || data[i + 2] !== b0 || data[i + 3] !== a0) {
      return false;
    }
  }
  return true;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
