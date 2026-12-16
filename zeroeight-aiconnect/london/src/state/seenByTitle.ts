// L-2m: the title of the business `Seen by` shows, for the words of a quiet landmark (`Not asked for Pame Gyros`)
// wherever they are written, the map's hover code included, which is not React. Set during the app's render
// (app/useSeenByTitle.ts), before any child reads it; null = all landmarks.
import { copy } from '../copy/en';

let current: string | null = null;

export function setSeenByTitle(title: string | null): void {
  current = title;
}

/** `Not asked yet`, or `Not asked for {business}` while one business is shown. */
export function notAskedWords(): string {
  return current === null ? copy.map.notAsked : copy.seenBy.notAsked(current);
}

/** A quiet landmark's name in its tooltip and focus-list button. */
export function notAskedTitle(title: string): string {
  return current === null
    ? copy.map.notAskedTitle(title)
    : `${title} · ${copy.seenBy.notAsked(current)}`;
}

/** The drawer's line for a quiet landmark. */
export function notAskedLine(landmark: string): string {
  return current === null
    ? copy.empty.notAsked(landmark)
    : copy.seenBy.notAskedLine(landmark, current);
}
