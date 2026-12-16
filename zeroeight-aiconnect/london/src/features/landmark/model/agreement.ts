// What the landmark's analysed answers say beyond the Places table (L-2c spec §4.4–§4.6): where two models agree and
// disagree, which places are named together (`Also named`), and how much of the answers three places take (the
// concentration line). Pure functions over analysed(P), no React, no words: the words are copy/en.ts's.
// Every count is "in how many answers", one per answer however often an answer names a place (t:200, H §2).

import type { Id } from '../../../api/model';
import { compareTitles } from '../../../lib/collate';
import { sortPlaces } from './placesOrder';
import { titlesByKey, type AnalysedAnswer, type NamedPlace } from './summary';

// ---------------------------------------------------------------- shared helpers

/** The places one answer names, each once, by name key (L-2g). */
function placesOfAnswer({ mentions }: AnalysedAnswer): Set<string> {
  return new Set(mentions.map((mention) => mention.place.key));
}

/** Answers per model over the analysed answers: who has enough answers here to be compared. */
export function answersByModel(analysed: readonly AnalysedAnswer[]): Map<Id, number> {
  const counts = new Map<Id, number>();
  for (const { answer } of analysed) {
    counts.set(answer.modelId, (counts.get(answer.modelId) ?? 0) + 1);
  }
  return counts;
}

/**
 * The models to offer in a comparison, most analysed answers first (ties: lower id first). `comparable` says whether a
 * model may be compared at all (lib/sampleRules.isComparable: the jury's Gemini rule).
 */
export function modelsByAnswers(
  analysed: readonly AnalysedAnswer[],
  comparable: (modelId: Id) => boolean,
): { modelId: Id; answers: number }[] {
  return [...answersByModel(analysed)]
    .filter(([modelId]) => comparable(modelId))
    .map(([modelId, answers]) => ({ modelId, answers }))
    .sort((a, b) => b.answers - a.answers || a.modelId - b.modelId);
}

// ---------------------------------------------------------------- Where models disagree (§4.4)

/** One place in the comparison: in how many of each model's answers it was named. */
export interface ComparedPlace {
  placeKey: string;
  title: string;
  /** Answers of model A that named it, of `answersA`. */
  namedByA: number;
  /** Answers of model B that named it, of `answersB`. */
  namedByB: number;
}

export interface Agreement {
  /** Analysed answers of each model here: the denominators. */
  answersA: number;
  answersB: number;
  /** Named by A in at least one answer, never by B. */
  onlyA: ComparedPlace[];
  /** Named by each model in at least one answer. */
  both: ComparedPlace[];
  /** Named by B in at least one answer, never by A. */
  onlyB: ComparedPlace[];
}

/**
 * The three groups of `Only {A} · Both · Only {B}`. Every place either model named is in exactly one group, so
 * |onlyA| + |both| + |onlyB| = places named by either. Each group is ordered by its own side's count (both: by the
 * larger of the two shares), then by title.
 */
export function agreementBetween(
  analysed: readonly AnalysedAnswer[],
  modelA: Id,
  modelB: Id,
): Agreement {
  const titles = titlesByKey(analysed);
  const places = new Map<string, ComparedPlace>();
  let answersA = 0;
  let answersB = 0;
  for (const item of analysed) {
    const side = item.answer.modelId === modelA ? 'A' : item.answer.modelId === modelB ? 'B' : null;
    if (side === null) continue;
    if (side === 'A') answersA += 1;
    else answersB += 1;
    for (const placeKey of placesOfAnswer(item)) {
      let place = places.get(placeKey);
      if (place === undefined) {
        place = { placeKey, title: titles.get(placeKey) ?? '', namedByA: 0, namedByB: 0 };
        places.set(placeKey, place);
      }
      if (side === 'A') place.namedByA += 1;
      else place.namedByB += 1;
    }
  }

  const all = [...places.values()];
  const share = (n: number, of: number) => (of === 0 ? 0 : n / of);
  const byBothShares = (p: ComparedPlace) =>
    Math.max(share(p.namedByA, answersA), share(p.namedByB, answersB));
  return {
    answersA,
    answersB,
    onlyA: ordered(
      all.filter((p) => p.namedByA > 0 && p.namedByB === 0),
      (p) => p.namedByA,
    ),
    both: ordered(
      all.filter((p) => p.namedByA > 0 && p.namedByB > 0),
      byBothShares,
    ),
    onlyB: ordered(
      all.filter((p) => p.namedByA === 0 && p.namedByB > 0),
      (p) => p.namedByB,
    ),
  };
}

