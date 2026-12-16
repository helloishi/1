// Raw JSON types of the contract in force, 2.0.0 (config.ts CONTRACT_VERSION). 2.0.0 only renamed: no `air_` prefix on
// any field (air_place_id -> place_id, air_question_id -> question_id, air_llm_id -> llm_id, base_air_response_id ->
// base_response_id, ...; 2.0.0 c:5), and every endpoint the map reads is otherwise as in 1.6.0, whose lines the `c:`
// refs cite (plus a question's `language`, `dayphase` and `wdays` of 1.8.1). Field names exactly as 2.0.0 writes them
// (checked against its samples: /points c:663-703, /responses c:720-786, /questions c:787-900, /offerings c:624-633,
// /analytics_data/:id recognized c:1233-1265); only api/mapAdapter.ts and api/endpoints.ts may import them (lint).
// Fields L-1 must never use are left out on purpose: a point's `place` (t:748), `findings[]` (t:484), a question's
// `own`, and 1.8.1's `point_category.image`. L-2m (owner, 6 Dec 2026): a question's `offering_id` is read, with
// /offerings and /places, for one thing only: the map seen by one business (`as`) (files under /uploads: never read or
// requested, the owner decides later). Spec §5.2.

/** A lookup row: districts (c:34-37, sample c:304-312) and point categories (c:80-83, sample c:341-355). */
export interface RawNamedRow {
  id: number;
  title: string | null; // nullable column (c:35, c:81)
  created_at: string;
  updated_at: string;
}

/** GET /points (c:199; schema c:85-93; sample c:357-392). */
export interface RawPoint {
  id: number;
  title: string | null; // c:86, nullable
  lat: string | number | null; // decimal (c:90), sent as a string (c:371, c:523; t:1184)
  lng: string | number | null; // c:91
  point_category_id: number; // c:87
  district_id: number; // c:88
  place_id: number | null; // c:89, a business point when not null
  point_category?: RawNamedRow; // embedded in the sample (c:383-388)
  district?: RawNamedRow; // embedded in the sample (c:365-370)
}

/** GET /llms (c:186; schema c:45-50; sample c:314-328). */
export interface RawLlm {
  id: number;
  active: boolean; // c:48
  model: string | null; // c:47, nullable
  provider: string | null; // c:46, nullable
}

/** A tag embedded in a question (sample c:483-489; catalog c:700-716; schema c:157-161). */
export interface RawTag {
  id: number;
  comments: string | null; // c:159, nullable
  created_at: string;
  title: string; // c:158, not null
  updated_at: string;
}

/** GET /questions (c:210; schema c:104-111; sample c:475-538). */
export interface RawQuestion {
  id: number;
  text: string; // c:105, not null
  active: boolean; // c:106
  tags: RawTag[]; // c:482-490
  point_id?: number | null; // column nullable (c:111); key missing on non-geo sample rows (c:477-504)
  point?: RawPoint | null; // present = geo question (c:539); never read: the geo test is point_id alone
  created_at?: string; // missing on the geo sample row (c:505-537)
  /** 1.8.1: the language the question is written in (a /languages row); `language_id` is NOT NULL. */
  language?: RawLanguage | null;
  /** 1.8.1: present = the question is asked in that time window ("dayphased"); absent on most rows. */
  dayphase?: RawDayphase | null;
  /** 1.8.1: the days of the week the automation asks it, set in the owner's admin; may be []. */
  wdays?: RawWday[] | null;
  /** L-2m: the business offering the question belongs to (schema `questions.offering_id`); null = a general one. */
  offering_id?: number | null;
}

/** L-2m: GET /offerings row (contract sample "/api/v2/offerings"): what a business offers, with its place. */
export interface RawOffering {
  id: number;
  place_id: number | null;
  title: string | null;
}

/** L-2m: GET /places row (contract sample "/api/v2/places"): the account's businesses. Only id and title are read. */
export interface RawPlace {
  id: number;
  title: string | null;
}

/** 1.8.1 GET /languages row, embedded in a question (`code` "english", "french"). */
export interface RawLanguage {
  id: number;
  code: string;
  title: string;
}

/** 1.8.1 GET /dayphases row, embedded in a question: `from`/`to` are UTC hours (backend answer 140). */
export interface RawDayphase {
  id: number;
  title: string;
  from: number;
  to: number;
}

/** 1.8.1 a weekday of a question: `title` lower-case, e.g. "friday". */
export interface RawWday {
  id: number;
  title: string;
}

/** GET /responses?question_id={id} (c:219; parameters c:408-410; schema c:120-135; sample c:411-467). */
export interface RawResponse {
  id: number;
  base_response_id: number | null; // c:133
  created_at: string; // ISO UTC
  request_text: string | null; // c:125
  response_text: string | null; // Markdown (c:417, c:428, c:439)
  question_id: number | null; // c:123
  llm_id: number; // c:124, not null
  category: string | null; // c:121; values c:468-473
}

/** The place an analysis recognised in an answer (sample c:863-867; schema c:113-118). */
export interface RawRecognized {
  id: number;
  category_id: number | null; // c:118, nullable
  title: string; // c:114, not null
}

/** One mention of a place in an answer (sample c:858-909; schema c:58-64). */
export interface RawMention {
  id: number;
  position: number | null; // c:60, the place in the AI's list; nullable
  context: string | null; // c:61, the quote; nullable
  recognized: RawRecognized;
}

/** GET /analytics_data/{responseId}.json (c:180, c:843-846; sample c:847-944). */
export interface RawAnalytics {
  id: number;
  mentions: RawMention[]; // c:858-909
}
