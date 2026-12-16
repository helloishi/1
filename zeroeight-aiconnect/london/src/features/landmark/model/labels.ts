// The words the drawer builds from data (spec §2.2, §3, §5.5): the header's title, meta line, `Asked on …` and its
// one-day view (L-2 §2.3), the Places caption, an answer's service line (t:1531) and an empty intersection's words
// (t:282). Pure: the rules live here, the words in copy/en.ts; a model's label in features/models (L-2 §2.6).

import type { Answer, Id, Landmark, Model, Question } from '../../../api/model';
import { notAskedLine as notAskedLineOf } from '../../../state/seenByTitle';
import { copy } from '../../../copy/en';
import { formatDate, formatDateSeries, type LondonDate } from '../../../lib/dates';
import { modelLabel } from '../../models/modelLabel';
import type { LandmarkView } from '../state/useLandmarkView';
import type { WayOut } from './emptyState';
import type { SliceFilters } from './slice';
import { distinctDates, lastAskedDate, type DefinitionParts } from './summary';

/** Up to this many dates are listed in `Asked on …`; more become a count (t:1843 rule 5, t:1806). */
const LISTED_DATES_MAX = 3;

/** PROPOSED (spec §3): one question in an empty intersection shows this much of its own text. */
const QUESTION_PART_MAX_CHARS = 40;

// ---------------------------------------------------------------- names

/** The title as the API sends it, or `Untitled landmark`; the type is never put in its place (spec §2.2). */
export function landmarkTitle(landmark: Landmark): string {
  return landmark.title ?? copy.landmark.untitled;
}

/** The drawer's files keep importing a model's label from here; the rule itself is features/models/modelLabel.ts. */
export { modelLabel };

/** `{model} · {date}` (t:1531; spec §5.5.2: product name, `web search on` and language wait for data). */
export function serviceLine(answer: Answer, models: readonly Model[] | undefined): string {
  return copy.answer.serviceLine(modelLabel(models, answer.modelId), formatDate(answer.londonDate));
}

// ---------------------------------------------------------------- the landmark header (t:455, t:467, t:1843)

export interface LandmarkHeaderText {
  /** undefined until /points has the landmark: the header shows a placeholder. */
  title: string | undefined;
  /** `{type} · {neighbourhood} · {n answers} · last asked {date}`, with the parts known so far. */
  meta: string;
  /** `Asked on …`, or '' while the chain loads or with no answers in the period. */
  askedOn: string;
  /**
   * The day `Show {date} only` shows (L-2 spec §2.3): the newest answer date of this landmark over all time. Set only
   * beside a non-empty `Asked on …` and while that one-day view is not already on (O-48: none in an empty period).
   */
  oneDay: LondonDate | undefined;
  /**
   * `We haven't asked AI about … yet.`, once that is known; for a landmark asked only about access, the line that says
   * so instead (L-2d §4).
   */
  notAsked: string | undefined;
  /** What the live region says once, when the level has all its data; undefined until then (t:900). */
  announcement: string | undefined;
}

/**
 * Counts, dates and the not-asked sentence wait for the complete chain: a number still growing would mislead.
 * `askedOnlyAboutAccess`: every question of the landmark is about access, so none is shown (L-2d §4).
 */
export function landmarkHeaderText(
  {
    landmark,
    answers,
    complete,
    emptyState,
    places,
    urlState,
    filters,
  }: Pick<
    LandmarkView,
    'landmark' | 'answers' | 'complete' | 'emptyState' | 'places' | 'urlState' | 'filters'
  >,
  askedOnlyAboutAccess = false,
): LandmarkHeaderText {
  const notAskedYet = emptyState?.kind === 'notAsked';
  const title = landmark === undefined ? undefined : landmarkTitle(landmark);
  const lastAsked = complete ? lastAskedDate(answers.all) : undefined;
  const meta = landmarkMeta(
    landmark,
    complete && !notAskedYet ? answers.inPeriod.length : undefined,
    lastAsked,
  );
  const askedOn = complete ? askedOnText(distinctDates(answers.inPeriod)) : '';
  const notAskedLine = askedOnlyAboutAccess ? copy.empty.askedOnlyAboutAccess : notAskedLineOf;
  const notAsked = notAskedYet && title !== undefined ? notAskedLine(title) : undefined;
  // Said once the last part, the Places table, has its data, so no loading text follows it.
  const settled = complete && (notAskedYet || places !== undefined);
  return {
    title,
    meta,
    askedOn,
    oneDay: oneDayToShow({
      lastAsked,
      shown: askedOn !== '' && !notAskedYet,
      oneDayOn: urlState.period === '1d' ? filters.window.to : undefined,
    }),
    notAsked,
    announcement: settled ? (notAsked ?? meta) : undefined,
  };
}

/**
 * `Show {date} only` (L-2 spec §2.3; t:1914, t:1843 rule 5: one check is all questions at one landmark on one day):
 * the newest answer day, unless the `Asked on …` line is not shown or the 1-day view of that very day is on already.
 */
