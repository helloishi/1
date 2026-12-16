// One Escape key press closes one thing, top-most first: the `How we count` sheet (a modal), then the Display popover
// or the service panel, then the narrow-width panel overlay, then the About disclosure, then a drawer level, then the
// tour card, then a town centre's card (spec §4.4, §2.3; L-2 spec §2.8; L-2c §4.2, §4.3, §4.7; L-2d §3.9). Each closable thing registers its layer; one
// document listener decides.
import { useEffect, useRef } from 'react';

export type EscapeLayer =
  | 'methodology'
  | 'compare'
  | 'postcard'
  | 'display'
  | 'share'
  | 'servicePanel'
  | 'panelOverlay'
  | 'about'
  | 'drawer'
  | 'replay'
  | 'tour'
  | 'townCentre';

/**
 * Higher closes first. The Display popover and the service panel are open only while focus or the pointer is in them,
 * so each is always the thing the user is in (L-2 spec §2.8). The `How we count` sheet is modal, so nothing else can
 * be in use while it is open (L-2c §4.7 asked for About's level; above everything is what a modal needs). The tour
 * card closes last: Escape closes the drawer first, then the card (L-2c §4.3). A town centre's card sits after the tour
 * card (L-2d §3.9); the two are never open together.
 */
const PRIORITY: Record<EscapeLayer, number> = {
  methodology: 5,
  // L-2e §4.7, §4.11: modal sheets, like `How we count`; never open together with it.
  compare: 5,
  postcard: 5,
  display: 4,
  // L-2e §4.10: `Share ▾`, a popover like Display.
  share: 4,
  servicePanel: 4,
  panelOverlay: 3,
  about: 2,
  // L-2e §4.1: a running Answer Replay stops before the drawer goes up a level.
  replay: 1.5,
  drawer: 1,
  tour: 0,
  townCentre: -1,
};

/**
 * The drawer ignores Escape while focus is in a text input, where Escape belongs to the field (spec §4.4); so does
 * every layer below it (the tour card), or Escape in an empty Search field would end the tour while the drawer stays
 * open, the reverse of "the drawer first, then the card" (L-2c §4.3).
 */
const IGNORED_WHILE_TYPING: ReadonlySet<EscapeLayer> = new Set([
  'drawer',
  'replay',
  'tour',
  'townCentre',
]);

interface Registration {
  layer: EscapeLayer;
  close: () => void;
}

const registrations = new Set<Registration>();

function onKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || event.defaultPrevented) return;
  const typing = isTextInput(event.target);
  let top: Registration | undefined;
  for (const registration of registrations) {
    if (typing && IGNORED_WHILE_TYPING.has(registration.layer)) continue;
    if (top === undefined || PRIORITY[registration.layer] > PRIORITY[top.layer]) top = registration;
  }
  if (top === undefined) return;
  event.preventDefault();
  top.close();
}

function isTextInput(target: EventTarget | null): boolean {
  if (target instanceof HTMLTextAreaElement) return true;
  if (!(target instanceof HTMLInputElement)) return false;
  return ['text', 'search', 'email', 'url', 'tel', 'number', 'password'].includes(target.type);
}

/** While `active`, Escape calls `close` when this layer is the top-most one open. */
export function useEscapeLayer(layer: EscapeLayer, active: boolean, close: () => void): void {
  const latestClose = useRef(close);
  useEffect(() => {
    latestClose.current = close;
  });

  useEffect(() => {
    if (!active) return;
    const registration: Registration = {
      layer,
      close: () => {
        latestClose.current();
      },
    };
    if (registrations.size === 0) document.addEventListener('keydown', onKeyDown);
    registrations.add(registration);
    return () => {
      registrations.delete(registration);
      if (registrations.size === 0) document.removeEventListener('keydown', onKeyDown);
    };
  }, [layer, active]);
}
