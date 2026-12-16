// The one place that moves the camera for the app (spec §6.5; t:1548, t:232). Every move carries the drawer's width
// as the map's right padding, so its target lands in the visible part, and a flight re-aims if the drawer opens or
// closes mid-flight. Under prefers-reduced-motion MapLibre itself makes every flight and ease instant (t:901).

import type { JumpToOptions, LngLatLike, MapLibreMap, PaddingOptions } from 'maplibre-gl';
import { FLY_MS } from '../../config';
import type { LngLatBox } from '../../lib/coordinates';
import {
  DISTRICT_LABEL_ROOM_PX,
  DISTRICT_MAX_ZOOM,
  DISTRICT_PADDING_PX,
  FRAME_PADDING_PX,
} from '../cameraConstants';
import type { GeoFrame } from '../frame';
import { START, type CameraTarget, type MoveOptions } from './cameraTarget';
import { isGesture, isUserMove } from './moveEvents';

/** Room around a fitted box: equal on every side, plus extra at the end side (labels), plus the drawer. */
interface FitPadding {
  around: number;
  end?: number;
}

export interface Camera {
  /** Applies the start view once, with no animation, unless the user has moved the map already (t:1550). */
  start(target: CameraTarget): void;
  go(target: CameraTarget, options: MoveOptions): void;
  /** The open drawer's width, 0 when closed: the map's right padding (t:232). */
  setDrawerWidth(width: number): void;
  /** The camera still shows whole London from a move of ours: nothing has moved it since. */
  showsWholeLondon(): boolean;
  /** Follows the map's move events until the returned function is called. */
  listen(): () => void;
}

interface Flight {
  target: CameraTarget;
  userMove: boolean;
  /** Travels with the flight's events as `cameraFlight`, so its own end can be told from another's. */
  token: object;
}

export function createCamera(map: MapLibreMap, frame: GeoFrame): Camera {
  let drawerWidth = 0;
  let started = false;
  let userHasMoved = false;
  let flight: Flight | undefined;
  /** The last target of ours that nothing has moved away from since. */
  let shown: CameraTarget | undefined;

  function go(target: CameraTarget, { animate, userMove }: MoveOptions): void {
    const camera = resolve(target);
    if (camera === undefined) return;
    const token = {};
    const eventData = { userMove, cameraFlight: token };
    const padding = drawerPadding();
    shown = target;
    // Set before the call: an instant flight (reduced motion) ends inside it.
    flight = animate ? { target, userMove, token } : undefined;
    if (animate) {
      map.flyTo({ ...camera, padding, duration: FLY_MS }, eventData);
    } else {
      map.jumpTo({ ...camera, padding }, eventData);
    }
  }

  /** A centre and zoom for the target, fitted to the part of the map the drawer leaves visible. */
  function resolve(target: CameraTarget): { center: LngLatLike; zoom: number } | undefined {
    if (target.kind === 'view') {
      const { lng, lat, zoom } = target.view;
      return { center: [lng, lat], zoom };
    }
    const fitted =
      target.kind === 'london'
        ? fit(frame.londonBounds, { around: FRAME_PADDING_PX })
        : fit(
            target.box,
            { around: DISTRICT_PADDING_PX, end: DISTRICT_LABEL_ROOM_PX },
            DISTRICT_MAX_ZOOM,
          );
    if (fitted?.center === undefined || fitted.zoom === undefined) return undefined;
    return { center: fitted.center, zoom: fitted.zoom };
  }

  /** `absolutePadding` measures against the padding given, not the map's current one, which may be changing. */
  function fit(box: LngLatBox, padding: FitPadding, maxZoom?: number): JumpToOptions | undefined {
    const [west, south, east, north] = box;
    return map.cameraForBounds([west, south, east, north], {
      padding: paddingAround(padding),
      absolutePadding: true,
      ...(maxZoom === undefined ? {} : { maxZoom }),
    });
  }

  /** The padding on every side, the extra at the end side, and the drawer, which covers the map's right. */
  function paddingAround({ around, end = 0 }: FitPadding): PaddingOptions {
    return { top: around, bottom: around, left: around, right: around + end + drawerWidth };
  }

  /** The map's own padding: the drawer's width on the right, so getCenter() is the centre of the visible part. */
  function drawerPadding(): PaddingOptions {
    return paddingAround({ around: 0 });
  }

  return {
    start(target) {
      if (started) return;
      started = true;
      if (!userHasMoved) go(target, START);
    },

    go,

    setDrawerWidth(width) {
      if (width === drawerWidth) return;
      drawerWidth = width;
      // Until the start view, the width is only noted: the start applies it in the same jump (spec §6.5).
      if (!started) return;
      if (flight === undefined) {
        map.easeTo({ padding: drawerPadding() });
      } else {
        go(flight.target, { animate: true, userMove: flight.userMove });
      }
    },

    showsWholeLondon: () => shown?.kind === 'london',

    listen() {
      const onMoveStart = (event: object): void => {
        if (isGesture(event)) {
          userHasMoved = true;
          flight = undefined;
        }
        if (isUserMove(event)) shown = undefined;
      };
      const onMoveEnd = (event: object): void => {
        if ('cameraFlight' in event && event.cameraFlight === flight?.token) flight = undefined;
      };
      map.on('movestart', onMoveStart);
      map.on('moveend', onMoveEnd);
      return () => {
        map.off('movestart', onMoveStart);
        map.off('moveend', onMoveEnd);
      };
    },
  };
}
