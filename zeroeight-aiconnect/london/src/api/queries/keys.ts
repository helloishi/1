// The query cache's keys (spec §5.6): one per contract endpoint, per id where the endpoint takes one, and one for
// each of our own static files (the basemap manifest; the borough facts, L-2c §3). A session end discards the API
// data and keeps those, so the map is never rebuilt.
import type { Query } from '@tanstack/react-query';
import type { Id } from '../model';

const ROOT = {
  points: 'points',
  pointCategories: 'pointCategories',
  districts: 'districts',
  llms: 'llms',
  questions: 'questions',
  offerings: 'offerings',
  places: 'places',
  responses: 'responses',
  analytics: 'analytics',
  geoFrame: 'geoFrame',
  boroughFacts: 'boroughFacts',
  boroughLanguages: 'boroughLanguages',
  europe: 'europe',
  namedAreas: 'namedAreas',
} as const;

export const queryKeys = {
  points: [ROOT.points],
  pointCategories: [ROOT.pointCategories],
  districts: [ROOT.districts],
  llms: [ROOT.llms],
  questions: [ROOT.questions],
  /** L-2m: /offerings and /places, for `Seen by`. */
  offerings: [ROOT.offerings],
  places: [ROOT.places],
  responses: (questionId: Id) => [ROOT.responses, questionId],
  /** The prefix of every `responses` key, to read them all at once (seenModels.ts, L-2 spec §2.4). */
  allResponses: [ROOT.responses],
  analytics: (responseId: Id) => [ROOT.analytics, responseId],
  /** The prefix of every `analytics` key: the service panel's "no extracted places yet" count (L-2c §4.2). */
  allAnalytics: [ROOT.analytics],
  geoFrame: [ROOT.geoFrame],
  /** geo/borough-facts.json, our own static file of map context (L-2c §3). */
  boroughFacts: [ROOT.boroughFacts],
  /** geo/borough-languages.json, ONS Census 2021 TS024 (L-2e §4.6). */
  boroughLanguages: [ROOT.boroughLanguages],
  /** geo/europe.json, Natural Earth country shapes (L-2h). */
  europe: [ROOT.europe],
  /** L-2i: lib/namedAreas.data.json, area names with positions from our geo files. */
  namedAreas: [ROOT.namedAreas],
} as const;

/** The selected landmark's chain: while any of these is in flight the line above the map says `Loading answers…`. */
export function isChainQuery(query: Query): boolean {
  const root = query.queryKey[0];
  return root === ROOT.questions || root === ROOT.responses || root === ROOT.analytics;
}

/** What the open drawer shows: its chain, and /points for the landmark's title (screenStates.useDrawerFailures). */
export function isDrawerQuery(query: Query): boolean {
  return query.queryKey[0] === ROOT.points || isChainQuery(query);
}

/** Our own static files: the basemap manifest, the borough facts and languages. A session end keeps them. */
const STATIC_FILES: readonly unknown[] = [
  ROOT.geoFrame,
  ROOT.boroughFacts,
  ROOT.boroughLanguages,
  ROOT.europe,
  ROOT.namedAreas,
];

/** Everything but our own static files: what a session end discards (spec §5.6). */
export function isSessionData(query: Query): boolean {
  return !STATIC_FILES.includes(query.queryKey[0]);
}
