// The tour's stops (L-2c §4.3; Q-13 night default, 30 Nov 2026): production landmarks chosen by their exact title in
// /points, each with the one sentence it shows. A stop whose title is not on the map is left out, so on the mock
// (other titles) the tour simply hides. The one place to change the stops; the owner reviews them on staging.

/**
 * What a stop says, all from its loaded answers (templates in copy/en.ts `tour`):
 * - `summary`: `At {landmark}, AI named {places} places in {answers} answers.`
 * - `topPlace`: `{place} was named in {named} of {answers} answers here.`
 * - `agreement`: two models compared, as in `Where models disagree` (24 answers each).
 * - `concentration`: `At {landmark}, 3 places were named in {k} of {N} answers.` (24 answers).
 */
export type StopKind = 'summary' | 'topPlace' | 'agreement' | 'concentration';

export interface TourStop {
  /** The landmark's title exactly as /points sends it (trimmed and case-insensitive when matched). */
  title: string;
  kind: StopKind;
}

/** In order. The closing stop (`Pick any landmark …`) follows them; it is not a landmark. */
export const TOUR_STOPS: readonly TourStop[] = [
  { title: 'Seven Dials', kind: 'summary' },
  { title: 'Borough Market', kind: 'topPlace' },
  { title: 'Camden Market', kind: 'agreement' },
  { title: 'Brixton Village', kind: 'concentration' },
  { title: 'Greenwich Market', kind: 'topPlace' },
  { title: 'Richmond Station', kind: 'summary' },
];

/** With fewer stops than this that can be filled, the card says `Not enough answers yet for a tour.` */
export const TOUR_MIN_STOPS = 3;
