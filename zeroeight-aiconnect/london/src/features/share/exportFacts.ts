// What the postcard and the print may say about a landmark (L-2e §4.11, §4.12), from the drawer's own view of it
// (state/useLandmarkView: the same cached /questions, /responses, /analytics_data and /llms): names, counts, models,
// dates, the filter in words and the view's address. Never answer text or quotes, nothing about access. Pure.
import type { Id, Model, Question } from '../../api/model';
import { copy } from '../../copy/en';
import { formatRange, type LondonDate } from '../../lib/dates';
import { COMPARE_MIN } from '../../lib/sampleRules';
import type { LngLat } from '../../lib/coordinates';
import type { SortValue } from '../../state/urlSchema';
import { concentration } from '../landmark/model/agreement';
import { cutQuestion, modelLabel } from '../landmark/model/labels';
import { effectiveSort, sortPlaces } from '../landmark/model/placesOrder';
import type { NamedPlace, PlacesSummary } from '../landmark/model/summary';

export interface ExportFacts {
  title: string;
  position: LngLat | undefined;
  /** N: the analysed answers of the slice, the denominator of every fraction. */
  answers: number;
  /** Slice answers not analysed yet, left out. */
  notAnalysed: number;
  /** In the Places table's order (the URL's sort). */
  places: readonly NamedPlace[];
  /** The concentration line, from 24 analysed answers and three places; undefined otherwise. */
  concentration: string | undefined;
  /** The models present in the analysed answers, by label. */
  models: readonly string[];
  /** `24 Nov – 30 Nov 2026`. */
  range: string;
  /** One picked question cut to 40 characters, `{k} questions`, or undefined for all (postcard). */
  questionShort: string | undefined;
  /** The picked questions verbatim (print); [] for all. */
  questionsFull: readonly string[];
}

export interface ExportInput {
  title: string;
  position: LngLat | undefined;
  places: PlacesSummary;
  models: readonly Model[] | undefined;
  geoQuestions: readonly Question[] | undefined;
  q: readonly Id[];
  sort: SortValue;
  fractions: boolean;
  window: { from: LondonDate; to: LondonDate };
}

export function exportFacts(input: ExportInput): ExportFacts {
  const { places, q, geoQuestions } = input;
  const questionsFull = q.flatMap((id) => {
    const text = geoQuestions?.find((question) => question.id === id)?.text;
    return text === undefined ? [] : [text];
  });
  const [only, ...others] = questionsFull;
  const questionShort =
    q.length === 0
      ? undefined
      : only !== undefined && others.length === 0
        ? cutQuestion(only)
        : copy.plural.question(q.length);
  const share =
    places.analysedCount >= COMPARE_MIN ? concentration(places.analysed, places.rows) : undefined;
  return {
    title: input.title,
    position: input.position,
    answers: places.analysedCount,
    notAnalysed: places.notAnalysedCount,
    places: sortPlaces(places.rows, effectiveSort(input.sort, input.fractions)),
    concentration:
      share === undefined
        ? undefined
        : copy.postcard.concentration(
            share.k,
            share.n,
            q.length === 1 && only !== undefined ? cutQuestion(only) : undefined,
          ),
    models: places.definition.modelIds.map((id) => modelLabel(input.models, id)),
    range: formatRange(input.window.from, input.window.to),
    questionShort,
    questionsFull,
  };
}

/**
 * The address of this view with `to` written out, so the card or sheet points at the same answers later (§4.11,
 * §4.12). Commas stay literal, as the TZ's links read (t:291).
 */
export function viewUrl(href: string, to: LondonDate): string {
  const url = new URL(href);
  url.searchParams.set('to', to);
  return url.toString().replace(/%2C/gi, ',');
}