/** `{s} of the {t} places named by either were named by both`. */
export function agreementShare(agreement: Agreement): { both: number; either: number } {
  const both = agreement.both.length;
  return { both, either: agreement.onlyA.length + both + agreement.onlyB.length };
}

/** How many places every one of `models` named in at least one answer (`Named by each of the {j} models …`). */
export function namedByAll(analysed: readonly AnalysedAnswer[], models: readonly Id[]): number {
  if (models.length === 0) return 0;
  const namers = new Map<string, Set<Id>>();
  for (const item of analysed) {
    if (!models.includes(item.answer.modelId)) continue;
    for (const placeKey of placesOfAnswer(item)) {
      let set = namers.get(placeKey);
      if (set === undefined) {
        set = new Set();
        namers.set(placeKey, set);
      }
      set.add(item.answer.modelId);
    }
  }
  return [...namers.values()].filter((set) => set.size === models.length).length;
}

// ---------------------------------------------------------------- Also named (§4.5)

/** A place counted over a subset of answers: `{title} · {count} of {base}`. */
export interface CoNamed {
  placeKey: string;
  title: string;
  count: number;
}

export interface CoNamedList {
  /** m (or m′): the answers counted over. */
  base: number;
  /** At most `limit`, largest count first, then title. */
  rows: CoNamed[];
}

/** Places named in the answers that named `placeKey`; m = those answers (H §2 I1). */
export function alsoNamed(
  analysed: readonly AnalysedAnswer[],
  placeKey: string,
  limit: number,
): CoNamedList {
  const withPlace = analysed.filter((item) => placesOfAnswer(item).has(placeKey));
  return coNamed(withPlace, placeKey, limit, titlesByKey(analysed));
}

/** Places named in the answers that did not name `placeKey`; m′ = those answers. Never called "instead" (H §2 I1). */
export function namedWithout(
  analysed: readonly AnalysedAnswer[],
  placeKey: string,
  limit: number,
): CoNamedList {
  const withoutPlace = analysed.filter((item) => !placesOfAnswer(item).has(placeKey));
  return coNamed(withoutPlace, placeKey, limit, titlesByKey(analysed));
}

function coNamed(
  answers: readonly AnalysedAnswer[],
  leaveOut: string,
  limit: number,
  titles: ReadonlyMap<string, string>,
): CoNamedList {
  const counts = new Map<string, CoNamed>();
  for (const item of answers) {
    for (const placeKey of placesOfAnswer(item)) {
      if (placeKey === leaveOut) continue;
      const row = counts.get(placeKey);
      if (row === undefined) {
        counts.set(placeKey, { placeKey, title: titles.get(placeKey) ?? '', count: 1 });
      } else row.count += 1;
    }
  }
  return {
    base: answers.length,
    rows: ordered([...counts.values()], (row) => row.count).slice(0, limit),
  };
}

// ---------------------------------------------------------------- the concentration line (§4.6)

/** How many places the line names: `3 places were named in {k} of {N} answers here.` */
export const CONCENTRATION_PLACES = 3;

/**
 * k = analysed answers that name at least one of the three places the Places table puts first by default (Named,
 * then In AI's first 3, then title); N = analysed answers. undefined when fewer than three places were named.
 */
export function concentration(
  analysed: readonly AnalysedAnswer[],
  rows: readonly NamedPlace[],
): { k: number; n: number } | undefined {
  if (rows.length < CONCENTRATION_PLACES) return undefined;
  const first = new Set(
    sortPlaces(rows, 'named.desc')
      .slice(0, CONCENTRATION_PLACES)
      .map((row) => row.placeKey),
  );
  const k = analysed.filter((item) =>
    [...placesOfAnswer(item)].some((key) => first.has(key)),
  ).length;
  return { k, n: analysed.length };
}

// ---------------------------------------------------------------- order

/** Largest key first, then title in the app's one name order. */
function ordered<T extends { title: string }>(rows: T[], key: (row: T) => number): T[] {
  return rows.sort((a, b) => key(b) - key(a) || compareTitles(a.title, b.title));
}
