// Small-sample thresholds (t:71-73, t:1840). The only effect is the Places-table style when N < 12 (t:1372), on since
// L-2a with the fractions (O-8, O-20 closed; L-2 spec §2.1). `Small sample`, `n=` and `within noise` never appear
// (t:1348).

/** Below this many answers a count is a small sample (t:1372). */
export const SMALL_SAMPLE = 12;

/** Comparisons need at least this many answers on each side (L-2). */
export const COMPARE_MIN = 24;

export function isSmallSample(answers: number): boolean {
  return answers < SMALL_SAMPLE;
}

/**
 * Models kept out of every model comparison (`Where models disagree`, the tour's agreement stop) until the owner
 * reports the lawyer's answer: the hackathon jury's rule (H §2 I19; L-2c spec §0.1, §4.4, Q-12 night default (a′)).
 * Matched, case-insensitively, as a word inside the model's label or provider from /llms, because model ids differ
 * between the mock, staging and production. Their answers still count everywhere else. Empty this list to lift it.
 */
export const COMPARE_EXCLUDED_MODELS: readonly string[] = ['gemini', 'google'];

/**
 * Whether a model may be put in a comparison. Call it only once /llms has loaded (callers compare nothing while it
 * loads or after it fails): then a model the loaded /llms lacks (no label, no provider) cannot be judged and is allowed.
 */
export function isComparable(model: { label: string | null; provider: string | null }): boolean {
  const names = [model.label, model.provider].filter((name) => name !== null);
  return !names.some((name) =>
    COMPARE_EXCLUDED_MODELS.some((excluded) => wordsOf(name).includes(excluded)),
  );
}

/** 'gemini-2.5-pro' → ['gemini', '2', '5', 'pro']: a whole-word match, so no other model is caught by accident. */
function wordsOf(name: string): string[] {
  return name.toLowerCase().split(/[^a-z0-9]+/);
}
