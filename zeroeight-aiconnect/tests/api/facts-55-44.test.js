// Contract 1.7.0 (build 55-44, step 1: groundwork) against mock/server.js: the fact checks. Routes c:230-242 (GET
// /fact_checkings, GET and PATCH / PUT /fact_checkings/:id; the full /facts resource), params c:336-339 ("facts:",
// sent as {"fact": {...}}: judgement call 55-44) and c:379-381 (headed "PATCH /api/v2/fact_checkings/:id" since 1.7.1; 1.7.0 said POST, a route
// the table does not have: PATCH with a flat body, judgement call 55-44), samples c:432-566 (GET /fact_checkings) and
// c:568-588 (GET /facts). The schema has both tables since 1.7.1 (c:55-71); the shapes are the samples' (through the fixture
// tests/contract/contract-1.7.1.json); everything else the mock does is a mock assumption (tests/README "Mock
// assumptions, contract 1.7.0"), and the tests that pin one say so. "c:N" is a line of the 1.7.1 text.
// Knobs (mock/server.js header): FACTS=404|error500|empty, FACT_CHECKINGS=error500, FACT_CHECK_START_MS, FACT_CHECK_MS,
// FACT_CHECK_AFTER_POLLS, FACT_NEVER, FACT_RECHECK=keep|replace; review of step 2: FACT_REPLY=id|none, FACT_CHECKINGS_DELAY_MS.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startMock, makeJwt } from '../helpers/mock.js';
import { contract, shapeProblems, bodyProblems, checkRequest } from '../contract/check.js';
import {
  factsPath, factPath, factCheckingsPath, factCheckingPath, factBody, factVerdictBody, factAssistants, factsAwaiting, factsMark, factUnchanged,
} from '../../ai-connect/texts.js';

const C1 = makeJwt(1); // seed: nothing
const C2 = makeJwt(2); // seed: The Ned (place 12), three facts and eight checkings (mock assumption)
const NED = 12;
const NOT_FOUND = { error: 'Not found' };
const BLANK = ["can't be blank"];
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const PROMPT = 'Что тебе известно о моем факте? Что ты будешь говорить клиентам и отвечать на запросы?'; // c:449
const FACT_KEYS = contract.samples['facts#index'].shape.items.fields;
const CHECK_KEYS = contract.samples['fact_checkings#index'].shape.items.fields;
const ANSWER_KEYS = contract.samples['fact_checkings#index'].shape.items.nested.response.fields;
const factProblems = (rows) => shapeProblems(rows, contract.samples['facts#index'].shape);
const checkProblems = (rows) => shapeProblems(rows, contract.samples['fact_checkings#index'].shape);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let nextCompany = 300;
const freshCompany = () => makeJwt(nextCompany++);

