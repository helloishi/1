// Internal data types: what every component works with. Only api/mapAdapter.ts builds them from the contract's raw
// JSON, so when the backend adds aggregates (№3) or public paths (№6) nothing outside the API layer changes.
// Spec §5.3; t:1016, t:1260.

import type { LngLat } from '../lib/coordinates';
import type { LondonDate } from '../lib/dates';

export type Id = number;

/**
 * The TZ's four landmark states (t:1746-1753). 'notAsked' is produced for a landmark with no geo question (L-2 spec
 * §2.10, O-1 option B); every other landmark is 'unknown': the two asked states need №3.
 */
export type LandmarkState = 'unknown' | 'askedInPeriod' | 'askedEarlier' | 'notAsked';

/** A point from GET /points. */
export interface Landmark {
  id: Id;
  /** As the API sends it, possibly null or in Russian (c:532). The UI says `Untitled landmark` for null. */
  title: string | null;
  /** point_category.title as given, e.g. 'famous' (O-21). */
  typeTitle: string | null;
  districtId: Id;
  /** district.title as given, e.g. 'city' (O-21). */
  districtTitle: string | null;
  /** null = cannot be placed (missing or unparseable coordinates; spec §5.5.1). */
  position: LngLat | null;
  /** place_id is set. Drawn like every other landmark; the embedded place is never read (t:1187, t:748). */
  isBusinessPoint: boolean;
  state: LandmarkState;
}

/** A neighbourhood from GET /districts. */
export interface District {
  id: Id;
  title: string | null;
}

/** A landmark type from GET /point_categories: a lookup only (spec §5.2). */
export interface PointCategory {
  id: Id;
  title: string | null;
}

/** A model from GET /llms. `label: null` = an id the list lacks; the UI says `Unknown model` (O-3). */
export interface Model {
  id: Id;
  label: string | null;
  provider: string | null;
  active: boolean;
}

/** A question from GET /questions. Geo questions of a landmark have `landmarkId === landmark.id` (t:1200). */
export interface Question {
  id: Id;
  text: string;
  landmarkId: Id | null;
  /** Not a visibility rule: inactive questions with answers are shown (O-9). */
  active: boolean;
  /** Tag titles as given; never shown, never read as a language (L-2h: the language is `language`). */
  tagTitles: string[];
  /** 1.8.1: the language the question is written in, from our admin; null when the row lacks it. */
  language: QuestionLanguage | null;
  /** 1.8.1: the time window it is asked in; null = no set time. */
  dayphase: QuestionDayphase | null;
  /** 1.8.1: the days it is asked on, known days only, Monday first; [] = none set (read as every day). */
  wdays: Weekday[];
  /** L-2m: its business offering; null = a general question of no business. */
  offeringId: Id | null;
}

/**
 * L-2m: a business of the account seen on the map (`Seen by`): the offerings that are its own, and the landmarks its
 * geo questions are asked from. Only businesses with at least one such landmark are listed.
 */
export interface BusinessPlace {
  id: Id;
  /** null = an untitled place (`Untitled business`). */
  title: string | null;
  offeringIds: ReadonlySet<Id>;
  landmarkIds: ReadonlySet<Id>;
}

/** A /languages row as embedded in a question (contract 1.8.1): `code` such as "english", `title` "English". */
export interface QuestionLanguage {
  id: Id;
  code: string;
  title: string;
}

/** A /dayphases row as embedded in a question (contract 1.8.1): whole hours in UTC (backend answer 140); never across midnight. */
export interface QuestionDayphase {
  id: Id;
  title: string;
  from: number;
  to: number;
}

/** A day of the week as the contract writes it (1.8.1 `wdays[].title`). */
export type Weekday =
  'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';

/** The answer text: 'hidden' is reserved for quote hiding (№12) and never produced on 1.6.0, 1.7.0 or 1.7.1. */
export type AnswerText = { kind: 'shown'; markdown: string } | { kind: 'hidden' };

/** A counted answer: a "question" row with a non-blank text (spec §5.5.3). */
export interface Answer {
  id: Id;
  questionId: Id;
  modelId: Id;
  /** ISO UTC, as sent; used for the newest-first order. */
  createdAt: string;
  /** The Europe/London date of createdAt; periods and every date on screen use it (t:1189, t:1609). */
  londonDate: LondonDate;
  requestText: string | null;
  text: AnswerText;
}

/**
 * A failed answer: a "question" row whose text is null or blank. Left out of every count and list, but said:
 * `{model}: {k} of {n} answers failed and are excluded` (t:285; spec §5.5.3, O-25).
 */
export interface FailedAnswer {
  id: Id;
  questionId: Id;
  modelId: Id;
  londonDate: LondonDate;
}

/** The rows of one question's GET /responses that L-1 uses; other categories are dropped (O-9). */
export interface QuestionResponses {
  /** Newest first: createdAt descending, then id descending (spec §2.2). */
  answers: Answer[];
  failed: FailedAnswer[];
}

/** A place named in an answer. */
export interface Mention {
  id: Id;
  /** 1-based: sorted by position (nulls last), then id. The URL's `m` is this number (O-23). */
  ordinal: number;
  /** The place in the AI's list; null counts for "named" but never for "first 3" (c:60). */
  position: number | null;
  /** The mention's context, shown as plain text: L-2i takes out Markdown emphasis and table pipes (lib/answerPlaces). */
  quote: string | null;
  /** L-2i: the context came from a Markdown table row (it had a `|`); one answer's list prefers a prose quote. */
  quoteFromTable: boolean;
  /** `key`: the place after L-2g name joining (lib/placeNames.placeKey); id and title stay this mention's own. */
  place: { id: Id; key: string; title: string; categoryId: Id | null };
}

export type AnswerMentions =
  /** May be empty: "named nothing", or not extracted yet (B-15). */
  /** `hidden`: the distinct stop-list ids (websites and apps, L-2g §4) this answer named; left out of `mentions`. */
  | { kind: 'mentions'; mentions: Mention[]; hidden: string[] }
  /** /analytics_data/{id}.json answered 404: no analysis yet, a state, not an error (spec §5.7.1). */
  | { kind: 'notAnalysed' };
