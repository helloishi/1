// Which camera moves are the user's, the only ones that write `view` (spec §6.5; t:1568): a gesture, whose events
// carry the browser event, or a move made for the user, whose MapLibre event data says `userMove: true`. The camera
// (camera.ts) sets it from MoveOptions; raw MapLibre calls such as the zoom buttons pass USER_MOVE.

/** Event data for a raw MapLibre camera call made on the user's behalf (camera.ts moves use MoveOptions). */
export const USER_MOVE = { userMove: true } as const;

/** A drag, wheel, pinch, double click or key press. */
export function isGesture(event: object): boolean {
  return 'originalEvent' in event && event.originalEvent !== undefined;
}

export function isUserMove(event: object): boolean {
  return isGesture(event) || ('userMove' in event && event.userMove === true);
}
