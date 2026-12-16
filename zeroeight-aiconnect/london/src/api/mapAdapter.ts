// Raw contract JSON (2.0.0: 1.8.1 without the `air_` prefix; as 1.6.0 for every endpoint the map reads, plus a question's language, day phase and days) → internal types. The only file that knows contract field names (t:1016, t:1260); pure
// functions, no React. When the backend adds /map/* aggregates (№3) or public paths (№6), this file and
// endpoints.ts change and nothing else does. Spec §5.2, §5.3, §5.5.3; the landmark state, L-2 spec §2.10.

import { copy } from '../copy/en';
import { withoutAccessClaims } from '../lib/accessText';
import { cleanQuote } from '../lib/answerPlaces';
import { toPosition } from '../lib/coordinates';
import { londonDate } from '../lib/dates';
import { memoLast } from '../lib/memoLast';
import { placeKey, stopEntryOf } from '../lib/placeNames';
import { isWeekday, weekdayOrder } from '../lib/language';
import type {
  RawAnalytics,
  RawDayphase,
  RawLanguage,
  RawLlm,
  RawMention,
  RawNamedRow,
  RawOffering,
  RawPlace,
  RawPoint,
  RawQuestion,
  RawResponse,
  RawWday,
} from './contract';
import { titlesById } from './lookups';
import type {
  Answer,
  AnswerMentions,
  BusinessPlace,
  District,
  FailedAnswer,
  Id,
  Landmark,
  LandmarkState,
  Mention,
  Model,
  PointCategory,
  Question,
  QuestionDayphase,
  QuestionLanguage,
  QuestionResponses,
  Weekday,
} from './model';
import { compareNewestFirst } from './order';

/**
 * Titles by id from the reference lists, for points whose embedded objects are missing (spec §5.2), and the landmarks
 * that have a geo question (L-2 spec §2.10); undefined while /questions loads or after it failed.
 */
interface LandmarkLookups {
  typeTitles: ReadonlyMap<Id, string | null>;
  districtTitles: ReadonlyMap<Id, string | null>;
  withGeoQuestion: ReadonlySet<Id> | undefined;
}

/** The only response category that is an answer for the map; the others are AI check conversations (O-9, c:468). */
const ANSWER_CATEGORY = 'question';

/** A counted response row: its text is known to be non-blank. */
type CountedResponse = RawResponse & { response_text: string };

// ---------------------------------------------------------------- reference lists

export function toDistrict(raw: RawNamedRow): District {
  return { id: raw.id, title: raw.title };
}

export function toPointCategory(raw: RawNamedRow): PointCategory {
  return { id: raw.id, title: raw.title };
}

/** `label` is the `model` string exactly as sent, e.g. 'gpt-4o' (O-3). Visibility follows answers, not `active`. */
export function toModel(raw: RawLlm): Model {
  return { id: raw.id, label: raw.model, provider: raw.provider, active: raw.active };
}

// ---------------------------------------------------------------- points

/**
 * Every point as a landmark, titles filled from the reference lists and the state from the adapted questions (any of
 * the three may still be loading or have failed). Memoised on its four inputs, so every hook that asks gets the same
 * Landmark objects until one of them changes.
 */
export const toLandmarks = memoLast(
  (
    points: readonly RawPoint[],
    categories: readonly PointCategory[] | undefined,
    districts: readonly District[] | undefined,
    questions: readonly Question[] | undefined,
  ): Landmark[] => {
    const lookups: LandmarkLookups = {
      typeTitles: titlesById(categories),
      districtTitles: titlesById(districts),
      withGeoQuestion: questions === undefined ? undefined : landmarksWithGeoQuestion(questions),
    };
    return points.map((raw) => toLandmark(raw, lookups));
  },
);

/**
 * A point as a landmark. Type and district titles come from the embedded objects, else from the reference lists.
 * A null title stays null (the UI says `Untitled landmark`); `place` is never read (t:748).
 */
function toLandmark(raw: RawPoint, lookups: LandmarkLookups): Landmark {
  return {
    id: raw.id,
    title: raw.title,
    typeTitle: raw.point_category?.title ?? lookups.typeTitles.get(raw.point_category_id) ?? null,
    districtId: raw.district_id,
    districtTitle: raw.district?.title ?? lookups.districtTitles.get(raw.district_id) ?? null,
    position: toPosition(raw.lat, raw.lng),
    isBusinessPoint: raw.place_id !== null,
    state: landmarkState(raw.id, lookups.withGeoQuestion),
  };
}

