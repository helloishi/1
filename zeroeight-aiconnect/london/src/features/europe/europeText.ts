// The Europe view's words (L-2h spec, Words), kept in its lazy chunk so the start bundle does not carry them. The
// switch and the `Outside the map` row are in copy/en.ts (`area`, `outside.onEurope`). PROPOSED L-2h, all of them;
// L-2i (owner, 5 Dec 2026): the line on top, the countries' lists, the zoom controls and the arc under a question filter.
import { copy, joinAnd as and } from '../../copy/en';
import { formatInt, plural as choose } from '../../lib/numbers';

const { question: questions, landmark: landmarks } = copy.plural;

export const europeText = {
  /** The region's accessible name. */
  name: 'Map of Europe with our points outside London',
  /** The London mark: 'London · 214 landmarks'. */
  london: (n: number) => `London · ${landmarks(n)}`,
  /** A point's button, read by screen readers. */
  pointName: (title: string, n: number) => `${title}, ${questions(n)} asked from here`,
  /** The dashed line's label. */
  arc: (n: number, title: string) => `${questions(n)} asked from ${title}`,
  /** L-2i: the line while the point's drawer shows k of its n questions (`q`). */
  arcPicked: (k: number, n: number, title: string) =>
    `Showing ${formatInt(k)} of ${questions(n)} asked from ${title}`,
  /** L-2i, on top, from data: the points with questions and their questions' languages (owner's wording). */
  intro: (titles: readonly string[], languages: readonly string[]) =>
    `Questions asked from ${and(titles)}${languages.length === 0 ? '' : `, in ${and(languages)}`}, about London. Click a point to see them. Answers are in English.`,
  /** L-2i: a point's row under its country. */
  pointRow: (title: string, n: number) => `${title} · ${questions(n)}`,
  countries: 'Countries with points',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  reset: 'Reset view',
  /** The focusable drawing's name: what the keys do. */
  stage: 'Map of Europe: + and − zoom, arrows move, 0 resets',
  /** The point's language mix, from its questions: 'French 2 · English 1'. */
  languageMix: (parts: readonly (readonly [string, number])[]) =>
    parts.map(([title, n]) => `${title} ${formatInt(n)}`).join(' · '),
  france: 'France',
  uk: 'United Kingdom',
  credit: 'Made with Natural Earth.',
  failed: 'The map of Europe could not be loaded.',
  none: 'No points outside London on this map yet.',
  beyond: (k: number) =>
    choose(
      k,
      '1 point outside London has no position or is beyond this map; it is in Outside the map.',
      `${formatInt(k)} points outside London have no position or are beyond this map; they are in Outside the map.`,
    ),
  untitled: 'Untitled point',
};
