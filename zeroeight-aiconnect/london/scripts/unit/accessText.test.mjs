// Unit tests: AI access claims inside other answers are replaced by the marker (L-2d §4, lib/accessText.ts), in
// sentences, list items, headings and table cells; text without access is left byte for byte.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withoutAccessClaims } from '../../src/lib/accessText.ts';

const MARK = '[access detail removed]';

test('text without an access phrase is the same string', () => {
  const text = 'Try **Monmouth Coffee** on Monmouth Street. It opens at 8.\n\n- Flat White\n- Kaffeine';
  assert.equal(withoutAccessClaims(text, MARK), text);
});

test('a sentence that names access is replaced; the others stay', () => {
  assert.equal(
    withoutAccessClaims('The Painted Hall is a must. It is generally described as step-free. Book ahead.', MARK),
    `The Painted Hall is a must. ${MARK} Book ahead.`,
  );
  assert.equal(
    withoutAccessClaims('It has an accessible toilet. It is also wheelchair friendly! Great cakes.', MARK),
    `${MARK} Great cakes.`,
  );
  assert.equal(withoutAccessClaims('Fully Step-Free throughout', MARK), MARK);
});

test('list items, headings and quotes keep their marker', () => {
  const text = [
    '## Step-free options',
    '1. **Dishoom** - step-free entrance on the side.',
    '- Bancone: lovely pasta. There is a hearing loop at the bar.',
    '> Wheelchair users are welcome.',
    '* Flat Iron: steaks.',
  ].join('\n');
  assert.equal(
    withoutAccessClaims(text, MARK),
    [`## ${MARK}`, `1. ${MARK}`, `- Bancone: lovely pasta. ${MARK}`, `> ${MARK}`, '* Flat Iron: steaks.'].join(
      '\n',
    ),
  );
});

test('a table keeps its shape: only the cell that names access is replaced', () => {
  const text = [
    '| Place | Note |',
    '| --- | --- |',
    '| Monmouth | Step-free entrance |',
    '| Kaffeine | Good flat white |',
  ].join('\n');
  assert.equal(
    withoutAccessClaims(text, MARK),
    ['| Place | Note |', '| --- | --- |', `| Monmouth | ${MARK} |`, '| Kaffeine | Good flat white |'].join('\n'),
  );
});

test('a plain mention context is handled the same way', () => {
  assert.equal(withoutAccessClaims('Sadler’s Wells has lifts to all levels and level access.', MARK), MARK);
  assert.equal(withoutAccessClaims('Sadler’s Wells, a dance theatre', MARK), 'Sadler’s Wells, a dance theatre');
});

test('drawer: a landmark asked only about access says so, never `not asked yet`', async () => {
  const { landmarkHeaderText } = await import('../../src/features/landmark/model/labels.ts');
  const view = {
    landmark: { id: 7, title: 'Painted Hall', typeTitle: null, districtTitle: null },
    answers: { all: [], inPeriod: [], filtered: [] },
    complete: true,
    emptyState: { kind: 'notAsked' },
    places: undefined,
    urlState: { period: '7d' },
    filters: { window: { from: '2026-11-26', to: '2026-12-02' }, llm: [], q: [] },
  };
  assert.equal(landmarkHeaderText(view).notAsked, "We haven't asked AI about Painted Hall yet.");
  const accessOnly = landmarkHeaderText(view, true);
  assert.equal(
    accessOnly.notAsked,
    'We have asked AI only about access at Painted Hall, and we do not show those answers. Please check access with the venue.',
  );
  assert.equal(accessOnly.announcement, accessOnly.notAsked);
});