/**
 * O-1 option B (L-2 spec §2.10, O-43): a landmark with no geo question is `notAsked`; every other one stays `unknown`,
 * never called asked, since a question may have no answers. All `unknown` without /questions. The asked states need
 * №3, which changes only this function.
 */
function landmarkState(id: Id, withGeoQuestion: ReadonlySet<Id> | undefined): LandmarkState {
  if (withGeoQuestion === undefined) return 'unknown';
  return withGeoQuestion.has(id) ? 'unknown' : 'notAsked';
}

/** The ids of the landmarks some question is asked from: a geo question's point_id (c:111, c:539). */
function landmarksWithGeoQuestion(questions: readonly Question[]): Set<Id> {
  const ids = new Set<Id>();
  for (const { landmarkId } of questions) if (landmarkId !== null) ids.add(landmarkId);
  return ids;
}

// ---------------------------------------------------------------- questions

/** `landmarkId` is point_id alone: missing, null and other ids all mean "not this landmark" (t:1200). */
export function toQuestion(raw: RawQuestion): Question {
  const tagTitles = raw.tags.map((tag) => tag.title);
  return {
    id: raw.id,
    text: raw.text,
    landmarkId: raw.point_id ?? null,
    active: raw.active,
    tagTitles,
    // 1.8.1: read defensively, a malformed value is "not given".
    language: toLanguage(raw.language),
    dayphase: toDayphase(raw.dayphase),
    wdays: toWeekdays(raw.wdays),
    offeringId: typeof raw.offering_id === 'number' ? raw.offering_id : null,
  };
}

// ---------------------------------------------------------------- businesses (L-2m)

/**
 * The businesses of `Seen by`: each place whose offerings have a geo question, with those offerings and the landmarks
 * the questions are asked from; en-GB title order, untitled last. Access questions count too: they are asked there.
 */
export function toBusinessPlaces(
  places: readonly RawPlace[],
  offerings: readonly RawOffering[],
  questions: readonly Question[],
): BusinessPlace[] {
  const placeOfOffering = new Map<Id, Id>();
  for (const offering of offerings) {
    if (typeof offering.place_id === 'number') {
      placeOfOffering.set(offering.id, offering.place_id);
    }
  }
  const landmarks = new Map<Id, Set<Id>>();
  for (const question of questions) {
    if (question.offeringId === null || question.landmarkId === null) continue;
    const placeId = placeOfOffering.get(question.offeringId);
    if (placeId === undefined) continue;
    const ids = landmarks.get(placeId) ?? new Set<Id>();
    ids.add(question.landmarkId);
    landmarks.set(placeId, ids);
  }
  const result: BusinessPlace[] = [];
  for (const place of places) {
    const landmarkIds = landmarks.get(place.id);
    if (landmarkIds === undefined) continue;
    const offeringIds = new Set<Id>();
    for (const [offeringId, placeId] of placeOfOffering) {
      if (placeId === place.id) offeringIds.add(offeringId);
    }
    const title =
      typeof place.title === 'string' && place.title.trim() !== '' ? place.title.trim() : null;
    result.push({ id: place.id, title, offeringIds, landmarkIds });
  }
  return result.sort(
    (a, b) =>
      (a.title === null ? 1 : 0) - (b.title === null ? 1 : 0) ||
      (a.title ?? '').localeCompare(b.title ?? '', 'en-GB') ||
      a.id - b.id,
  );
}

/** 1.8.1 `language`: needs an integer id and non-blank code and title; anything else is "not given". */
function toLanguage(raw: RawLanguage | null | undefined): QuestionLanguage | null {
  if (raw == null || !Number.isSafeInteger(raw.id)) return null;
  if (!isNonBlank(raw.code) || !isNonBlank(raw.title)) return null;
  return { id: raw.id, code: raw.code.trim().toLowerCase(), title: raw.title.trim() };
}

/** 1.8.1 `dayphase`: an integer id, a title and whole hours 0–24; absent or malformed = no set time. */
function toDayphase(raw: RawDayphase | null | undefined): QuestionDayphase | null {
  if (raw == null || !Number.isSafeInteger(raw.id) || !isNonBlank(raw.title)) return null;
  if (!isHour(raw.from) || !isHour(raw.to)) return null;
  return { id: raw.id, title: raw.title.trim(), from: raw.from, to: raw.to };
}

