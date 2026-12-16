// Creates the MapLibre map (spec §6.1, §6.2): zoom 9–18, north-up, viewport-aware camera limits, symbol fade 150 ms,
// no built-in attribution or controls (ours are components), the basemap the archive check chose, each layer shown or
// hidden by `layers` (L-2 spec §3.7, §2.8). The worker is our own hashed file, so the CSP needs no blob: (t:1392).

import type { StyleSpecification } from '@maplibre/maplibre-gl-style-spec';
import { MapLibreMap, setWorkerUrl, type LngLatBoundsLike } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { FADE_MS } from '../config';
import { copy } from '../copy/en';
import type { LngLatBox } from '../lib/coordinates';
import { getUrlState } from '../state/urlState';
import type { BasemapChoice } from './archive';
import { FRAME_PADDING_PX, MAX_ZOOM, MIN_ZOOM } from './cameraConstants';
import { cameraLimits } from './cameraLimits';
import type { GeoFrame } from './frame';
import { provideRuntimeIcons } from './icons/runtimeIcons';
import { ROADS_B_MIN_ZOOM } from './style/basemap';
import {
  basemapSimpleStyle,
  ROADS_B,
  ROADS_B_BEFORE,
  roadsBLabels,
  roadsBLine,
  roadsBSource,
} from './style/basemapSimple';
import { basemapTiledStyle } from './style/basemapTiled';
import { withVisibility } from './style/layerGroups';
import { readMapTokens, setMapTheme, type MapTokens } from './style/tokens';

// MapLibre 6 ships ES modules, its worker in its own file. Given a same-origin URL it starts the worker from that
// file (`new Worker(url, { type: 'module' })`); only a cross-origin URL would make it build a blob: URL, which the CSP
// forbids. Vite emits the file, hashed, under the base path.
setWorkerUrl(workerUrl);

/** MapLibre's own UI string that reaches the page: the canvas's accessible name (O-29). */
const LOCALE = { 'Map.Title': copy.a11y.map };

export interface CreateMapOptions {
  /** The id of the visually hidden map description, for the canvas's aria-describedby (t:1658). */
  describedBy: string;
}

export function createMap(
  container: HTMLElement,
  frame: GeoFrame,
  choice: BasemapChoice,
  options: CreateMapOptions,
): MapLibreMap {
  // L-2e §4.8: a page opened with `night=1` is drawn at night from the first frame, with no second style.
  setMapTheme(getUrlState().night ? 'night' : 'day');
  const tokens = readMapTokens();
  const map = new MapLibreMap({
    container,
    style: basemapStyle(choice, tokens, frame.maxBounds),
    // Whole London, no empty Green Belt margins (t:1550); useStartView moves on from here when the URL names a
    // view, a landmark or a neighbourhood (spec §6.5).
    bounds: toBounds(frame.londonBounds),
    fitBoundsOptions: { padding: FRAME_PADDING_PX },
    minZoom: MIN_ZOOM,
    maxZoom: MAX_ZOOM,
    maxBounds: toBounds(cameraLimits(frame.maxBounds, sizeOf(container))),
    renderWorldCopies: false,
    fadeDuration: FADE_MS, // t:353; MapLibre's default is 300
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    attributionControl: false, // ours, spec §6.6
    locale: LOCALE,
  });
  // From the first frame, so a page opened at z14 gets its station marks too (L-2c §5.3 "lazy icons").
  provideRuntimeIcons(map);
  map.touchZoomRotate.disableRotation();
  map.keyboard.disableRotation();
  map.getCanvas().setAttribute('aria-describedby', options.describedBy);

  // The limits follow the container's shape, so London stays whole on any screen (spec §6.1).
  map.on('resize', () => {
    map.setMaxBounds(toBounds(cameraLimits(frame.maxBounds, sizeOf(container))));
  });

  if (choice.kind === 'simple') addRoadsBWhenZoomedIn(map);
  return map;
}

/**
 * The archive's style when its header checked out, otherwise the L-1 simple style (L-2 spec §3.7). Each layer already
 * carries its Display visibility: MapScene, which applies it on every URL change, mounts only after `style.load`, so a
 * hidden layer would otherwise show in the first frames (L-2 spec §2.8).
 */
export function basemapStyle(
  choice: BasemapChoice,
  tokens: MapTokens,
  frame: LngLatBox,
): StyleSpecification {
  const style =
    choice.kind === 'tiled'
      ? basemapTiledStyle(tokens, frame, choice.sourceUrl)
      : basemapSimpleStyle(tokens, frame);
  const layersOn = getUrlState().layers;
  return { ...style, layers: style.layers.map((layer) => withVisibility(layer, layersOn)) };
}

/**
 * Simple style only. MapLibre fetches a GeoJSON source as soon as it is added, whatever its layers' minzoom, so
 * roads-b's source is added only on the first zoom ≥ 12 (spec §6.2), its two layers with the current Display
 * visibility, so `Streets` off never shows B-roads (L-2 spec §2.8). After a lost WebGL context MapLibre 6 rebuilds the
 * style and fires `style.load` again, so the check runs there too; so does a Night view switch (L-2e §4.8).
 */
function addRoadsBWhenZoomedIn(map: MapLibreMap): void {
  let styleReady = false;
  const addIfNeeded = (): void => {
    const needed =
      styleReady && map.getZoom() >= ROADS_B_MIN_ZOOM && map.getSource(ROADS_B) === undefined;
    if (!needed) return;
    const layersOn = getUrlState().layers;
    // Read now, not at creation: a Night view switch rebuilds the style in the other theme (L-2e §4.8).
    const tokens = readMapTokens();
    map.addSource(ROADS_B, roadsBSource());
    map.addLayer(withVisibility(roadsBLine(tokens), layersOn), ROADS_B_BEFORE.line);
    map.addLayer(withVisibility(roadsBLabels(tokens), layersOn), ROADS_B_BEFORE.labels);
  };
  map.on('style.load', () => {
    styleReady = true;
    addIfNeeded();
  });
  map.on('webglcontextlost', () => {
    styleReady = false;
  });
  map.on('zoomend', addIfNeeded);
}

function sizeOf(element: HTMLElement): { width: number; height: number } {
  return { width: element.clientWidth, height: element.clientHeight };
}

function toBounds([west, south, east, north]: LngLatBox): LngLatBoundsLike {
  return [west, south, east, north];
}