function oneDayToShow({
  lastAsked,
  shown,
  oneDayOn,
}: {
  lastAsked: LondonDate | undefined;
  shown: boolean;
  /** The day of the 1-day period, or undefined for 7 or 30 days. */
  oneDayOn: LondonDate | undefined;
}): LondonDate | undefined {
  if (!shown || lastAsked === undefined || lastAsked === oneDayOn) return undefined;
  return lastAsked;
}

/** Type and district are shown as given, with no capitalisation added (O-21); unknown parts are left out. */
function landmarkMeta(
  landmark: Landmark | undefined,
  answerCount: number | undefined,
  lastAsked: LondonDate | undefined,
): string {
  const parts = [
    landmark?.typeTitle,
    landmark?.districtTitle,
    answerCount === undefined ? undefined : copy.drawer.answersPart(answerCount),
    lastAsked === undefined ? undefined : copy.drawer.lastAskedPart(formatDate(lastAsked)),
  ];
  return copy.drawer.meta(parts.filter((part) => part !== undefined && part !== null));
}

// ---------------------------------------------------------------- dates (spec §5.5.6)

/** Distinct dates, ascending, as the rule words them: one, a few listed, or many counted. */
type DateSeries =
  | { kind: 'one'; date: string }
  | { kind: 'few'; dates: string[] }
  | { kind: 'many'; count: number; last: string };

/** undefined for no dates. A short list carries the year only after its last date, unless the years differ. */
function dateSeries(dates: readonly LondonDate[]): DateSeries | undefined {
  const last = dates.at(-1);
  if (last === undefined) return undefined;
  if (dates.length === 1) return { kind: 'one', date: formatDate(last) };
  if (dates.length <= LISTED_DATES_MAX) return { kind: 'few', dates: formatDateSeries(dates) };
  return { kind: 'many', count: dates.length, last: formatDate(last) };
}

/** `Asked on …` over distinct dates, ascending; '' for none. */
function askedOnText(dates: readonly LondonDate[]): string {
  const series = dateSeries(dates);
  if (series === undefined) return '';
  if (series.kind === 'one') return copy.drawer.askedOnOne(series.date);
  if (series.kind === 'few') return copy.drawer.askedOnFew(series.dates);
  return copy.drawer.askedOnMany(series.count, series.last);
}

/** The Places caption: the denominator stated in full (t:1384), its dates by the same rule. */
export function placesDefinition(
  definition: DefinitionParts,
  models: readonly Model[] | undefined,
): string {
  const series = dateSeries(definition.dates);
  return copy.places.definition(
    definition.answers,
    definition.modelIds.map((id) => modelLabel(models, id)),
    definition.questions,
    series === undefined ? '' : captionDates(series),
  );
}

function captionDates(series: DateSeries): string {
  if (series.kind === 'many') return copy.places.dates.counted(series.count, series.last);
  return copy.places.dates.listed(series.kind === 'one' ? [series.date] : series.dates);
}

// ---------------------------------------------------------------- the empty intersection (t:282)

export interface IntersectionWords {
  /** One part per model in `llm` (its label), then the questions part when `q` is set. */
  parts: readonly string[];
  modelPart: (modelId: Id) => string;
  questionsPart: string;
}

export function intersectionWords(
  filters: Pick<SliceFilters, 'llm' | 'q'>,
  models: readonly Model[] | undefined,
  geoQuestions: readonly Question[] | undefined,
): IntersectionWords {
  const modelPart = (modelId: Id) => modelLabel(models, modelId);
  const questionsPart = questionsWords(
    filters.q.map((id) => geoQuestions?.find((question) => question.id === id)?.text ?? ''),
  );
  return {
    parts: [...filters.llm.map(modelPart), ...(filters.q.length > 0 ? [questionsPart] : [])],
    modelPart,
    questionsPart,
  };
}

/** `Remove {part}`, `Add {model}` or `Show 30 days`. */
export function wayOutLabel(wayOut: WayOut, words: IntersectionWords): string {
  if (wayOut.kind === 'removeModel') return copy.empty.remove(words.modelPart(wayOut.modelId));
  if (wayOut.kind === 'addModel') return copy.empty.addModel(words.modelPart(wayOut.modelId));
  if (wayOut.kind === 'removeQuestions') return copy.empty.remove(words.questionsPart);
  return copy.empty.show30;
}

/**
 * PROPOSED (spec §3): one question as its own text, cut to 40 characters (code points, so emoji and accents stay
 * whole); several as a count.
 */
function questionsWords(texts: readonly string[]): string {
  const [only, ...others] = texts;
  if (only === undefined || others.length > 0) return copy.plural.question(texts.length);
  return cutQuestion(only);
}

/**
 * One question's text cut to 40 characters, then '…' (code points, so emoji and accents stay whole): an empty
 * intersection, the concentration line and the service panel (L-2c §4.2, §4.6) all cut the same way.
 */
export function cutQuestion(text: string): string {
  const chars = Array.from(text);
  if (chars.length <= QUESTION_PART_MAX_CHARS) return text;
  return copy.empty.questionCut(chars.slice(0, QUESTION_PART_MAX_CHARS).join(''));
}