/** 1.8.1 `wdays`: the known day titles, once each, Monday first; the ids are not read (their meaning is not stated). */
function toWeekdays(raw: readonly RawWday[] | null | undefined): Weekday[] {
  if (!Array.isArray(raw)) return [];
  const days = new Set<Weekday>();
  for (const day of raw as readonly (RawWday | null)[]) {
    const title = typeof day?.title === 'string' ? day.title.trim().toLowerCase() : '';
    if (isWeekday(title)) days.add(title);
  }
  return weekdayOrder(days);
}

function isNonBlank(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

function isHour(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 24;
}

// ---------------------------------------------------------------- responses (spec §5.5.3)

/**
 * Counted: category "question" and a text with non-whitespace content. Exported because spec §5.5.3 names it as the
 * one counting rule (O-9, O-25 change it here).
 */
export function isCountedResponse(raw: RawResponse): raw is CountedResponse {
  return raw.category === ANSWER_CATEGORY && hasText(raw.response_text);
}

/** Failed: category "question" with a null or blank text; excluded, but said (t:285, O-25). */
function isFailedResponse(raw: RawResponse): boolean {
  return raw.category === ANSWER_CATEGORY && !hasText(raw.response_text);
}

/**
 * A counted row as an answer. `questionId` is the id the list was requested for (c:410): the list's membership is
 * defined by that parameter, whatever the row's own nullable question_id says.
 */
function toAnswer(raw: CountedResponse, questionId: Id): Answer {
  return {
    id: raw.id,
    questionId,
    modelId: raw.llm_id,
    createdAt: raw.created_at,
    londonDate: londonDate(raw.created_at),
    requestText: raw.request_text,
    // L-2d §4: a sentence that names access is replaced by a marker (lib/accessText.ts), here, before every use.
    text: {
      kind: 'shown',
      markdown: withoutAccessClaims(raw.response_text, copy.answer.accessRemoved),
    },
  };
}

function toFailedAnswer(raw: RawResponse, questionId: Id): FailedAnswer {
  return {
    id: raw.id,
    questionId,
    modelId: raw.llm_id,
    londonDate: londonDate(raw.created_at),
  };
}

/** One question's GET /responses rows: counted answers newest first, failed answers, other categories dropped. */
export function toQuestionResponses(
  rows: readonly RawResponse[],
  questionId: Id,
): QuestionResponses {
  return {
    answers: rows
      .filter(isCountedResponse)
      .map((row) => toAnswer(row, questionId))
      .sort(compareNewestFirst),
    failed: rows.filter(isFailedResponse).map((row) => toFailedAnswer(row, questionId)),
  };
}

// ---------------------------------------------------------------- mentions

/** Mentions in ordinal order: by position (nulls last), then id; ordinals are 1-based (O-23). */
export function toMentions(raw: RawAnalytics): AnswerMentions {
  const hidden = new Set<string>();
  const kept = [...raw.mentions].sort(compareMentions).filter((mention) => {
    const stop = stopEntryOf(mention.recognized.title);
    if (stop !== null) hidden.add(stop);
    return stop === null;
  });
  const mentions: Mention[] = kept.map((mention, index) => ({
    id: mention.id,
    ordinal: index + 1,
    position: mention.position,
    // L-2i: plain words first (no ** or table pipes), then the access filter on those words.
    quote: plainQuote(mention.context),
    quoteFromTable: mention.context?.includes('|') ?? false,
    place: {
      id: mention.recognized.id,
      key: placeKey(mention.recognized.title, mention.recognized.id),
      title: mention.recognized.title,
      categoryId: mention.recognized.category_id,
    },
  }));
  return { kind: 'mentions', mentions, hidden: [...hidden] };
}

/** L-2i: a mention's context as plain words (lib/answerPlaces.cleanQuote), then the access filter; empty → null. */
function plainQuote(context: string | null): string | null {
  const plain = context === null ? '' : cleanQuote(context);
  return plain === '' ? null : withoutAccessClaims(plain, copy.answer.accessRemoved);
}

/** /analytics_data/{id}.json answered 404: no analysis yet (spec §5.7.1, B-15). */
export const NOT_ANALYSED: AnswerMentions = { kind: 'notAnalysed' };

function compareMentions(a: RawMention, b: RawMention): number {
  if (a.position !== b.position) {
    if (a.position === null) return 1;
    if (b.position === null) return -1;
    return a.position - b.position;
  }
  return a.id - b.id;
}

function hasText(text: string | null): text is string {
  return text !== null && text.trim() !== '';
}
