// The data hooks every feature uses, one import for all (spec §9.2 names them usePoints → useLandmarks, useReference
// → useDistricts/usePointCategories/useModels, useLandmarkChain, useMentions; L-2 §2.10 adds useQuestions). Each joins
// an endpoint to its adapter; seenModelIds reads the cache once, without a hook (L-2 spec §2.4).
export { isSessionData, queryKeys } from './keys';
export { useBoroughFacts } from './boroughFacts';
export {
  responsesQueryOptions,
  useLandmarkChain,
  useResponsesOf,
  type LandmarkChain,
  type ResponsesOf,
} from './chain';
export { analyticsQueryOptions, useMentions, useMentionsOf, type MentionsBatch } from './mentions';
export {
  useAccessQuestionCount,
  useBusinessPlaces,
  useQuestions,
  useSeenBy,
  type SeenBy,
} from './questions';
export type { QueryView } from './queryView';
export { useDistricts, useLandmarks, useModels, usePointCategories } from './reference';
export {
  useChainLoading,
  useDrawerFailures,
  useFailedQueries,
  type FailedQueries,
} from './screenStates';
export { seenModelIds } from './seenModels';
