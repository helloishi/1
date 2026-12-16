// What the service panel lists (L-2c §4.2), built from snapshots of what this session has loaded: empty answers by
// model with their questions and dates, answers with no extracted places yet, model ids /llms lacks, landmarks without
// a title or off the map, failed requests; and the panel's coverage line. Nothing here loads anything (Q-11 night
// default (c)): the lists grow as landmarks are opened. Pure, no React; every count is a count, never a percentage.
import type { Id, Landmark, Model, Question, QuestionResponses } from '../../../api/model';
import type { LondonDate } from '../../../lib/dates';
import { sortedIds } from '../../../lib/ids';

/** One question's GET /responses as the cache holds it. */
export interface CachedResponses {
  questionId: Id;
  responses: QuestionResponses;
}

/** A query in error: the request path (ApiError.path), its status (0 = no answer) and when it failed (ms). */
export interface FailedRequest {
  endpoint: string;
  status: number;
  at: number;
}

export interface ProblemInput {
  responses: readonly CachedResponses[];
  /** Answers whose /analytics_data answered 404 ("no analysis yet", B-15). */
  notAnalysed: number;
  /** undefined while /questions has not loaded. */
  questions: readonly Question[] | undefined;
  /** undefined while /llms has not loaded: then no model can be called "not in /llms". */
  models: readonly Model[] | undefined;
  landmarks: readonly Landmark[] | undefined;
  /** The landmarks under `Outside the map` (map/frame.placeLandmarks); undefined until /points and the manifest. */
  outside: readonly Landmark[] | undefined;
  failedRequests: readonly FailedRequest[];
}

/** One question with empty answers from one model: its text (undefined if /questions lacks it) and the dates. */
export interface EmptyQuestion {
  questionId: Id;
  text: string | undefined;
  /** Distinct Europe/London dates, ascending. */
  dates: LondonDate[];
}

/** `{model}: {k} of {n} answers empty`: k empty "question" rows of n, over every loaded /responses. */
export interface ModelEmpty {
  modelId: Id;
  empty: number;
  total: number;
  questions: EmptyQuestion[];
}

export interface Problems {
  /** By model id; only models with at least one empty answer. */
  emptyByModel: ModelEmpty[];
  notAnalysed: number;
  /** Ids seen in answers that /llms lacks, ascending. */
  unknownModels: Id[];
  /** Landmarks whose title is null, by id. */
  untitled: Id[];
  /** Landmarks that cannot be placed (no position, or outside the frame), in /points order. */
  offMap: Landmark[];
  /** Newest first, at most FAILED_REQUESTS_MAX. */
  failedRequests: FailedRequest[];
}

/** The panel lists at most this many failed requests (L-2c §4.2). */
export const FAILED_REQUESTS_MAX = 20;

export function collectProblems(input: ProblemInput): Problems {
  return {
    emptyByModel: emptyByModel(input.responses, input.questions),
    notAnalysed: input.notAnalysed,
    unknownModels: unknownModels(input.responses, input.models),
    untitled: (input.landmarks ?? []).filter((l) => l.title === null).map((l) => l.id),
    offMap: [...(input.outside ?? [])],
    failedRequests: [...input.failedRequests]
      .sort((a, b) => b.at - a.at)
      .slice(0, FAILED_REQUESTS_MAX),
  };
}

/**
 * The n of `Service · {n}`: one per row the panel shows at its top level, i.e. one per model with empty answers, one
 * per failed request, and one each for the not-analysed, unknown-model, untitled and off-map rows when non-empty.
 */
export function problemCount(problems: Problems): number {
  const flags = [
    problems.notAnalysed > 0,
    problems.unknownModels.length > 0,
    problems.untitled.length > 0,
    problems.offMap.length > 0,
  ];
  return (
    problems.emptyByModel.length + problems.failedRequests.length + flags.filter(Boolean).length
  );
}

// ---------------------------------------------------------------- coverage (the `Data` section)

export interface Coverage {
  /** Geo questions whose /responses this session has loaded. */
  checked: number;
  /** Every geo question in /questions (undefined while it loads). */
  of: number | undefined;
  /** The newest date of any counted answer loaded; undefined with none. */
  newestAnswer: LondonDate | undefined;
}

export function coverage(
  responses: readonly CachedResponses[],
  questions: readonly Question[] | undefined,
): Coverage {
  const geo = questions?.filter((q) => q.landmarkId !== null);
  const geoIds = geo === undefined ? undefined : new Set(geo.map((q) => q.id));
  const loaded = responses.filter((r) => geoIds?.has(r.questionId) ?? true);
  let newest: LondonDate | undefined;
  for (const { responses: data } of responses) {
    for (const answer of data.answers) {
      if (newest === undefined || answer.londonDate > newest) newest = answer.londonDate;
    }
  }
  return { checked: loaded.length, of: geo?.length, newestAnswer: newest };
}

// ---------------------------------------------------------------- helpers

function emptyByModel(
  responses: readonly CachedResponses[],
  questions: readonly Question[] | undefined,
): ModelEmpty[] {
  const texts = new Map((questions ?? []).map((q) => [q.id, q.text]));
  const totals = new Map<Id, number>();
  const emptyCounts = new Map<Id, number>();
  const empties = new Map<Id, Map<Id, Set<LondonDate>>>();

  for (const { responses: data } of responses) {
    for (const answer of data.answers) {
      totals.set(answer.modelId, (totals.get(answer.modelId) ?? 0) + 1);
    }
    for (const failed of data.failed) {
      totals.set(failed.modelId, (totals.get(failed.modelId) ?? 0) + 1);
      emptyCounts.set(failed.modelId, (emptyCounts.get(failed.modelId) ?? 0) + 1);
      let byQuestion = empties.get(failed.modelId);
      if (byQuestion === undefined) {
        byQuestion = new Map();
        empties.set(failed.modelId, byQuestion);
      }
      let dates = byQuestion.get(failed.questionId);
      if (dates === undefined) {
        dates = new Set();
        byQuestion.set(failed.questionId, dates);
      }
      dates.add(failed.londonDate);
    }
  }

  return sortedIds([...empties.keys()]).map((modelId) => {
    const byQuestion = empties.get(modelId) ?? new Map<Id, Set<LondonDate>>();
    const empty = emptyCounts.get(modelId) ?? 0;
    return {
      modelId,
      empty,
      total: totals.get(modelId) ?? empty,
      questions: sortedIds([...byQuestion.keys()]).map((questionId) => ({
        questionId,
        text: texts.get(questionId),
        dates: [...(byQuestion.get(questionId) ?? [])].sort(),
      })),
    };
  });
}

function unknownModels(
  responses: readonly CachedResponses[],
  models: readonly Model[] | undefined,
): Id[] {
  if (models === undefined) return [];
  const known = new Set(models.map((m) => m.id));
  const seen = new Set<Id>();
  for (const { responses: data } of responses) {
    for (const row of [...data.answers, ...data.failed]) seen.add(row.modelId);
  }
  return sortedIds([...seen].filter((id) => !known.has(id)));
}