// A request to the mock as the page would send it, checked against the contract first (route, ids, body shape).
function conforming(method, path, body) {
  const got = checkRequest({
    url: `http://localhost/api/v2${path}`, method, type: 'Fetch', origins: ['http://localhost'],
    headers: { Authorization: `Bearer ${C1}`, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    postData: body === undefined ? null : JSON.stringify(body),
  });
  assert.deepEqual(got.problems, [], `${method} ${path} ${JSON.stringify(body)}`);
}
const placeOf = async (m, token, title) => {
  const r = await m.api('POST', '/places', { token, body: { place: { title, category_id: 2, notes: '' } } });
  assert.ok([200, 201].includes(r.status), JSON.stringify(r.data));
  return r.data;
};
// The newest checking per fact and assistant (the page's rule, judgement call 55-44), as [fact, llm, status, answered].
const newest = (rows) => {
  const by = new Map();
  for (const r of rows) {
    const k = `${r.fact_id}:${r.llm_id}`;
    if (!by.has(k) || by.get(k).id < r.id) by.set(k, r);
  }
  return [...by.values()].sort((a, b) => a.id - b.id).map((r) => [r.fact_id, r.llm_id, r.status, r.response !== null]);
};

describe('1.7.0 groundwork: the path and body helpers of texts.js are what the contract checker accepts', () => {
  test('factsPath / factPath / factCheckingsPath / factCheckingPath with factBody and factVerdictBody give conforming requests (c:230-242, c:336-339, c:379-381)', () => {
    conforming('GET', factsPath());
    conforming('POST', factsPath(), factBody({ title: ' Лучшие десерты в округе ', description: '', placeId: 3 }));
    conforming('PATCH', factPath(2), factBody({ title: 'best seats', description: 'By the window', placeId: 3 }));
    conforming('DELETE', factPath(2));
    conforming('GET', factCheckingsPath());
    conforming('PATCH', factCheckingPath(12), factVerdictBody('approved'));
    conforming('PATCH', factCheckingPath(12), factVerdictBody('rejected', '  We have no desserts.  '));
    conforming('PATCH', factCheckingPath(12), factVerdictBody('rejected', '   '));
    assert.deepEqual(bodyProblems(factBody({ title: 'x', placeId: 3 }), contract.params.facts), []);
  });
});

describe('1.7.0 seed (mock assumption): The Ned\'s facts and checkings, shaped as the samples', () => {
  let m;
  before(async () => { m = await startMock(); });
  after(async () => { await m?.stop(); });

  test('GET /facts: three facts of The Ned, keys in the sample\'s order (c:570-577), "" / null descriptions as the sample shows them; another company sees none', async () => {
    const r = await m.api('GET', '/facts', { token: C2 });
    assert.equal(r.status, 200);
    assert.deepEqual(factProblems(r.data), []);
    for (const f of r.data) assert.deepEqual(Object.keys(f), FACT_KEYS);
    assert.deepEqual(r.data.map((f) => [f.id, f.place_id, f.title, f.description, f.user_id]), [
      [1, NED, 'Dogs stay free in every room', '', null],
      [2, NED, 'Лучшие десерты в округе', null, 27],
      [3, NED, 'Rooftop bar open all year', 'Heated terrace and blankets from November to March.', 27],
    ]);
    assert.ok(Date.parse(r.data[1].updated_at) > Date.parse(r.data[1].created_at), 'fact 2 was edited after it was made');
    assert.deepEqual((await m.api('GET', '/facts', { token: C1 })).data, []);
    assert.deepEqual((await m.api('GET', '/facts?place_id=12', { token: C1 })).data, [], 'a query is ignored (none in the text)');
  });

  test('GET /fact_checkings: eight rows, oldest first, shaped as c:434-455 (the embedded response alphabetical, category "fact_knowledge", the sample\'s prompt); received / approved / rejected with a comment, two waiting (response null: fact 2\'s first-round Claude row, superseded, and fact 3\'s Claude row, lost); the newest per fact and assistant is the second round\'s for fact 2', async () => {
    const r = await m.api('GET', '/fact_checkings', { token: C2 });
    assert.equal(r.status, 200);
    assert.deepEqual(checkProblems(r.data), []);
    for (const c of r.data) {
      assert.deepEqual(Object.keys(c), CHECK_KEYS);
      if (c.response) {
        assert.deepEqual(Object.keys(c.response), ANSWER_KEYS);
        assert.deepEqual([c.response.id, c.response.llm_id, c.response.category, c.response.request_text, c.response.question_id, c.response.offering_id, c.response.base_response_id],
          [c.response_id, c.llm_id, 'fact_knowledge', PROMPT, null, null, null]);
        assert.ok(Date.parse(c.response.created_at) > Date.parse(c.created_at), 'the row before its answer');
        assert.ok(c.response.id >= 200001, 'answers on their own id sequence');
      }
      assert.match(c.created_at, ISO);
    }
    assert.deepEqual(r.data.map((c) => [c.id, c.fact_id, c.llm_id, c.status, c.user_id, c.response !== null]), [
      [1, 1, 1, 'approved', 42, true], [2, 1, 2, 'rejected', 42, true], [3, 2, 1, 'approved', 42, true], [4, 2, 2, 'requested', null, false],
      [5, 2, 1, 'received', null, true], [6, 2, 2, 'received', null, true], [7, 3, 1, 'received', null, true], [8, 3, 2, 'requested', null, false],
    ]);
    assert.equal(r.data[1].comment, 'Dogs are welcome, but there is a £30 fee per night.');
    assert.deepEqual([r.data[7].response_id, r.data[7].response], [null, null], 'waiting: no answer yet');
    assert.deepEqual(newest(r.data), [[1, 1, 'approved', true], [1, 2, 'rejected', true], [2, 1, 'received', true], [2, 2, 'received', true],
      [3, 1, 'received', true], [3, 2, 'requested', false]]);
    assert.equal(r.data.some((c) => c.llm_id === 3), false, 'the inactive assistant is never asked');
    // Every answer in English (the backend asks every assistant for English, owner, 1 Dec 2026), the Cyrillic fact's
    // too; every answer names its model; the prompt stays the sample's.
    const answered = r.data.filter((c) => c.response);
    assert.ok(answered.every((c) => c.response.response_text.startsWith(`## What I know (${c.llm_id === 1 ? 'gpt-4o' : 'claude-opus-5-5'})\n`)), 'English, naming the model');
    assert.match(r.data[4].response.response_text, /^## What I know \(gpt-4o\)\n\n- \*\*Who you are:\*\* The Ned\.\n- \*\*Your fact:\*\* "Лучшие десерты в округе"\./, 'the Cyrillic fact: English');
    // ANSWERS_RU=1, as before: a Cyrillic fact is answered in Russian; a Latin one in Russian by ChatGPT (as the sample
    // answers "best seats", c:472) and in English by Claude.
    const ru = await startMock({ ANSWERS_RU: '1' });
    try {
      const rows = (await ru.api('GET', '/fact_checkings', { token: C2 })).data;
      assert.deepEqual(rows.map((c) => [c.id, c.status, c.response?.id ?? null, c.response?.request_text ?? null]), r.data.map((c) => [c.id, c.status, c.response?.id ?? null, c.response?.request_text ?? null]), 'ANSWERS_RU=1: the same rows');
      assert.match(rows[4].response.response_text, /^## Что мне известно \(gpt-4o\)/);
      assert.match(rows[0].response.response_text, /^## Что мне известно \(gpt-4o\)/);
      assert.match(rows[6].response.response_text, /^## Что мне известно \(gpt-4o\)/, 'Rooftop bar (Latin), ChatGPT: Russian');
      assert.match(rows[1].response.response_text, /^## What I know \(claude-opus-5-5\)/);
      assert.match(rows[5].response.response_text, /^## Что мне известно \(claude-opus-5-5\)/, 'the Cyrillic fact, Claude: Russian');
    } finally {
      await ru.stop();
    }
    assert.deepEqual((await m.api('GET', '/fact_checkings', { token: C1 })).data, []);
  });

  test('GET /fact_checkings/:id and /facts/:id(/edit): one record; /facts/new: a blank one; another company\'s or an unknown id -> 404', async () => {
    const one = await m.api('GET', '/fact_checkings/8.json', { token: C2 });
    assert.deepEqual([one.status, one.data.id, one.data.response], [200, 8, null]);
    assert.deepEqual(checkProblems([one.data]), []);
    const f = await m.api('GET', '/facts/2', { token: C2 });
    assert.deepEqual([f.status, f.data.title], [200, 'Лучшие десерты в округе']);
    assert.deepEqual((await m.api('GET', '/facts/2/edit', { token: C2 })).data, f.data);
    const blank = await m.api('GET', '/facts/new', { token: C2 });
    assert.deepEqual(blank.data, Object.fromEntries(FACT_KEYS.map((k) => [k, null])));
    for (const [method, path, body] of [['GET', '/facts/2'], ['GET', '/facts/2/edit'], ['PATCH', '/facts/2', { fact: { title: 'x' } }], ['DELETE', '/facts/2'],
      ['GET', '/fact_checkings/1'], ['PATCH', '/fact_checkings/1', { status: 'approved' }], ['GET', '/facts/999'], ['GET', '/fact_checkings/999']]) {
      const r = await m.api(method, path, { token: C1, body });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${method} ${path}`);
    }
    assert.deepEqual((await m.api('GET', '/facts', { token: C2 })).data.length, 3, 'nothing changed');
  });

  test('every fact route is behind auth (401 without a JWT)', async () => {
    for (const [method, path] of [['GET', '/facts'], ['POST', '/facts'], ['GET', '/facts/1'], ['PATCH', '/facts/1'], ['DELETE', '/facts/1'],
      ['GET', '/fact_checkings'], ['GET', '/fact_checkings/1'], ['PATCH', '/fact_checkings/1'], ['PUT', '/fact_checkings/1']]) {
      assert.equal((await m.api(method, path)).status, 401, `${method} ${path}`);
    }
  });
});

describe('1.7.0 writes (mock assumptions): POST / PATCH / DELETE /facts and the verdict on a checking', () => {
  let m;
  // A round of two assistants takes 600 ms here; the first read right after a POST has 300 ms before the first answer.
  before(async () => { m = await startMock({ FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '300' }); });
  after(async () => { await m?.stop(); });

  test('POST /facts {"fact": {...}} -> 201 with the fact (title trimmed, description as sent, user_id 27); a flat or a wrong body -> 422 naming the fields; another company\'s place -> 404; the title hooks error500 and taken', async () => {
    const t = freshCompany();
    const place = await placeOf(m, t, 'Wolk coffee');
    const ok = await m.api('POST', '/facts', { token: t, body: { fact: { title: '  best seats ', description: '', place_id: place.id } } });
    assert.equal(ok.status, 201);
    assert.deepEqual(Object.keys(ok.data), FACT_KEYS);
    assert.deepEqual(factProblems([ok.data]), []);
    assert.deepEqual([ok.data.title, ok.data.description, ok.data.place_id, ok.data.user_id, ok.data.created_at], ['best seats', '', place.id, 27, ok.data.updated_at]);
    const noDescription = await m.api('POST', '/facts', { token: t, body: { fact: { title: 'Open late', place_id: place.id } } });
    assert.deepEqual([noDescription.status, noDescription.data.description], [201, null]);
    const cases = [
      [{ title: 'best seats', place_id: place.id }, { title: BLANK, place_id: BLANK }], // flat: no "fact"
      [{ facts: { title: 'best seats', place_id: place.id } }, { title: BLANK, place_id: BLANK }], // the block's plural name
      [{ fact: { title: '   ', place_id: place.id } }, { title: BLANK }],
      [{ fact: { title: 'x' } }, { place_id: BLANK }],
      [{ fact: { title: 'x', description: 5, place_id: place.id } }, { description: ['is invalid'] }],
      [{ fact: { title: 'We are taken', place_id: place.id } }, { title: ['has already been taken'] }],
    ];
    for (const [body, errors] of cases) {
      const r = await m.api('POST', '/facts', { token: t, body });
      assert.deepEqual([r.status, r.data], [422, { errors }], JSON.stringify(body));
    }
    assert.equal((await m.api('POST', '/facts', { token: t, body: { fact: { title: 'error500 here', place_id: place.id } } })).status, 500);
    assert.deepEqual((await m.api('POST', '/facts', { token: t, body: { fact: { title: 'x', place_id: NED } } })).status, 404, 'The Ned is company 2\'s');
    assert.equal((await m.api('GET', '/facts', { token: t })).data.length, 2, 'only the two good ones were made');
  });

  test('the round: each active assistant asked one after another — its row first ("requested", no answer; backend 127), its answer FACT_CHECK_MS later, the next row right after it; never the inactive one', async () => {
    const t = freshCompany();
    const place = await placeOf(m, t, 'Wolk coffee');
    const fact = (await m.api('POST', '/facts', { token: t, body: { fact: { title: 'Лучшие десерты в округе', description: '', place_id: place.id } } })).data;
    const read = async () => (await m.api('GET', '/fact_checkings', { token: t })).data.filter((c) => c.fact_id === fact.id);
    const first = await read();
    assert.deepEqual(first.map((c) => [c.llm_id, c.status, c.response]), [[1, 'requested', null]], 'the first row at once (FACT_CHECK_START_MS=0), no answer yet');
    assert.deepEqual(checkProblems(first), []);
    await sleep(800);
    const done = await read();
    assert.deepEqual(done.map((c) => [c.llm_id, c.status, c.response !== null]), [[1, 'received', true], [2, 'received', true]]);
    assert.deepEqual(checkProblems(done), []);
    assert.equal(done[1].created_at, done[0].response.created_at, 'the next row right after the answer before it');
    assert.equal(Date.parse(done[0].response.created_at) - Date.parse(done[0].created_at), 300);
    assert.equal(Date.parse(done[0].created_at), Date.parse(fact.created_at), 'FACT_CHECK_START_MS=0');
    assert.match(done[1].response.response_text, /^## What I know \(claude-opus-5-5\)\n\n- \*\*Who you are:\*\* Wolk coffee\.\n- \*\*Your fact:\*\* "Лучшие десерты в округе"\./, 'a Cyrillic fact, an English answer (owner, 1 Dec 2026)');
    assert.ok(!/[А-Яа-яЁё]/.test(done.map((c) => c.response.response_text).join('').replaceAll('Лучшие десерты в округе', '').replaceAll('лучшие десерты в округе', '')), 'English but for the fact quoted');
    assert.equal((await read()).length, 2, 'nothing more');
  });

  test('PATCH /facts/:id: a new title or description asks nobody again (55-47, backend\'s answer 128) and moves updated_at; the same words keep it; moving to another place of the company is allowed; a blank title -> 422', async () => {
    const t = freshCompany();
    const place = await placeOf(m, t, 'Wolk coffee');
    const other = await placeOf(m, t, 'Wolk bakery');
    const fact = (await m.api('POST', '/facts', { token: t, body: { fact: { title: 'best seats', description: null, place_id: place.id } } })).data;
    await sleep(800);
    const rows = async () => (await m.api('GET', '/fact_checkings', { token: t })).data.filter((c) => c.fact_id === fact.id);
    assert.equal((await rows()).length, 2);
    const same = await m.api('PATCH', `/facts/${fact.id}`, { token: t, body: { fact: { title: 'best seats', description: null, place_id: place.id } } });
    assert.deepEqual([same.status, same.data.updated_at], [200, fact.updated_at]);
    await sleep(400);
    assert.equal((await rows()).length, 2, 'no new round');
    const edited = await m.api('PATCH', `/facts/${fact.id}`, { token: t, body: { fact: { title: 'best seats', description: 'By the window', place_id: place.id } } });
    assert.deepEqual([edited.status, edited.data.description], [200, 'By the window']);
    assert.ok(Date.parse(edited.data.updated_at) > Date.parse(fact.updated_at));
    await sleep(800);
    const after = await rows();
    assert.deepEqual(after.map((c) => [c.llm_id, c.status]), [[1, 'received'], [2, 'received']], 'no new round, the rows stay');
    const put = await m.api('PUT', `/facts/${fact.id}`, { token: t, body: { fact: { place_id: other.id } } });
    assert.deepEqual([put.status, put.data.place_id, put.data.title], [200, other.id, 'best seats'], 'a subset: the rest kept');
    await sleep(400);
    assert.equal((await rows()).length, 2, 'moving starts no round');
    assert.deepEqual((await m.api('PATCH', `/facts/${fact.id}`, { token: t, body: { fact: { title: ' ' } } })).data, { errors: { title: BLANK } });
    assert.equal((await m.api('PATCH', `/facts/${fact.id}`, { token: t, body: { fact: { place_id: NED } } })).status, 404);
  });

  test('PATCH / PUT /fact_checkings/:id with a flat {status[, comment]} (judgement call 55-44): approved or rejected, user_id 42, updated_at now; anything else -> 422; a wrapped body reads as no status; POST -> 404 (no such route); DELETE /facts/:id takes its checkings', async () => {
    const t = freshCompany();
    const place = await placeOf(m, t, 'Wolk coffee');
    const fact = (await m.api('POST', '/facts', { token: t, body: { fact: { title: 'best seats', description: '', place_id: place.id } } })).data;
    await sleep(800);
    const [a, b] = (await m.api('GET', '/fact_checkings', { token: t })).data;
    const ok = await m.api('PATCH', `/fact_checkings/${a.id}`, { token: t, body: factVerdictBody('approved') });
    assert.deepEqual([ok.status, ok.data.status, ok.data.user_id, ok.data.comment], [200, 'approved', 42, null]);
    assert.ok(Date.parse(ok.data.updated_at) > Date.parse(a.updated_at));
    assert.deepEqual(checkProblems([ok.data]), []);
    const no = await m.api('PUT', `/fact_checkings/${b.id}`, { token: t, body: factVerdictBody('rejected', ' Only by the window. ') });
    assert.deepEqual([no.status, no.data.status, no.data.comment], [200, 'rejected', 'Only by the window.']);
    const again = await m.api('PATCH', `/fact_checkings/${b.id}`, { token: t, body: { status: 'approved' } });
    assert.deepEqual([again.data.status, again.data.comment], ['approved', 'Only by the window.'], 'no comment sent: the old one kept (as Rails)');
    for (const [body, errors] of [
      [{ status: 'received' }, { status: ['is not included in the list'] }], [{ status: 'Approved' }, { status: ['is not included in the list'] }],
      [{}, { status: BLANK }], [{ fact_checking: { status: 'approved' } }, { status: BLANK }], [{ status: 'rejected', comment: 5 }, { comment: ['is invalid'] }],
    ]) {
      const r = await m.api('PATCH', `/fact_checkings/${a.id}`, { token: t, body });
      assert.deepEqual([r.status, r.data], [422, { errors }], JSON.stringify(body));
    }
    assert.deepEqual((await m.api('POST', `/fact_checkings/${a.id}`, { token: t, body: { status: 'approved' } })).status, 404, 'c:379 says POST; the table has none');
    assert.equal((await m.api('DELETE', `/facts/${fact.id}`, { token: t })).status, 204);
    assert.deepEqual((await m.api('GET', '/fact_checkings', { token: t })).data, []);
    assert.equal((await m.api('GET', `/fact_checkings/${a.id}`, { token: t })).status, 404);
    assert.equal((await m.api('GET', `/facts/${fact.id}`, { token: t })).status, 404);
  });

  test('DELETE /places/:id takes the place\'s facts and their checkings with it (mock assumption)', async () => {
    const t = freshCompany();
    const place = await placeOf(m, t, 'Wolk coffee');
    await m.api('POST', '/facts', { token: t, body: { fact: { title: 'best seats', description: '', place_id: place.id } } });
    await sleep(700);
    assert.equal((await m.api('DELETE', `/places/${place.id}`, { token: t })).status, 204);
    assert.deepEqual([(await m.api('GET', '/facts', { token: t })).data, (await m.api('GET', '/fact_checkings', { token: t })).data], [[], []]);
  });
});

describe('1.7.0 knobs', () => {
  test('FACT_NEVER=1: ChatGPT\'s row is made but never answered, and Claude is never asked (one after another)', async () => {
    const m = await startMock({ FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '40', FACT_NEVER: '1' });
    try {
      const t = freshCompany();
      const place = await placeOf(m, t, 'Wolk coffee');
      await m.api('POST', '/facts', { token: t, body: { fact: { title: 'best seats', description: '', place_id: place.id } } });
      await sleep(300);
      const rows = (await m.api('GET', '/fact_checkings', { token: t })).data;
      assert.deepEqual(rows.map((c) => [c.llm_id, c.status, c.response]), [[1, 'requested', null]]);
      assert.deepEqual(checkProblems(rows), []);
    } finally { await m.stop(); }
  });

  test('FACT_NEVER=2: ChatGPT answers, Claude\'s row waits for good', async () => {
    const m = await startMock({ FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '40', FACT_NEVER: '2' });
    try {
      const t = freshCompany();
      const place = await placeOf(m, t, 'Wolk coffee');
      await m.api('POST', '/facts', { token: t, body: { fact: { title: 'best seats', description: '', place_id: place.id } } });
      await sleep(300);
      const rows = (await m.api('GET', '/fact_checkings', { token: t })).data;
      assert.deepEqual(rows.map((c) => [c.llm_id, c.response !== null]), [[1, true], [2, false]]);
    } finally { await m.stop(); }
  });

  test('FACT_CHECK_AFTER_POLLS=1: the round moves one step per read of GET /fact_checkings, whatever the clock (row, answer, row, answer)', async () => {
    const m = await startMock({ FACT_CHECK_AFTER_POLLS: '1' });
    try {
      const t = freshCompany();
      const place = await placeOf(m, t, 'Wolk coffee');
      await m.api('POST', '/facts', { token: t, body: { fact: { title: 'best seats', description: '', place_id: place.id } } });
      const step = async () => (await m.api('GET', '/fact_checkings', { token: t })).data.map((c) => [c.llm_id, c.response !== null]);
      assert.deepEqual(await step(), [[1, false]]);
      assert.deepEqual(await step(), [[1, true]]);
      assert.deepEqual(await step(), [[1, true], [2, false]]);
      assert.deepEqual(await step(), [[1, true], [2, true]]);
      assert.deepEqual(await step(), [[1, true], [2, true]]);
      const rows = (await m.api('GET', '/fact_checkings', { token: t })).data;
      assert.ok(Date.parse(rows[1].created_at) - Date.parse(rows[0].created_at) === 4000, 'the clock plan\'s times (default FACT_CHECK_MS 4000)');
    } finally { await m.stop(); }
  });

  test('FACT_RECHECK=replace: a new round deletes the fact\'s old checkings', async () => {
    const m = await startMock({ FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '30', FACT_RECHECK: 'replace' });
    try {
      const t = freshCompany();
      const place = await placeOf(m, t, 'Wolk coffee');
      const fact = (await m.api('POST', '/facts', { token: t, body: { fact: { title: 'best seats', description: '', place_id: place.id } } })).data;
      await sleep(200);
      const before = (await m.api('GET', '/fact_checkings', { token: t })).data.map((c) => c.id);
      await m.api('PATCH', `/facts/${fact.id}`, { token: t, body: { fact: { title: 'the best seats' } } });
      await sleep(200);
      const after = (await m.api('GET', '/fact_checkings', { token: t })).data;
      assert.equal(after.length, 2);
      assert.equal(after.some((c) => before.includes(c.id)), false);
      assert.match(after[0].response.response_text, /the best seats/);
    } finally { await m.stop(); }
  });

  test('FACTS=404 (a backend without 1.7.0): every fact route answers 404 {"error": "Not found"} after the auth check; the rest of the API as usual', async () => {
    const m = await startMock({ FACTS: '404' });
    try {
      for (const [method, path, body] of [['GET', '/facts'], ['POST', '/facts', { fact: { title: 'x', place_id: NED } }], ['GET', '/facts/1'], ['PATCH', '/facts/1', { fact: { title: 'x' } }],
        ['DELETE', '/facts/1'], ['GET', '/facts/new'], ['GET', '/fact_checkings'], ['GET', '/fact_checkings/1'], ['PATCH', '/fact_checkings/1', { status: 'approved' }]]) {
        const r = await m.api(method, path, { token: C2, body });
        assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${method} ${path}`);
      }
      assert.equal((await m.api('GET', '/facts')).status, 401);
      assert.equal((await m.api('GET', '/places', { token: C2 })).status, 200);
    } finally { await m.stop(); }
  });

  test('FACTS=error500 / FACT_CHECKINGS=error500: that list answers 500; FACTS=empty: no seeded facts or checkings', async () => {
    const m = await startMock({ FACTS: 'error500', FACT_CHECKINGS: 'error500' });
    try {
      assert.equal((await m.api('GET', '/facts', { token: C2 })).status, 500);
      assert.equal((await m.api('GET', '/fact_checkings', { token: C2 })).status, 500);
      assert.equal((await m.api('GET', '/facts/1', { token: C2 })).status, 200, 'only the lists');
    } finally { await m.stop(); }
    const e = await startMock({ FACTS: 'empty' });
    try {
      assert.deepEqual([(await e.api('GET', '/facts', { token: C2 })).data, (await e.api('GET', '/fact_checkings', { token: C2 })).data], [[], []]);
      assert.match(e.log(), /FACTS=empty/);
    } finally { await e.stop(); }
  });

  test('review of step 2: FACT_REPLY=id — POST / PATCH /facts and PATCH /fact_checkings/:id answer {"id"} alone; FACT_REPLY=none — 204 with no body; the writes are done all the same (mock assumptions)', async () => {
    for (const [knob, look] of [['id', (r, id) => assert.deepEqual([r.status, r.data], [r.status === 201 ? 201 : 200, { id }])], ['none', (r) => assert.deepEqual([r.status, r.data], [204, null])]]) {
      const m = await startMock({ FACT_REPLY: knob });
      try {
        const add = await m.api('POST', '/facts', { token: C2, body: { fact: { title: 'Quiet rooms', description: '', place_id: NED } } });
        const id = knob === 'id' ? add.data.id : (await m.api('GET', '/facts', { token: C2 })).data.find((f) => f.title === 'Quiet rooms').id;
        look(add, id);
        look(await m.api('PATCH', `/facts/${id}`, { token: C2, body: { fact: { title: 'Quiet rooms at the back' } } }), id);
        look(await m.api('PATCH', '/fact_checkings/1', { token: C2, body: { status: 'rejected', comment: 'No' } }), 1);
        const rows = (await m.api('GET', '/fact_checkings', { token: C2 })).data;
        assert.deepEqual([(await m.api('GET', `/facts/${id}`, { token: C2 })).data.title, rows.find((c) => c.id === 1).status], ['Quiet rooms at the back', 'rejected']);
        assert.match(m.log(), new RegExp(`FACT_REPLY=${knob}`));
      } finally { await m.stop(); }
    }
  });

  test('review of step 2: FACT_CHECKINGS_DELAY_MS — GET /fact_checkings takes its rows when the request comes and sends them later, so a verdict made meanwhile is not in them (mock assumption)', async () => {
    const m = await startMock({ FACT_CHECKINGS_DELAY_MS: '400' });
    try {
      const slow = m.api('GET', '/fact_checkings', { token: C2 });
      await sleep(100);
      assert.equal((await m.api('PATCH', '/fact_checkings/1', { token: C2, body: { status: 'rejected' } })).status, 200);
      const before = (await slow).data.find((c) => c.id === 1).status;
      const after = (await m.api('GET', '/fact_checkings', { token: C2 })).data.find((c) => c.id === 1).status;
      assert.deepEqual([before, after], ['approved', 'rejected']);
    } finally { await m.stop(); }
  });
});

// Review of step 1 (29 Nov 2026): the amended judgement calls 55-44 of texts.js (factAssistants, factsAwaiting, factsMark,
// factUnchanged) against what the mock — modelled on Rails — really answers. Step 2's page draws from these helpers.
describe('1.7.0 review of step 1: the amended defaults against the mock', () => {
  const state = (fact, rows, llms, opts) => factAssistants(fact, rows, llms, opts).map((a) => [a.llm.id, a.state, a.verdict, a.comment, a.checking?.id ?? null]);

  test('an edit, then a round started by hand (FACT_RECHECK=keep, its first row slower than the first read): the old answers stay with their verdict, `earlier`, and nothing is awaited; the new answers take their place', async () => {
    const m = await startMock({ FACT_CHECK_START_MS: '600', FACT_CHECK_MS: '50', FACT_RECHECK: 'keep' });
    try {
      const t = freshCompany();
      const place = await placeOf(m, t, 'Wolk coffee');
      const llms = (await m.api('GET', '/llms', { token: t })).data;
      const created = (await m.api('POST', '/facts', { token: t, body: factBody({ title: 'best seats', description: '', placeId: place.id }) })).data;
      const read = async () => (await m.api('GET', '/fact_checkings', { token: t })).data;
      await sleep(1000);
      const first = await read();
      assert.deepEqual(state(created, first, llms).map((x) => x.slice(0, 3)), [[1, 'answered', null], [2, 'answered', null]]);
      assert.equal((await m.api('PATCH', factCheckingPath(first[0].id), { token: t, body: factVerdictBody('approved') })).status, 200);
      const edited = (await m.api('PATCH', factPath(created.id), { token: t, body: factBody({ title: 'best seats', description: 'By the window', placeId: place.id }) })).data;
      const old = await read();
      // The first defaults saw nothing to wait for: no row without text, as many rows as active assistants.
      assert.deepEqual([old.length, old.some((c) => c.response === null), old[0].status], [2, false, 'approved']);
      assert.deepEqual(state(edited, old, llms), [[1, 'answered', 'approved', null, old[0].id], [2, 'answered', null, null, old[1].id]]);
      assert.deepEqual(factAssistants(edited, old, llms).map((a) => a.earlier), [true, true]);
      assert.equal(factsAwaiting([edited], old, llms), false, 'an edit waits for nothing');
      await sleep(1000);
      const now = await read();
      assert.equal(now.length, 4);
      assert.deepEqual(state(edited, now, llms), [[1, 'answered', null, null, now[2].id], [2, 'answered', null, null, now[3].id]]);
      assert.deepEqual(factAssistants(edited, now, llms).map((a) => a.earlier), [false, false]);
      assert.deepEqual(factsMark([edited], now, llms), { kind: 'toCheck', n: 2 });
    } finally { await m.stop(); }
  });

  test('"Correct" after a "Wrong" with a comment (seed fact 1, Claude): the server keeps the old comment (nothing in the body clears it, question 129), and it is not quoted under the new verdict; nor after a "Wrong" sent with an empty field', async () => {
    const m = await startMock();
    try {
      const llms = (await m.api('GET', '/llms', { token: C2 })).data;
      const dogs = (await m.api('GET', '/facts', { token: C2 })).data[0];
      const before = (await m.api('GET', '/fact_checkings', { token: C2 })).data;
      assert.deepEqual(state(dogs, before, llms), [[1, 'answered', 'approved', null, 1], [2, 'answered', 'rejected', 'Dogs are welcome, but there is a £30 fee per night.', 2]]);
      const ok = await m.api('PATCH', factCheckingPath(2), { token: C2, body: factVerdictBody('approved') });
      assert.deepEqual([ok.data.status, ok.data.comment], ['approved', 'Dogs are welcome, but there is a £30 fee per night.'], 'the mock (as Rails) keeps it');
      assert.deepEqual(state(dogs, (await m.api('GET', '/fact_checkings', { token: C2 })).data, llms)[1], [2, 'answered', 'approved', null, 2]);
      const blank = await m.api('PATCH', factCheckingPath(2), { token: C2, body: factVerdictBody('rejected', '  ') });
      assert.deepEqual([blank.data.status, blank.data.comment], ['rejected', 'Dogs are welcome, but there is a £30 fee per night.']);
      const rows = (await m.api('GET', '/fact_checkings', { token: C2 })).data;
      assert.deepEqual(state(dogs, rows, llms, { noComment: new Set([2]) })[1], [2, 'answered', 'rejected', null, 2], 'judged here without a comment');
    } finally { await m.stop(); }
  });

  test('Save with nothing changed on seed fact 2 (description null, as c:583): factUnchanged says so and the page sends nothing — because the mock (as Rails) takes "" over null for a change and moves updated_at', async () => {
    const m = await startMock({ FACT_CHECK_START_MS: '0', FACT_CHECK_MS: '50' });
    try {
      const sweets = (await m.api('GET', '/facts', { token: C2 })).data[1];
      assert.deepEqual([sweets.title, sweets.description], ['Лучшие десерты в округе', null]);
      assert.equal(factUnchanged(sweets, { title: sweets.title, description: '' }), true, 'the editor shows null as an empty field');
      assert.equal(factUnchanged(sweets, { title: '  Лучшие десерты в округе ', description: '' }), true, 'spacing of the title only');
      assert.equal(factUnchanged(sweets, { title: sweets.title, description: 'With fresh berries' }), false);
      const rows = async () => (await m.api('GET', '/fact_checkings', { token: C2 })).data.filter((c) => c.fact_id === sweets.id).length;
      const n = await rows();
      const sent = await m.api('PATCH', factPath(sweets.id), { token: C2, body: factBody({ title: sweets.title, description: '', placeId: NED }) });
      assert.notEqual(sent.data.updated_at, sweets.updated_at, 'why the page must not send it: null -> "" is a change');
      await sleep(300);
      assert.equal(await rows(), n, 'nobody asked again (55-47)');
    } finally { await m.stop(); }
  });

  test('the seed\'s superseded waiting row (fact 2, Claude, first round) and its lost answer (fact 3, Claude): neither is shown nor counted for fact 2; fact 3 keeps the page waiting; the mark (55-49) says the answers to check first, then "waiting" for a day, then the facts', async () => {
    const m = await startMock();
    try {
      const llms = (await m.api('GET', '/llms', { token: C2 })).data;
      const facts = (await m.api('GET', '/facts', { token: C2 })).data;
      const rows = (await m.api('GET', '/fact_checkings', { token: C2 })).data;
      assert.deepEqual(state(facts[1], rows, llms), [[1, 'answered', null, null, 5], [2, 'answered', null, null, 6]]);
      assert.equal(factsAwaiting([facts[0], facts[1]], rows, llms), false, 'the old waiting row keeps nothing waiting');
      assert.deepEqual(state(facts[2], rows, llms).map((x) => x.slice(0, 2)), [[1, 'answered'], [2, 'waiting']]);
      assert.equal(factsAwaiting(facts, rows, llms), true);
      assert.deepEqual(factsMark(facts, rows, llms), { kind: 'toCheck', n: 3 }, 'fact 2 x 2 and fact 3 ChatGPT; the work first, though Claude is awaited (55-49)');
      const judged = rows.map((c) => (c.status === 'received' ? { ...c, status: 'approved' } : c));
      assert.deepEqual(factsMark(facts, judged, llms), { kind: 'waiting', n: 1 }, 'then only fact 3 Claude');
      assert.deepEqual(factsMark(facts, judged, llms, { now: Date.now() + 2 * 24 * 60 * 60 * 1000 }), { kind: 'done', n: 3 }, 'a day later it is not said to be on its way');
    } finally { await m.stop(); }
  });
});
