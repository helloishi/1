// Small builders for the unit tests: answers, mentions and analysed answers in the app's internal shapes
// (src/api/model.ts). Test data only, never shipped: the app has no fixture data (L1 §8).

import { placeKey } from '../../src/lib/placeNames.ts';

let nextId = 1;

/** A counted answer. */
export function answer({ id = nextId++, model = 1, question = 10, date = '2026-11-20' } = {}) {
  return {
    id,
    questionId: question,
    modelId: model,
    createdAt: `${date}T12:00:00Z`,
    londonDate: date,
    requestText: null,
    text: { kind: 'shown', markdown: 'text' },
  };
}

/** A mention of a place (id, title) at a position. */
export function mention(placeId, title, position = null, ordinal = 1) {
  const place = { id: placeId, key: placeKey(title, placeId), title, categoryId: null };
  return { id: nextId++, ordinal, position, quote: null, place };
}

/** An analysed answer of `model` naming the places [id, title] in order. */
export function analysed(model, places, extra = {}) {
  return {
    answer: answer({ model, ...extra }),
    mentions: places.map(([id, title], i) => mention(id, title, i + 1, i + 1)),
  };
}

/** n copies of analysed(model, places). */
export function many(n, model, places, extra = {}) {
  return Array.from({ length: n }, () => analysed(model, places, extra));
}
