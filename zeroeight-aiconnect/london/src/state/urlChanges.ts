// What a URL change means to the parts of the screen that react to the change itself rather than to the new state:
// the narrow-width panel overlay closes when a landmark is chosen in it, or a neighbourhood chosen or cleared, so the
// map shows the result (spec §2.3; L-2 spec §2.5.2). Pure.
import type { UrlChange } from './urlState';

export type Choice = 'landmark' | 'neighbourhood';

/**
 * A landmark chosen (`anchor` set to a new value), or else a neighbourhood chosen or cleared (`hood` changed, to a
 * value or to none: `Whole London` clears it).
 */
export function choiceIn({ previous, current }: UrlChange): Choice | undefined {
  if (current.anchor !== undefined && current.anchor !== previous.anchor) return 'landmark';
  if (current.hood !== previous.hood) return 'neighbourhood';
  return undefined;
}
