// One typed function per endpoint of contract 2.0.0 that the map calls (under /api/v2, parameters without `air_`;
// otherwise unchanged from 1.6.0, whose lines `c:` cites; 2.0.0's optional page/per_page, c:295-320, are never sent,
// so every list comes whole as before; 1.7.0's /facts and /fact_checkings, and 1.7.1's PATCH verdict, are AI check's, never called here, L-2c §0.1,
// L-2d §2.1), with exactly the paths and
// the one parameter the contract lists (c:179-232, c:408-410, c:843-846); each checks the JSON's outer shape, so a
// malformed body fails as an http error. Not called at L-1: /tags, the /analytics_data index and every POST (spec §5.2); L-2m adds /offerings and /places.

import { apiGet, type RequestOptions } from './client';
import type {
  RawAnalytics,
  RawLlm,
  RawNamedRow,
  RawOffering,
  RawPlace,
  RawPoint,
  RawQuestion,
  RawResponse,
} from './contract';
import { ApiError } from './errors';
import type { Id } from './model';

/** GET /points: one call, no parameters (c:199). */
export async function getPoints(options?: RequestOptions): Promise<RawPoint[]> {
  return asList<RawPoint>('/points', await apiGet('/points', options));
}

/** GET /point_categories (c:197). */
export async function getPointCategories(options?: RequestOptions): Promise<RawNamedRow[]> {
  return asList<RawNamedRow>('/point_categories', await apiGet('/point_categories', options));
}

/** GET /districts (c:184). */
export async function getDistricts(options?: RequestOptions): Promise<RawNamedRow[]> {
  return asList<RawNamedRow>('/districts', await apiGet('/districts', options));
}

/** GET /llms (c:186). */
export async function getLlms(options?: RequestOptions): Promise<RawLlm[]> {
  return asList<RawLlm>('/llms', await apiGet('/llms', options));
}

/** GET /questions (c:210). */
export async function getQuestions(options?: RequestOptions): Promise<RawQuestion[]> {
  return asList<RawQuestion>('/questions', await apiGet('/questions', options));
}

/** L-2m: GET /offerings, no parameters: a question's business is its offering's place. */
export async function getOfferings(options?: RequestOptions): Promise<RawOffering[]> {
  return asList<RawOffering>('/offerings', await apiGet('/offerings', options));
}

/** L-2m: GET /places, no parameters: the titles of the businesses in `Seen by`. */
export async function getPlaces(options?: RequestOptions): Promise<RawPlace[]> {
  return asList<RawPlace>('/places', await apiGet('/places', options));
}

/** GET /responses?question_id={id}: exactly that one parameter (c:219, c:408-410). All rows, all time (B-8). */
export async function getResponses(
  questionId: Id,
  options?: RequestOptions,
): Promise<RawResponse[]> {
  const path = `/responses?question_id=${String(questionId)}`;
  return asList<RawResponse>(path, await apiGet(path, options));
}

/** GET /analytics_data/{id}.json, as the contract writes it (c:844; AI check does the same). */
export async function getAnalytics(
  responseId: Id,
  options?: RequestOptions,
): Promise<RawAnalytics> {
  const path = `/analytics_data/${String(responseId)}.json`;
  const json = await apiGet(path, options);
  if (!isObject(json) || !Array.isArray(json.mentions)) throw malformed(path, json);
  return json as unknown as RawAnalytics;
}

// ---------------------------------------------------------------- shape checks

function asList<T>(path: string, json: unknown): T[] {
  if (!Array.isArray(json)) throw malformed(path, json);
  return json as T[];
}

function isObject(json: unknown): json is Record<string, unknown> {
  return typeof json === 'object' && json !== null && !Array.isArray(json);
}

/** A 2xx body that is not the JSON the contract describes is an http error (spec §5.1). */
function malformed(path: string, body: unknown): ApiError {
  return new ApiError('http', 200, path, body);
}
