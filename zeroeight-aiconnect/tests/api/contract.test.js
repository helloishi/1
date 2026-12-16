// Contract tests against mock/server.js for zeroeight-api-air-v1-contract-1.7.1-202611301500 (1.3.1 + website_url,
// own/tags, the suggested_offerings ?place_id label and seven routes: responses, continue_chat, why_because,
// summaries, tags, web_offerings; 1.5.1: question_id, llm_id and category in the GET /responses rows; 1.6.0:
// districts, point_categories, points, existing_offering, weighted_offering, GET /responses?offering_id=,
// offering_id in the rows, geo questions and the full question object in GET /analytics_data/:id; 1.7.0: facts and
// fact_checkings, whose tests are in facts-55-44.test.js).
// Response shapes (keys AND their order) come from the contract's sample responses, through the fixture
// tests/contract/contract-1.7.1.json ("c:N" is a line of the 1.7.1 text; "1.5.0", "1.6.0" or "1.7.0" in a name says
// when the route came).
// Whatever the contract leaves open is a mock assumption (tests/README "Mock
// assumptions"); the tests that pin one say so in their names, with the backend question (85-99).
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { startMock, makeJwt, expiredJwt } from '../helpers/mock.js';
import { contract, shapeProblems, replyProblems, replyBeyond, sampleText, textAt } from '../contract/check.js';

let mock;
before(async () => { mock = await startMock({ SPEED: '20' }); }); // SPEED is accepted and ignored
after(async () => { await mock?.stop(); });

const call = (...a) => mock.api(...a);
const uniq = (p) => `${p} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const NED = 12;
// GET /suggested_offerings for The Ned: ?place_id is required (backend's answer to question 85, 11 Nov 2026).
const NED_SUGGESTED = `/suggested_offerings?place_id=${NED}`;
const C1 = makeJwt(1); // seed: nothing
const C2 = makeJwt(2); // seed: The Ned (12) + "Dog-friendly", "Rooftop bar" (+ 3 auto questions each; "Rooftop bar" also
// one active question added 2 hours before the mock started, with no answers: "Asked tonight")
const TONIGHT = 'Is the rooftop bar open in winter?';
let nextCompany = 100;
const freshCompany = () => makeJwt(nextCompany++); // every mutating test works in its own company

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const NOT_FOUND = { error: 'Not found' };
const BLANK = ["can't be blank"];
const MUST_EXIST = ['must exist'];

// Key orders of the contract samples, read from the fixture (1.5.0: no longer copied here, so the mock, the contract
// and these tests cannot drift apart).
const fieldsOf = (sample, nested) => {
  const { shape: s } = contract.samples[sample];
  const spec = s.type === 'array' ? s.items : s;
  return nested ? spec.nested[nested].fields : spec.fields;
};
const KEYS = {
  category: fieldsOf('categories#index'),
  llm: fieldsOf('llms#index'),
  place: fieldsOf('places#index'),
  offering: fieldsOf('offerings#index'),
  question: fieldsOf('questions#index'),
  questionTag: fieldsOf('questions#index', 'tags[]'),
  point: fieldsOf('analytics#index'),
  response: fieldsOf('analytics#show'),
  finding: fieldsOf('analytics#show', 'findings[]'),
  suggested: fieldsOf('suggested_offerings#index'),
  mention: fieldsOf('analytics#show', 'mentions[]'),
  recognized: fieldsOf('analytics#show', 'mentions[].recognized'),
  responseQuestion: fieldsOf('analytics#show', 'question'), // 1.6.0: the full question object (c:1270-1316)
  geoQuestion: contract.samples['questions#index'].shape.items.variants[0].fields, // 1.6.0: row 7 (c:850-896)
  geoPoint: fieldsOf('points#index'), // 1.6.0
  district: fieldsOf('districts#index'), // 1.6.0
  pointCategory: fieldsOf('point_categories#index'), // 1.6.0
  tag: fieldsOf('tags#index'),
  listed: fieldsOf('responses#index'),
  summary: fieldsOf('summaries#index'),
  summaryResponse: fieldsOf('summaries#index', 'response'),
  web: fieldsOf('web_offerings#index'),
};
// Every problem of a reply against a sample's shape (keys in order, types, nested records): [] when it matches.
const sampleProblems = (data, sample) => shapeProblems(data, contract.samples[sample].shape);

// 1.8.1: a question's keys that may be absent (its "dayphase", c:899), as the fixture says; present, in their place.
const OPTIONAL = contract.samples['questions#index'].shape.items.optional;
function shape(obj, keys, label) {
  assert.ok(obj && typeof obj === 'object' && !Array.isArray(obj), `${label} is an object`);
  assert.deepEqual(Object.keys(obj), keys.filter((k) => !OPTIONAL.includes(k) || Object.hasOwn(obj, k)), `${label}: keys as in the contract sample`);
}
function assertPlace(p) {
  shape(p, KEYS.place, 'place');
  assert.equal(typeof p.id, 'number');
  assert.ok(Number.isInteger(p.category_id), 'category_id is an integer');
  assert.equal(typeof p.company_id, 'number');
  assert.equal(typeof p.notes, 'string');
  assert.equal(typeof p.title, 'string');
  assert.ok(p.website_url === null || typeof p.website_url === 'string', 'website_url is a string or null (mock assumption, backend question 97)');
  assert.match(p.created_at, ISO);
  assert.match(p.updated_at, ISO);
}
function assertOffering(o) {
  shape(o, KEYS.offering, 'offering');
  assert.equal(typeof o.id, 'number');
  assert.equal(typeof o.place_id, 'number');
  assert.equal(typeof o.title, 'string');
  assert.match(o.created_at, ISO);
  assert.match(o.updated_at, ISO);
}
// 1.6.0: a geo question (it has the key point) has the keys of the sample's row 7 (c:850-896: point_id and point,
// no created_at / updated_at), checked by the fixture's variant; the others keep rows 1-2's (mock assumption, c:898).
function assertQuestion(q) {
  const geo = Object.hasOwn(q, 'point');
  shape(q, geo ? KEYS.geoQuestion : KEYS.question, geo ? 'geo question' : 'question');
  assert.deepEqual(sampleProblems([q], 'questions#index'), []);
  assert.equal(typeof q.id, 'number');
  assert.equal(typeof q.active, 'boolean');
  assert.equal(typeof q.offering_id, 'number');
  assert.equal(typeof q.own, 'boolean');
  assert.ok(Array.isArray(q.tags), 'tags is an array');
  for (const t of q.tags) shape(t, KEYS.questionTag, 'question.tags[]');
  assert.equal(typeof q.text, 'string');
  if (geo) {
    assert.ok(Number.isInteger(q.point_id) && q.point?.id === q.point_id, 'the point it was asked from, with its own id');
    shape(q.point, KEYS.geoPoint, 'question.point');
    return;
  }
  assert.match(q.created_at, ISO);
  assert.match(q.updated_at, ISO);
}
function assertPoint(p) {
  shape(p, KEYS.point, 'analytics point');
  assert.equal(typeof p.id, 'number');
  assert.match(p.created_at, ISO);
  assert.ok(Number.isInteger(p.mentions_count) && p.mentions_count >= 0, 'mentions_count is an integer >= 0');
  assert.ok(p.min_position === null || (Number.isInteger(p.min_position) && p.min_position >= 1 && p.min_position <= 12), `min_position ${p.min_position}`);
  if (p.mentions_count === 0) assert.equal(p.min_position, null, 'not named -> min_position null');
  if (p.min_position !== null) assert.ok(p.mentions_count >= 1, 'a position implies a mention');
}

async function newPlace(token, title = uniq('Contract Hotel'), extra = {}) {
  const r = await call('POST', '/places', { token, body: { place: { title, category_id: 1, notes: '', ...extra } } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data;
}
async function newOffering(token, placeId, title = uniq('Option')) {
  const r = await call('POST', '/offerings', { token, body: { offering: { title, place_id: placeId } } });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data;
}

// ---------------------------------------------------------------------------

describe('auth', () => {
  test('401 without token, with the exact JSON error', async () => {
    const r = await call('GET', '/places');
    assert.equal(r.status, 401);
    assert.deepEqual(r.data, { error: 'Please sign in again' });
  });
  test('401 with expired, forged, garbage, company-less or non-Bearer token', async () => {
    for (const token of [expiredJwt(1), makeJwt(1, { secret: 'nope' }), 'a.b.c', 'garbage', makeJwt(null)]) {
      const r = await call('GET', '/places', { token });
      assert.equal(r.status, 401, token);
      assert.deepEqual(r.data, { error: 'Please sign in again' });
    }
    const basic = await call('GET', '/places', { headers: { Authorization: `Basic ${makeJwt(1)}` } });
    assert.equal(basic.status, 401);
  });
  test('every v1.7.0 endpoint (the 1.5.0 routes, 1.6.0\'s five and the second form of GET /responses, 1.7.0\'s twelve) is behind auth', async () => {
    for (const [m, p] of [
      ['GET', '/categories'], ['GET', '/categories.json'], ['GET', '/llms'], ['GET', '/places'], ['POST', '/places'], ['GET', '/places/12'], ['PATCH', '/places/12'],
      ['PUT', '/places/12'], ['DELETE', '/places/12'], ['GET', '/places/new'], ['GET', '/places/12/edit'],
      ['GET', '/offerings'], ['POST', '/offerings'], ['GET', '/offerings/1'], ['PATCH', '/offerings/1'],
      ['PUT', '/offerings/1'], ['DELETE', '/offerings/1'], ['GET', '/offerings/new'], ['GET', '/offerings/1/edit'],
      ['GET', '/questions'], ['GET', '/questions/1'],
      ['POST', '/questions'], ['GET', '/questions/new'], ['GET', '/questions/1/edit'], ['PATCH', '/questions/1'], ['PUT', '/questions/1'], ['DELETE', '/questions/1'],
      ['GET', '/suggested_offerings'], ['GET', '/suggested_offerings.json'],
      ['GET', '/analytics_data.json?place_id=12&question_id=1&llm_id=1'], ['GET', '/analytics_data/1.json'],
      ['GET', '/suggested_offerings?place_id=12'], ['GET', '/tags'], ['GET', '/tags.json'],
      ['GET', '/responses?question_id=1'], ['POST', '/responses/1/continue_chat'], ['POST', '/responses/why_because'],
      ['GET', '/summaries?question_id=1'], ['POST', '/summaries'], ['GET', '/web_offerings?place_id=12'],
      ['GET', '/districts'], ['GET', '/point_categories'], ['GET', '/points'], ['GET', '/points.json'], ['GET', '/responses?offering_id=1'],
      ['POST', '/responses/existing_offering'], ['POST', '/responses/weighted_offering'],
      // 1.7.0 (c:230-242)
      ['GET', '/fact_checkings'], ['GET', '/fact_checkings/1'], ['PATCH', '/fact_checkings/1'], ['PUT', '/fact_checkings/1.json'],
      ['GET', '/facts'], ['POST', '/facts'], ['GET', '/facts/new'], ['GET', '/facts/1/edit'], ['GET', '/facts/1'], ['PATCH', '/facts/1'],
      ['PUT', '/facts/1'], ['DELETE', '/facts/1'],
    ]) {
      assert.equal((await call(m, p)).status, 401, `${m} ${p}`);
    }
  });
  test('/dev/login/company/1 redirects to /admin/authorized with a working JWT', async () => {
    const res = await fetch(`${mock.base}/dev/login/company/1`, { redirect: 'manual' });
    assert.equal(res.status, 302);
    const loc = new URL(res.headers.get('location'), mock.base);
    assert.equal(loc.pathname, '/admin/authorized');
    const token = loc.searchParams.get('token');
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    assert.deepEqual(Object.keys(payload).sort(), ['company_id', 'exp', 'iat', 'sub']);
    assert.equal(payload.company_id, 1);
    assert.equal((await call('GET', '/places', { token })).status, 200);
  });
  test('/users/sign_in page and /users/sign_out (form POST _method=delete, DELETE)', async () => {
    const page = await fetch(`${mock.base}/users/sign_in`);
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-type'), /text\/html/);
    const form = await fetch(`${mock.base}/users/sign_out`, {
      method: 'POST', redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: '_method=delete&authenticity_token=x',
    });
    assert.equal(form.status, 302);
    assert.equal(form.headers.get('location'), '/admin/');
    const del = await fetch(`${mock.base}/users/sign_out`, { method: 'DELETE', redirect: 'manual' });
    assert.equal(del.status, 302);
  });
});

describe('removed in v1.1.0', () => {
  test('pre-1.1.0 endpoints answer 404 Not found', async () => {
    for (const p of ['/features', '/locations', '/reasons', '/segments', '/places/12/runs', '/places/12/runs/latest', '/places/12/results']) {
      const r = await call('GET', p, { token: C2 });
      assert.equal(r.status, 404, p);
      assert.deepEqual(r.data, NOT_FOUND);
    }
    assert.equal((await call('POST', '/places/12/runs', { token: C2 })).status, 404);
    // 1.3.0: questions are no longer read-only (POST /questions is a route, see describe('questions CRUD')).
  });
});

// Contract lines 194-210: the sample rows, keys in this order.
const SAMPLE_CATEGORIES = [
  { id: 1, code: 'hotel', created_at: '2026-10-20T15:37:36.585Z', title: 'Hotel', updated_at: '2026-10-20T15:37:36.585Z' },
  { id: 2, code: 'cafe', created_at: '2026-10-20T16:11:05.553Z', title: 'Cafe', updated_at: '2026-10-20T16:11:05.553Z' },
];

describe('categories', () => {
  test('GET /categories and /categories.json: sample shape and key order, 4 rows, the sample rows verbatim', async () => {
    const r = await call('GET', '/categories', { token: C1 });
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 4);
    for (const c of r.data) {
      shape(c, KEYS.category, 'category');
      assert.ok(Number.isInteger(c.id));
      assert.equal(typeof c.code, 'string');
      assert.equal(typeof c.title, 'string');
      assert.match(c.created_at, ISO);
      assert.match(c.updated_at, ISO);
    }
    assert.deepEqual(r.data.slice(0, 2), SAMPLE_CATEGORIES);
    assert.deepEqual(r.data.map((c) => c.title), ['Hotel', 'Cafe', 'Restaurant', 'Company']);
    assert.deepEqual((await call('GET', '/categories.json', { token: C2 })).data, r.data, '.json suffix, same for every company');
  });
  test('only GET /categories exists: member routes and writes -> 404', async () => {
    for (const [m, p] of [['GET', '/categories/1'], ['POST', '/categories'], ['PATCH', '/categories/1'], ['DELETE', '/categories/1']]) {
      const r = await call(m, p, { token: C1, body: m === 'GET' || m === 'DELETE' ? undefined : { category: { title: 'x' } } });
      assert.equal(r.status, 404, `${m} ${p}`);
    }
  });
  test('hook CATEGORIES=error500 | empty | single', async () => {
    for (const [value, check] of [
      ['error500', (r) => { assert.equal(r.status, 500); }],
      ['empty', (r) => { assert.equal(r.status, 200); assert.deepEqual(r.data, []); }],
      ['single', (r) => { assert.equal(r.status, 200); assert.deepEqual(r.data, SAMPLE_CATEGORIES.slice(0, 1)); }],
    ]) {
      const m = await startMock({ CATEGORIES: value });
      try {
        check(await m.api('GET', '/categories.json', { token: C1 }));
      } finally {
        await m.stop();
      }
    }
  });
});

describe('llms', () => {
  test('GET /llms returns the seeded LLMs exactly', async () => {
    const r = await call('GET', '/llms', { token: C1 });
    assert.equal(r.status, 200);
    assert.deepEqual(r.data, [
      { id: 1, active: true, model: 'gpt-4o', provider: 'openai' },
      { id: 2, active: true, model: 'claude-opus-5-5', provider: 'anthropic' },
      { id: 3, active: false, model: 'gemini-2.5-pro', provider: 'google' },
    ]);
    for (const l of r.data) shape(l, KEYS.llm, 'llm');
    assert.deepEqual((await call('GET', '/llms.json', { token: C2 })).data, r.data, '.json suffix, same for every company');
  });
});

describe('places', () => {
  test('company 2 seed: exactly "The Ned" (id 12)', async () => {
    const r = await call('GET', '/places', { token: C2 });
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 1);
    assertPlace(r.data[0]);
    const { created_at, updated_at, ...rest } = r.data[0];
    assert.deepEqual(rest, { id: NED, category_id: 1, company_id: 2, notes: '', title: 'The Ned', website_url: 'https://the-ned.example/' });
    assert.equal(created_at, updated_at);
    assert.deepEqual((await call('GET', '/places.json', { token: C2 })).data, r.data);
  });
  test('company 1 seed: no places', async () => {
    const r = await call('GET', '/places', { token: C1 });
    assert.equal(r.status, 200);
    assert.deepEqual(r.data, []);
  });
  test('POST 201 with the stored values, then GET /places/:id and the list', async () => {
    const t = freshCompany();
    const cid = nextCompany - 1;
    const title = uniq('Contract Hotel');
    const r = await call('POST', '/places', { token: t, body: { place: { title: `  ${title} `, category_id: 1, notes: 'Near Bank' } } });
    assert.equal(r.status, 201);
    assertPlace(r.data);
    assert.equal(r.data.title, title, 'title trimmed');
    assert.equal(r.data.category_id, 1);
    assert.equal(r.data.company_id, cid, 'company from the token');
    assert.equal(r.data.notes, 'Near Bank');
    assert.equal(r.data.created_at, r.data.updated_at);
    const g = await call('GET', `/places/${r.data.id}`, { token: t });
    assert.equal(g.status, 200);
    assert.deepEqual(g.data, r.data);
    assert.deepEqual((await call('GET', `/places/${r.data.id}.json`, { token: t })).data, r.data);
    assert.deepEqual((await call('GET', '/places', { token: t })).data, [r.data]);
  });
  test('POST is idempotent by normalized title within the company (200), per company (201)', async () => {
    const t = freshCompany();
    const base = uniq('Dedupe');
    const a = await call('POST', '/places', { token: t, body: { place: { title: `The ${base} Hotel`, category_id: 1, notes: '' } } });
    assert.equal(a.status, 201);
    const b = await call('POST', '/places', { token: t, body: { place: { title: `${base.toUpperCase()}, London`, category_id: 1, notes: '' } } });
    assert.equal(b.status, 200);
    assert.deepEqual(b.data, a.data, 'existing place returned unchanged');
    const other = await call('POST', '/places', { token: freshCompany(), body: { place: { title: `The ${base} Hotel`, category_id: 1, notes: '' } } });
    assert.equal(other.status, 201);
    assert.notEqual(other.data.id, a.data.id);
    assert.equal((await call('GET', '/places', { token: t })).data.length, 1);
  });
  test('POST blank or missing title -> 422 {errors:{title:["can\'t be blank"]}}', async () => {
    const t = freshCompany();
    for (const body of [{ place: { title: '   ', category_id: 1 } }, { place: { category_id: 1 } }]) {
      const r = await call('POST', '/places', { token: t, body });
      assert.equal(r.status, 422, JSON.stringify(body));
      assert.deepEqual(r.data, { errors: { title: BLANK } });
    }
    assert.deepEqual((await call('GET', '/places', { token: t })).data, []);
  });
  test('POST without a valid category_id -> 422 {errors:{category_id:["must exist"]}}', async () => {
    const t = freshCompany();
    for (const category_id of [undefined, null, 999, 0, -1, 1.5, '', 'abc', true, [1]]) {
      const body = { place: { title: uniq('No category'), category_id, notes: '' } };
      const r = await call('POST', '/places', { token: t, body });
      assert.equal(r.status, 422, JSON.stringify(body));
      assert.deepEqual(r.data, { errors: { category_id: MUST_EXIST } });
    }
    const legacy = await call('POST', '/places', { token: t, body: { place: { title: uniq('Legacy'), category: 'hotel', notes: '' } } });
    assert.equal(legacy.status, 422, 'the 1.1.0 body (category: "hotel") is not enough');
    assert.deepEqual(legacy.data, { errors: { category_id: MUST_EXIST } });
    assert.deepEqual((await call('GET', '/places', { token: t })).data, []);
  });
  test('POST blank title and no category -> both errors in one hash; empty body too', async () => {
    const t = freshCompany();
    for (const body of [{ place: { title: ' ' } }, { place: {} }, {}]) {
      const r = await call('POST', '/places', { token: t, body });
      assert.equal(r.status, 422, JSON.stringify(body));
      assert.deepEqual(r.data, { errors: { title: BLANK, category_id: MUST_EXIST } });
    }
  });
  test('POST stores the chosen category; a legacy "category" key is ignored; "2" is coerced like Rails', async () => {
    const t = freshCompany();
    const cafe = await call('POST', '/places', { token: t, body: { place: { title: uniq('Cafe'), category_id: 2, notes: '' } } });
    assert.equal(cafe.status, 201);
    assertPlace(cafe.data);
    assert.equal(cafe.data.category_id, 2);
    const both = await call('POST', '/places', { token: t, body: { place: { title: uniq('Both'), category_id: 4, category: 'hotel', notes: '' } } });
    assert.equal(both.status, 201);
    assertPlace(both.data);
    assert.equal(both.data.category_id, 4);
    assert.equal('category' in both.data, false);
    const str = await call('POST', '/places', { token: t, body: { place: { title: uniq('String id'), category_id: '2', notes: '' } } });
    assert.equal(str.status, 201);
    assert.equal(str.data.category_id, 2);
  });
  test('POST dedupe by title ignores the category: the existing place comes back unchanged (200)', async () => {
    const t = freshCompany();
    const title = uniq('Same name');
    const a = await call('POST', '/places', { token: t, body: { place: { title, category_id: 1, notes: '' } } });
    const b = await call('POST', '/places', { token: t, body: { place: { title, category_id: 2, notes: '' } } });
    assert.equal(a.status, 201);
    assert.equal(b.status, 200);
    assert.deepEqual(b.data, a.data);
  });
  test('POST title containing "error500" -> 500', async () => {
    const t = freshCompany();
    const r = await call('POST', '/places', { token: t, body: { place: { title: uniq('error500'), category_id: 1 } } });
    assert.equal(r.status, 500);
    assert.equal(typeof r.data.error, 'string');
    assert.deepEqual((await call('GET', '/places', { token: t })).data, []);
  });
  test('PATCH and PUT update title/notes; blank title -> 422', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    await new Promise((r) => setTimeout(r, 5));
    const title = uniq('Renamed Hotel');
    const u = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { title, notes: 'Updated' } } });
    assert.equal(u.status, 200);
    assertPlace(u.data);
    assert.equal(u.data.title, title);
    assert.equal(u.data.notes, 'Updated');
    assert.equal(u.data.created_at, p.created_at);
    assert.ok(Date.parse(u.data.updated_at) > Date.parse(p.updated_at), 'updated_at bumped');
    const put = await call('PUT', `/places/${p.id}.json`, { token: t, body: { place: { notes: '' } } });
    assert.equal(put.status, 200);
    assert.equal(put.data.notes, '');
    assert.equal(put.data.title, title);
    const bad = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { title: ' ' } } });
    assert.equal(bad.status, 422);
    assert.deepEqual(bad.data, { errors: { title: BLANK } });
    assert.deepEqual((await call('GET', `/places/${p.id}`, { token: t })).data, put.data);
    for (const category_id of [999, null, 'abc']) {
      const badCat = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { category_id } } });
      assert.equal(badCat.status, 422, String(category_id));
      assert.deepEqual(badCat.data, { errors: { category_id: MUST_EXIST } });
    }
    assert.deepEqual((await call('GET', `/places/${p.id}`, { token: t })).data, put.data, 'a rejected PATCH changes nothing');
    const cat = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { category_id: 3 } } });
    assert.equal(cat.status, 200);
    assert.equal(cat.data.category_id, 3);
  });
  test('DELETE 204, then 404; offerings and questions go with it', async () => {
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('Delete Hotel'), ['Spa']);
    const [o] = await mock.offeringsOf(t, p.id);
    const [q] = await mock.questionsFor(t, o.id);
    const d = await call('DELETE', `/places/${p.id}`, { token: t });
    assert.equal(d.status, 204);
    assert.equal(d.data, null);
    assert.deepEqual((await call('GET', `/places/${p.id}`, { token: t })).data, NOT_FOUND);
    assert.equal((await call('DELETE', `/places/${p.id}`, { token: t })).status, 404);
    assert.deepEqual((await call('GET', '/places', { token: t })).data, []);
    assert.deepEqual((await call('GET', '/offerings', { token: t })).data, []);
    assert.equal((await call('GET', `/offerings/${o.id}`, { token: t })).status, 404);
    assert.deepEqual((await call('GET', '/questions', { token: t })).data, []);
    assert.equal((await call('GET', `/questions/${q.id}`, { token: t })).status, 404);
  });
  test('unknown, non-numeric and foreign ids -> 404 Not found on every member route', async () => {
    for (const id of ['999999', 'abc']) {
      const r = await call('GET', `/places/${id}`, { token: C1 });
      assert.equal(r.status, 404);
      assert.deepEqual(r.data, NOT_FOUND);
    }
    for (const [m, p, body] of [['GET', ''], ['GET', '/edit'], ['PATCH', '', { place: { title: 'Hacked' } }],
      ['PUT', '', { place: { title: 'Hacked' } }], ['DELETE', '']]) {
      const r = await call(m, `/places/${NED}${p}`, { token: C1, body });
      assert.equal(r.status, 404, `${m} /places/${NED}${p}`);
      assert.deepEqual(r.data, NOT_FOUND);
    }
    const ned = await call('GET', `/places/${NED}`, { token: C2 });
    assert.equal(ned.data.title, 'The Ned', 'foreign PATCH/DELETE did nothing');
  });
  test('GET /places/new (blank template) and /places/:id/edit (= show)', async () => {
    const n = await call('GET', '/places/new', { token: C2 });
    assert.equal(n.status, 200);
    shape(n.data, KEYS.place, 'places#new');
    assert.equal(n.data.id, null);
    assert.equal(n.data.category_id, null);
    assert.equal(n.data.website_url, null);
    const e = await call('GET', `/places/${NED}/edit`, { token: C2 });
    assert.equal(e.status, 200);
    assert.deepEqual(e.data, (await call('GET', `/places/${NED}`, { token: C2 })).data);
  });
});

describe('offerings', () => {
  test('company 2 seed: "Dog-friendly" and "Rooftop bar" for The Ned; company 1 sees none', async () => {
    const r = await call('GET', '/offerings', { token: C2 });
    assert.equal(r.status, 200);
    r.data.forEach(assertOffering);
    assert.deepEqual(r.data.map((o) => [o.place_id, o.title]), [[NED, 'Dog-friendly'], [NED, 'Rooftop bar']]);
    // Review C-5: no params in the contract (c:248): a query is ignored, the list is the caller's company's.
    assert.deepEqual((await call('GET', `/offerings?place_id=${NED}`, { token: C2 })).data, r.data);
    assert.deepEqual((await call('GET', `/offerings?place_id=999999`, { token: C2 })).data, r.data, 'an undefined param is ignored');
    assert.deepEqual((await call('GET', '/offerings', { token: C1 })).data, []);
    assert.deepEqual((await call('GET', `/offerings?place_id=${NED}`, { token: C1 })).data, [], 'another company\'s place: still none');
  });
  test('POST 201 shape; GET /:id; index lists all company offerings; ?place_id is ignored (review C-5)', async () => {
    const t = freshCompany();
    const a = await newPlace(t);
    const b = await newPlace(t);
    const c = await call('POST', '/offerings', { token: t, body: { offering: { title: ' Gym ', place_id: a.id } } });
    assert.equal(c.status, 201);
    assertOffering(c.data);
    assert.equal(c.data.title, 'Gym');
    assert.equal(c.data.place_id, a.id);
    assert.equal(c.data.created_at, c.data.updated_at);
    const spa = await newOffering(t, b.id, 'Spa');
    const pool = await newOffering(t, b.id, 'Pool'); // no FAIL_POOL here -> fine

    assert.deepEqual((await call('GET', `/offerings/${c.data.id}`, { token: t })).data, c.data);
    assert.deepEqual((await call('GET', `/offerings/${c.data.id}.json`, { token: t })).data, c.data);
    assert.deepEqual((await call('GET', '/offerings', { token: t })).data, [c.data, spa, pool], 'all offerings of all company places');
    for (const query of [`?place_id=${a.id}`, `.json?place_id=${b.id}`, '?place_id=999999', `?place_id=${NED}`]) {
      assert.deepEqual((await call('GET', `/offerings${query}`, { token: t })).data, [c.data, spa, pool], query);
    }
  });
  test('POST validation: 422 for blank title / missing place_id, 404 for a foreign place', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const cases = [
      [{ offering: { title: '', place_id: p.id } }, { title: BLANK }],
      [{ offering: { title: '  ', place_id: p.id } }, { title: BLANK }],
      [{ offering: { title: 'Gym' } }, { place_id: BLANK }],
      [{}, { title: BLANK, place_id: BLANK }],
    ];
    for (const [body, errors] of cases) {
      const r = await call('POST', '/offerings', { token: t, body });
      assert.equal(r.status, 422, JSON.stringify(body));
      assert.deepEqual(r.data, { errors });
    }
    for (const placeId of [NED, 999999]) {
      const r = await call('POST', '/offerings', { token: t, body: { offering: { title: 'Gym', place_id: placeId } } });
      assert.equal(r.status, 404);
      assert.deepEqual(r.data, NOT_FOUND);
    }
    assert.deepEqual((await mock.offeringsOf(C2, NED)).length, 2, 'nothing added to The Ned');
    assert.deepEqual((await call('GET', '/offerings', { token: t })).data, []);
  });
  test('PATCH / PUT title; blank -> 422', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id, 'Gym');
    await new Promise((r) => setTimeout(r, 5));
    const u = await call('PATCH', `/offerings/${o.id}`, { token: t, body: { offering: { title: 'Fitness centre' } } });
    assert.equal(u.status, 200);
    assertOffering(u.data);
    assert.equal(u.data.title, 'Fitness centre');
    assert.equal(u.data.place_id, p.id);
    assert.equal(u.data.created_at, o.created_at);
    assert.ok(Date.parse(u.data.updated_at) > Date.parse(o.updated_at));
    const put = await call('PUT', `/offerings/${o.id}`, { token: t, body: { offering: { title: '24h gym' } } });
    assert.equal(put.status, 200);
    assert.equal(put.data.title, '24h gym');
    const bad = await call('PATCH', `/offerings/${o.id}`, { token: t, body: { offering: { title: '' } } });
    assert.equal(bad.status, 422);
    assert.deepEqual(bad.data, { errors: { title: BLANK } });
    assert.deepEqual((await call('GET', `/offerings/${o.id}`, { token: t })).data, put.data);
  });
  test('DELETE 204 removes the offering and its questions; second DELETE 404', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const keep = await newOffering(t, p.id, 'Spa');
    const o = await newOffering(t, p.id, 'Gym');
    const qs = await mock.questionsFor(t, o.id);
    assert.equal(qs.length, 3);
    const d = await call('DELETE', `/offerings/${o.id}`, { token: t });
    assert.equal(d.status, 204);
    assert.equal(d.data, null);
    assert.deepEqual((await call('GET', `/offerings/${o.id}`, { token: t })).data, NOT_FOUND);
    assert.equal((await call('DELETE', `/offerings/${o.id}`, { token: t })).status, 404);
    assert.deepEqual(await mock.offeringsOf(t, p.id), [keep]);
    for (const q of qs) assert.equal((await call('GET', `/questions/${q.id}`, { token: t })).status, 404);
    assert.ok((await call('GET', '/questions', { token: t })).data.every((q) => q.offering_id === keep.id));
  });
  test('foreign / unknown offering -> 404 on GET, edit, PATCH, PUT, DELETE', async () => {
    const [own] = (await call('GET', '/offerings', { token: C2 })).data;
    for (const [m, p, body] of [['GET', `/offerings/${own.id}`], ['GET', `/offerings/${own.id}/edit`],
      ['PATCH', `/offerings/${own.id}`, { offering: { title: 'x' } }], ['PUT', `/offerings/${own.id}`, { offering: { title: 'x' } }],
      ['DELETE', `/offerings/${own.id}`], ['GET', '/offerings/999999'], ['GET', '/offerings/abc']]) {
      const r = await call(m, p, { token: C1, body });
      assert.equal(r.status, 404, `${m} ${p}`);
      assert.deepEqual(r.data, NOT_FOUND);
    }
    assert.deepEqual((await call('GET', `/offerings/${own.id}`, { token: C2 })).data, own, 'untouched');
  });
  test('GET /offerings/new (blank template) and /offerings/:id/edit (= show)', async () => {
    const n = await call('GET', '/offerings/new', { token: C2 });
    assert.equal(n.status, 200);
    shape(n.data, KEYS.offering, 'offerings#new');
    assert.equal(n.data.id, null);
    const e = await call('GET', '/offerings/1/edit', { token: C2 });
    assert.equal(e.status, 200);
    assert.deepEqual(e.data, (await call('GET', '/offerings/1', { token: C2 })).data);
  });
});

describe('questions', () => {
  const autoTexts = (title) => [
    [true, `Which hotels in London are best for ${title.toLowerCase()}?`],
    [true, `I'm visiting London for a weekend. Can you recommend a hotel with ${title.toLowerCase()}?`],
    [false, `Old question about ${title}`],
  ];

  test('company 2 seed: 3 questions per offering (2 active, 1 inactive) dated before their answers, + one active "Rooftop bar" question added today; company 1 sees none', async () => {
    const offerings = (await call('GET', '/offerings', { token: C2 })).data;
    const r = await call('GET', '/questions', { token: C2 });
    assert.equal(r.status, 200);
    r.data.forEach(assertQuestion);
    const rooftop = offerings.find((o) => o.title === 'Rooftop bar');
    assert.deepEqual(
      r.data.map((q) => [q.offering_id, q.active, q.text]),
      [...offerings.flatMap((o) => autoTexts(o.title).map(([a, text]) => [o.id, a, text])), [rooftop.id, true, TONIGHT]],
    );
    const day = 86400e3;
    // 1.6.0 (mock assumption): The Ned's second Dog-friendly question is a geo question asked from Trafalgar Square
    // (point 2); as the sample's row 7 it has no created_at.
    assert.deepEqual(r.data.filter((q) => Object.hasOwn(q, 'point')).map((q) => [q.id, q.point_id, q.point.title, q.text]),
      [[2, 2, 'Trafalgar Square', autoTexts('Dog-friendly')[1][1]]]);
    for (const q of r.data.slice(0, -1).filter((x) => !Object.hasOwn(x, 'point'))) assert.ok(Date.now() - Date.parse(q.created_at) > 45 * day, `${q.id}: older than its answers`);
    const tonight = r.data.at(-1);
    assert.ok(Date.now() - Date.parse(tonight.created_at) < day, 'added less than a day ago');
    for (const l of [1, 2, 3]) assert.deepEqual((await mock.analytics(C2, NED, tonight.id, l)).data, [], 'not asked yet: no answers');
    assert.deepEqual((await call('GET', '/questions', { token: C1 })).data, []);
  });
  test('creating an offering auto-creates its questions; ?offering_id is ignored (review C-5); GET /:id', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const a = await newOffering(t, p.id, 'Late check-out');
    const b = await newOffering(t, p.id, 'Spa');
    const qa = await mock.questionsFor(t, a.id);
    qa.forEach(assertQuestion);
    assert.deepEqual(qa.map((q) => [q.active, q.text]), autoTexts('Late check-out'));
    assert.ok(qa.every((q) => q.offering_id === a.id));
    const qb = await mock.questionsFor(t, b.id);
    assert.deepEqual(qb.map((q) => [q.active, q.text]), autoTexts('Spa'));
    assert.deepEqual((await call('GET', '/questions', { token: t })).data, [...qa, ...qb]);
    assert.deepEqual((await call('GET', '/questions.json?offering_id=999999', { token: t })).data, [...qa, ...qb], 'an undefined param is ignored');
    assert.deepEqual((await call('GET', `/questions?offering_id=${a.id}`, { token: t })).data, [...qa, ...qb]);
    const g = await call('GET', `/questions/${qa[2].id}`, { token: t });
    assert.equal(g.status, 200);
    assert.deepEqual(g.data, qa[2]);
    assert.deepEqual((await call('GET', `/questions/${qa[0].id}.json`, { token: t })).data, qa[0]);
  });
  test('hook: offering title containing "noq" gets no questions', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id, 'Parking NoQ');
    assert.deepEqual(await mock.questionsFor(t, o.id), []);
    assert.deepEqual((await call('GET', '/questions', { token: t })).data, []);
  });
  test('foreign / unknown question -> 404', async () => {
    for (const id of ['1', '999999', 'abc']) {
      const r = await call('GET', `/questions/${id}`, { token: C1 });
      assert.equal(r.status, 404, id);
      assert.deepEqual(r.data, NOT_FOUND);
    }
    assert.equal((await call('GET', '/questions/1', { token: C2 })).status, 200);
  });
});

describe('questions CRUD (contract 1.3.1, c:172-179, params c:206-209)', () => {
  const body = (text, offeringId) => ({ question: { text, offering_id: offeringId } });
  // A create sends :language_id, required by 2.0.0 c:355 (English, row 1 of GET /languages).
  const created = (text, offeringId) => ({ question: { text, offering_id: offeringId, language_id: 1 } });
  test('POST 201: active false without the param (schema default), no user_id in the JSON, listed by the index; GET /:id, /:id/edit, /new', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id, 'Late check-out');
    const before = await mock.questionsFor(t, o.id);
    const r = await call('POST', '/questions', { token: t, body: created('  Can I check out at 2pm?  ', o.id) });
    assert.equal(r.status, 201);
    assertQuestion(r.data);
    assert.deepEqual([r.data.active, r.data.offering_id, r.data.text], [false, o.id, 'Can I check out at 2pm?']);
    assert.equal(r.data.created_at, r.data.updated_at);
    assert.deepEqual(await mock.questionsFor(t, o.id), [...before, r.data], 'appended to the index, after the auto questions');
    assert.deepEqual((await call('GET', `/questions/${r.data.id}.json`, { token: t })).data, r.data);
    assert.deepEqual((await call('GET', `/questions/${r.data.id}/edit`, { token: t })).data, r.data);
    const n = await call('GET', '/questions/new', { token: t });
    assert.equal(n.status, 200);
    // 1.5.0: own null (a blank record has no owner yet) and tags [] in the sample's key order (mock assumption).
    // 1.8.1: a blank record has no language yet (null) and no days ([]); no dayphase key (none set). Mock assumption.
    assert.deepEqual(n.data, { id: null, active: false, offering_id: null, own: null, tags: [], created_at: null, text: null, updated_at: null, language: null, wdays: [] });
  });
  test('1.3.1 c:209: POST honours question.active (true -> active, false -> inactive, absent or not a boolean -> false); either way no answers yet', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id, 'Breakfast');
    const post = async (text, extra) => (await call('POST', '/questions', { token: t, body: { question: { text, offering_id: o.id, language_id: 1, ...extra } } })).data;
    const on = await post('Is breakfast late?', { active: true });
    assertQuestion(on);
    assert.equal(on.active, true);
    assert.ok(Math.abs(Date.now() - Date.parse(on.created_at)) < 60e3, 'created now');
    assert.equal((await post('Is breakfast vegan?', { active: false })).active, false);
    assert.equal((await post('Is breakfast free?', {})).active, false);
    assert.equal((await post('Is breakfast hot?', { active: 'yes' })).active, false);
    assert.equal((await post('Is breakfast big?', { active: null })).active, false);
    for (const l of [1, 2]) assert.deepEqual((await mock.analytics(t, p.id, on.id, l)).data, [], 'the nightly run has not asked it yet');
  });
  test('1.3.1 c:209: PATCH / PUT take active too (a boolean; the frontend never sends it); text-only updates leave it as it is', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id, 'Pool');
    const q = (await call('POST', '/questions', { token: t, body: { question: { text: 'Is the pool heated?', offering_id: o.id, active: true, language_id: 1 } } })).data;
    const kept = await call('PATCH', `/questions/${q.id}`, { token: t, body: body('Is the pool heated in winter?', o.id) });
    assert.deepEqual([kept.status, kept.data.active], [200, true]);
    const off = await call('PATCH', `/questions/${q.id}`, { token: t, body: { question: { active: false } } });
    assert.deepEqual([off.status, off.data.active, off.data.text], [200, false, 'Is the pool heated in winter?']);
    const on = await call('PUT', `/questions/${q.id}.json`, { token: t, body: { question: { active: true } } });
    assert.equal(on.data.active, true);
    const junk = await call('PATCH', `/questions/${q.id}`, { token: t, body: { question: { active: 'no' } } });
    assert.equal(junk.data.active, true, 'not a boolean: ignored');
  });
  test('a new question has no answers yet: GET /analytics_data -> [] for every assistant', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id);
    const q = (await call('POST', '/questions', { token: t, body: created('Is it quiet at night?', o.id) })).data;
    for (const llm of [1, 2]) {
      const r = await mock.analytics(t, p.id, q.id, llm);
      assert.equal(r.status, 200);
      assert.deepEqual(r.data, []);
    }
  });
  test('POST 422 shapes: blank text, missing offering_id (both in one hash); 404 for a foreign or unknown offering', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id);
    for (const text of ['', '   ', null]) {
      const r = await call('POST', '/questions', { token: t, body: created(text, o.id) });
      assert.equal(r.status, 422, JSON.stringify(text));
      assert.deepEqual(r.data, { errors: { text: BLANK } });
    }
    const noOffer = await call('POST', '/questions', { token: t, body: { question: { text: 'Is it quiet?', language_id: 1 } } });
    assert.equal(noOffer.status, 422);
    assert.deepEqual(noOffer.data, { errors: { offering: MUST_EXIST } });
    const both = await call('POST', '/questions', { token: t, body: {} });
    assert.deepEqual([both.status, both.data], [422, { errors: { text: BLANK, offering: MUST_EXIST, language: MUST_EXIST } }]); // c:353-355
    for (const id of [1, 999999]) { // offering 1 is The Ned's (company 2)
      const r = await call('POST', '/questions', { token: t, body: created('Is it quiet?', id) });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
    }
  });
  test('hooks: text with "error500" -> 500, with "taken" -> 422 {errors:{text:["has already been taken"]}} (POST and PATCH); duplicates are not refused', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id);
    assert.equal((await call('POST', '/questions', { token: t, body: created('Boom error500', o.id) })).status, 500);
    const taken = await call('POST', '/questions', { token: t, body: created('Already taken', o.id) });
    assert.deepEqual([taken.status, taken.data], [422, { errors: { text: ['has already been taken'] } }]);
    const one = (await call('POST', '/questions', { token: t, body: created('Is it quiet?', o.id) })).data;
    const two = await call('POST', '/questions', { token: t, body: created('Is it quiet?', o.id) });
    assert.equal(two.status, 201, 'the mock leaves duplicates to the frontend');
    assert.equal((await call('PATCH', `/questions/${one.id}`, { token: t, body: body('error500 now', o.id) })).status, 500);
    assert.equal((await call('PATCH', `/questions/${one.id}`, { token: t, body: body('taken now', o.id) })).status, 422);
    assert.equal((await call('GET', `/questions/${one.id}`, { token: t })).data.text, 'Is it quiet?', 'a failed update changes nothing');
  });
  test('PATCH / PUT: new text (trimmed), another offering of the company; active unchanged without the param; blank -> 422; foreign offering -> 422 offering', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const a = await newOffering(t, p.id, 'Spa');
    const b = await newOffering(t, p.id, 'Gym');
    const [auto] = await mock.questionsFor(t, a.id); // active
    const r = await call('PATCH', `/questions/${auto.id}`, { token: t, body: body(' Which spa is best? ', a.id) });
    assert.equal(r.status, 200);
    assertQuestion(r.data);
    assert.deepEqual([r.data.text, r.data.active, r.data.offering_id, r.data.created_at], ['Which spa is best?', true, a.id, auto.created_at]);
    const moved = await call('PUT', `/questions/${auto.id}.json`, { token: t, body: body('Which gym is best?', b.id) });
    assert.deepEqual([moved.status, moved.data.offering_id, moved.data.active], [200, b.id, true]);
    const blank = await call('PATCH', `/questions/${auto.id}`, { token: t, body: body(' ', b.id) });
    assert.deepEqual([blank.status, blank.data], [422, { errors: { text: BLANK } }]);
    const foreign = await call('PATCH', `/questions/${auto.id}`, { token: t, body: body('Which gym?', 1) });
    assert.deepEqual([foreign.status, foreign.data], [422, { errors: { offering: MUST_EXIST } }]);
    const same = await call('PATCH', `/questions/${auto.id}`, { token: t, body: body('Which gym is best?', b.id) });
    assert.equal(same.data.updated_at, moved.data.updated_at, 'nothing changed: updated_at kept');
  });
  test('DELETE 204, then 404; its answers go with it; other questions stay', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id);
    const [q1, q2] = await mock.questionsFor(t, o.id);
    const [pt] = (await mock.analytics(t, p.id, q1.id, 1)).data;
    assert.equal((await call('GET', `/analytics_data/${pt.id}`, { token: t })).status, 200);
    const d = await call('DELETE', `/questions/${q1.id}`, { token: t });
    assert.equal(d.status, 204);
    assert.equal(d.data, null, 'no body');
    assert.deepEqual([(await call('DELETE', `/questions/${q1.id}`, { token: t })).status, (await call('GET', `/questions/${q1.id}`, { token: t })).status], [404, 404]);
    assert.equal((await call('GET', `/analytics_data/${pt.id}`, { token: t })).status, 404, 'its answers are gone');
    assert.ok((await mock.questionsFor(t, o.id)).some((q) => q.id === q2.id));
  });
  test('foreign / unknown / non-numeric question -> 404 on GET, edit, PATCH, PUT, DELETE', async () => {
    for (const id of ['1', '999999', 'abc']) {
      for (const [m, p, b] of [['GET', `/questions/${id}`], ['GET', `/questions/${id}/edit`], ['PATCH', `/questions/${id}`, body('x', 1)],
        ['PUT', `/questions/${id}`, body('x', 1)], ['DELETE', `/questions/${id}`]]) {
        const r = await call(m, p, { token: C1, body: b });
        assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${m} ${p}`);
      }
    }
  });
});

describe('suggested_offerings (contract 1.3.0, c:181, sample c:290-422; ?place_id required since the backend\'s answer to question 85 of 11 Nov 2026)', () => {
  test('The Ned: 9 rows, the sample keys in order, types of the schema (c:179-189)', async () => {
    const r = await call('GET', NED_SUGGESTED, { token: C2 });
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 9);
    for (const x of r.data) {
      shape(x, KEYS.suggested, 'suggestion');
      for (const k of ['id', 'base_response_id', 'place_id', 'prompt_id', 'response_id']) assert.ok(Number.isInteger(x[k]), k);
      assert.ok(x.offering_id === null || Number.isInteger(x.offering_id));
      assert.ok(x.title === null || typeof x.title === 'string');
      assert.equal(typeof x.argumentation, 'string');
      assert.equal(x.comments, null);
      assert.match(x.created_at, ISO);
      assert.equal(x.place_id, NED);
    }
    assert.deepEqual((await call('GET', `/suggested_offerings.json?place_id=${NED}`, { token: C2 })).data, r.data, 'with .json');
  });
  test('The Ned rows cover the frontend filter: 1 linked to Dog-friendly, 1 "rooftop bar", 1 older duplicate, 1 null title, 5 to show (EN and RU)', async () => {
    const rows = (await call('GET', NED_SUGGESTED, { token: C2 })).data;
    const offers = (await call('GET', '/offerings', { token: C2 })).data;
    const dogs = offers.find((o) => o.title === 'Dog-friendly');
    assert.deepEqual(rows.filter((x) => x.offering_id !== null).map((x) => [x.title, x.offering_id]), [['Dogs welcome', dogs.id]]);
    assert.deepEqual(rows.filter((x) => x.title === null).length, 1);
    assert.ok(rows.some((x) => x.title === 'rooftop bar') && offers.some((o) => o.title === 'Rooftop bar'));
    const pools = rows.filter((x) => x.title === 'Rooftop pool');
    assert.equal(pools.length, 2);
    assert.ok(Date.parse(pools[0].created_at) < Date.parse(pools[1].created_at), 'one older duplicate');
    const shown = new Set(['Rooftop pool', "Members' club", 'Late-night dining', 'Spa and gym', 'Vaulted bar in the old bank hall']);
    assert.deepEqual(new Set(rows.filter((x) => x.title && x.offering_id === null && x.title !== 'rooftop bar').map((x) => x.title)), shown);
    assert.ok(rows.every((x) => !/[А-Яа-я]/.test(x.argumentation)), 'English argumentation (owner, 1 Dec 2026)');
    const ru = await withMock({ ANSWERS_RU: '1' }, async (own) => (await own.api('GET', NED_SUGGESTED, { token: C2 })).data);
    assert.deepEqual(ru.map((x) => [x.id, x.title, x.offering_id]), rows.map((x) => [x.id, x.title, x.offering_id]), 'ANSWERS_RU=1: the same rows');
    assert.ok(ru.some((x) => /[А-Яа-я]/.test(x.argumentation)) && ru.some((x) => !/[А-Яа-я]/.test(x.argumentation)), 'ANSWERS_RU=1: Russian and English argumentation');
  });
  test('only GET exists: member routes and writes -> 404; a new place of a company without suggestions gets []', async () => {
    for (const [m, p] of [['GET', '/suggested_offerings/1'], ['POST', '/suggested_offerings'], ['PATCH', '/suggested_offerings/1'], ['DELETE', '/suggested_offerings/1']]) {
      const r = await call(m, p, { token: C2, body: m === 'GET' || m === 'DELETE' ? undefined : {} });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${m} ${p}`);
    }
    const t = freshCompany();
    const p = await newPlace(t);
    const r = await call('GET', `/suggested_offerings?place_id=${p.id}`, { token: t });
    assert.deepEqual([r.status, r.data], [200, []]);
  });
  test('Add as an offering: POST /offerings leaves the suggestion unlinked (no link endpoint, backend question 39); a deleted business: its suggestions -> 404 (own mock)', async () => {
    const own = await startMock();
    try {
      const t = makeJwt(2);
      const before = (await own.api('GET', NED_SUGGESTED, { token: t })).data;
      assert.equal(before.length, 9);
      const added = await own.api('POST', '/offerings', { token: t, body: { offering: { title: 'Late-night dining', place_id: NED } } });
      assert.equal(added.status, 201);
      assert.deepEqual((await own.api('GET', NED_SUGGESTED, { token: t })).data, before, 'unchanged: still offering_id null');
      assert.equal((await own.api('DELETE', `/places/${NED}`, { token: t })).status, 204);
      const gone = await own.api('GET', NED_SUGGESTED, { token: t });
      assert.deepEqual([gone.status, gone.data], [404, NOT_FOUND]);
    } finally {
      await own.stop();
    }
  });
  test('hook SUGGESTED=error500 | empty: error500 before any check (also without ?place_id); empty only for a place of the caller\'s company', async () => {
    const ERROR = [500, { error: 'Something went wrong' }];
    for (const [value, ned, none, foreign] of [
      ['error500', ERROR, ERROR, ERROR],
      ['empty', [200, []], [404, NOT_FOUND], [404, NOT_FOUND]],
    ]) {
      const own = await startMock({ SUGGESTED: value });
      try {
        for (const [token, p, expected] of [[C2, NED_SUGGESTED, ned], [C2, '/suggested_offerings', none], [C1, NED_SUGGESTED, foreign]]) {
          const r = await own.api('GET', p, { token });
          assert.deepEqual([r.status, r.data], expected, `${value} ${p}`);
        }
      } finally {
        await own.stop();
      }
    }
  });
  test('hook SUGGESTED=many (package P3): The Ned gets 180 more rows, unique titles, long ones, contract-shaped, unlinked; English, half Russian under ANSWERS_RU=1', async () => {
    for (const ru of [false, true]) {
      const own = await startMock(ru ? { SUGGESTED: 'many', ANSWERS_RU: '1' } : { SUGGESTED: 'many' });
      try {
        const { status, data: rows } = await own.api('GET', NED_SUGGESTED, { token: C2 });
        assert.equal(status, 200);
        assert.equal(rows.length, 9 + 180);
        const extra = rows.slice(9);
        assert.equal(new Set(extra.map((x) => x.title)).size, 180, 'unique titles');
        assert.ok(extra.every((x) => x.place_id === NED && x.offering_id === null && typeof x.argumentation === 'string' && !Number.isNaN(Date.parse(x.created_at))));
        const cyr = extra.filter((x) => /[А-Яа-я]/.test(x.title) || /[А-Яа-я]/.test(x.argumentation));
        if (ru) {
          assert.equal(cyr.length, 90, 'ANSWERS_RU=1: half in Russian');
          assert.ok(extra.some((x) => /[А-Яа-я]/.test(x.title) && x.title.length > 50) && extra.some((x) => !/[А-Яа-я]/.test(x.title) && x.title.length > 50), 'long titles in both languages');
        } else {
          assert.equal(cyr.length, 0, 'all English');
          assert.ok(extra.filter((x) => x.title.length > 50).length >= 36, 'long titles');
        }
        assert.deepEqual(Object.keys(extra[0]).sort(), Object.keys(rows[0]).sort(), 'the same fields as the seeded rows');
      } finally {
        await own.stop();
      }
    }
  });
});

// ---------------------------------------------------------------------------
// Analytics
// ---------------------------------------------------------------------------

// Checks one GET /analytics_data/:id against its point, question and the company's place title.
function assertResponseConsistent(resp, point, question, placeTitle) {
  shape(resp, KEYS.response, 'analytics response');
  assert.equal(resp.id, point.id);
  assert.equal(resp.created_at, point.created_at);
  shape(resp.question, KEYS.responseQuestion, 'response.question');
  // 1.3.0 (c:459-466): findings always there; every third response (id % 3 === 1) has 1-2, the rest none.
  assert.ok(Array.isArray(resp.findings), 'findings is an array');
  for (const f of resp.findings) {
    shape(f, KEYS.finding, 'finding');
    assert.ok(Number.isInteger(f.id));
    assert.equal(typeof f.text, 'string');
    assert.ok(f.text.trim().length > 0, 'text is not null and not blank (findings.text null: false)');
    assert.match(f.created_at, ISO);
    assert.match(f.updated_at, ISO);
    assert.ok(Date.parse(f.created_at) > Date.parse(resp.created_at), 'written after the answer');
  }
  assert.equal(resp.findings.length, resp.id % 3 !== 1 ? 0 : resp.id % 6 === 1 ? 2 : 1, `findings of response ${resp.id}`);
  // 1.6.0 (c:1270-1316): the full question object; for a question that is not geo point_id and point are null (mock
  // assumption), for a geo one they name its point (c:1206). 1.8.1 (c:1308-1315): then its language, its dayphase
  // when it has one (the sample shows none: backend question 142; the mock gives it as GET /questions does) and wdays.
  const geoPoint = Object.hasOwn(question, 'point') ? question.point : null;
  assert.deepEqual(resp.question, {
    id: question.id, active: question.active, offering_id: question.offering_id, point_id: geoPoint ? geoPoint.id : null, own: question.own,
    point: geoPoint, tags: question.tags, text: question.text, language: question.language,
    ...(Object.hasOwn(question, 'dayphase') ? { dayphase: question.dayphase } : {}), wdays: question.wdays,
  });
  assert.ok(Array.isArray(resp.mentions));
  const ids = new Set();
  for (const m of resp.mentions) {
    shape(m, KEYS.mention, 'mention');
    shape(m.recognized, KEYS.recognized, 'mention.recognized');
    assert.equal(typeof m.id, 'number');
    assert.ok(!ids.has(m.id), 'mention ids unique');
    ids.add(m.id);
    assert.equal(typeof m.context, 'string');
    assert.ok(m.context.length > 0 && m.context.length <= 300, `context length ${m.context.length}`);
    assert.ok(m.position === null || Number.isInteger(m.position));
    assert.equal(typeof m.recognized.id, 'number');
    assert.equal(m.recognized.category_id, 1);
    assert.equal(typeof m.recognized.title, 'string');
  }
  const ranked = resp.mentions.filter((m) => m.position !== null);
  assert.deepEqual(ranked.map((m) => m.position), ranked.map((_, i) => i + 1), 'ranked positions are 1..N, in order');
  assert.ok(ranked.length >= Math.max(point.min_position ?? 0, 3), `N=${ranked.length} >= max(min_position, 3)`);

  const ours = resp.mentions.filter((m) => m.recognized.title === placeTitle);
  assert.equal(ours.length, point.mentions_count, 'mentions of our place = mentions_count');
  const ourPositions = ours.map((m) => m.position).filter((p) => p !== null);
  assert.equal(ourPositions.length ? Math.min(...ourPositions) : null, point.min_position, 'min_position = best position of our place');
  if (point.min_position !== null) assert.equal(ranked[point.min_position - 1].recognized.title, placeTitle, 'our place sits at min_position');
  const others = ranked.filter((m) => m.recognized.title !== placeTitle).map((m) => m.recognized.title);
  assert.equal(new Set(others).size, others.length, 'competitors are listed once');

  const text = resp.response_text;
  assert.equal(typeof text, 'string');
  assert.ok(!/^\d+\./.test(text), 'starts with an intro sentence');
  let at = 0;
  for (const m of ranked) {
    const line = `${m.position}. **${m.recognized.title}**: ${m.context}`;
    const idx = text.indexOf(line, at);
    assert.ok(idx >= at, `response_text lists "${line.slice(0, 50)}…" in order`);
    at = idx + line.length;
  }
  for (const m of resp.mentions.filter((x) => x.position === null)) assert.ok(text.indexOf(m.context, at) > at, 'unranked mention after the list');
  assert.ok(text.length - at > 40, 'ends with an outro sentence');
  if (point.mentions_count === 0) assert.ok(!text.includes(placeTitle), 'our place is absent from the answer');
}

let nedSeries = []; // [{question, llm, points}] for every Ned question x llm, filled by the index suite

describe('analytics_data index', () => {
  test('422 for each missing (or blank) required parameter', async () => {
    const all = { place_id: '12', question_id: '1', llm_id: '1' };
    for (const k of Object.keys(all)) {
      for (const v of [undefined, '']) {
        const params = { ...all };
        if (v === undefined) delete params[k]; else params[k] = v;
        const r = await call('GET', `/analytics_data.json?${new URLSearchParams(params)}`, { token: C2 });
        assert.equal(r.status, 422, `${k}=${v}`);
        assert.deepEqual(r.data, { errors: { [k]: ['is required'] } });
      }
    }
    const none = await call('GET', '/analytics_data', { token: C2 });
    assert.equal(none.status, 422);
    assert.deepEqual(none.data, { errors: { place_id: ['is required'], question_id: ['is required'], llm_id: ['is required'] } });
  });

  test('404 for foreign/unknown place, foreign/unknown question, question of another place, unknown llm', async () => {
    const t = freshCompany();
    const p1 = await mock.seedPlace(t, uniq('Scope One'), ['Gym']);
    const p2 = await newPlace(t, uniq('Scope Two'));
    const [own] = await mock.questionsFor(t, (await mock.offeringsOf(t, p1.id))[0].id);
    assert.equal((await mock.analytics(t, p1.id, own.id, 1)).status, 200, 'baseline');
    for (const [placeId, questionId, llmId, why] of [
      [NED, own.id, 1, 'foreign place'], [999999, own.id, 1, 'unknown place'], ['abc', own.id, 1, 'non-numeric place'],
      [p1.id, 1, 1, 'foreign question'], [p1.id, 999999, 1, 'unknown question'],
      [p2.id, own.id, 1, 'question of another place of the same company'],
      [p1.id, own.id, 99, 'unknown llm'], [p1.id, own.id, 'abc', 'non-numeric llm'],
    ]) {
      const r = await mock.analytics(t, placeId, questionId, llmId);
      assert.equal(r.status, 404, why);
      assert.deepEqual(r.data, NOT_FOUND, why);
    }
    assert.equal((await mock.analytics(C1, NED, 1, 1)).status, 404, 'company 1 cannot read The Ned');
  });

  test('hook INACTIVE_UNANSWERED=1 (5 Nov 2026; was INACTIVE_ANSWERED=1, review J4): the seeded inactive questions have no answers (paused before they were ever asked); the active ones and the one added today as before', async () => {
    const own = await startMock({ INACTIVE_UNANSWERED: '1' });
    try {
      const qs = (await own.api('GET', '/questions', { token: C2 })).data;
      const idle = qs.filter((q) => !q.active);
      assert.ok(idle.length >= 2);
      for (const q of idle) {
        for (const l of [1, 2]) assert.deepEqual((await own.analytics(C2, NED, q.id, l)).data, [], `inactive question ${q.id}`);
      }
      assert.deepEqual((await own.analytics(C2, NED, qs.find((q) => q.text === TONIGHT).id, 1)).data, [], 'the one added today: none');
      assert.equal((await own.analytics(C2, NED, qs.find((q) => q.active && q.text !== TONIGHT).id, 1)).data.length > 0, true);
    } finally {
      await own.stop();
    }
  });

  test('The Ned: 6-10 points per (seeded question, llm), shape, sorted, last ~6 weeks, deterministic; the seeded inactive (paused) ones have answers too (owner\'s decision (1) of 5 Nov 2026), the one added today none', async () => {
    const all0 = (await call('GET', '/questions', { token: C2 })).data;
    const qs = all0.filter((q) => q.text !== TONIGHT);
    assert.equal(qs.length, 6);
    assert.equal(qs.filter((q) => !q.active).length, 2);
    const llms = (await call('GET', '/llms', { token: C2 })).data;
    nedSeries = [];
    const now = Date.now();
    for (const q of qs) {
      for (const l of llms) {
        const r = await mock.analytics(C2, NED, q.id, l.id);
        assert.equal(r.status, 200);
        assert.ok(Array.isArray(r.data));
        assert.ok(r.data.length >= 6 && r.data.length <= 10, `${r.data.length} points`);
        r.data.forEach(assertPoint);
        const times = r.data.map((p) => Date.parse(p.created_at));
        assert.deepEqual(times, [...times].sort((a, b) => a - b), 'sorted by created_at ascending');
        assert.ok(times[0] >= now - 45 * 86400e3 && times.at(-1) <= now, 'within the last ~6 weeks');
        const again = await call('GET', `/analytics_data?place_id=${NED}&question_id=${q.id}&llm_id=${l.id}`, { token: C2 });
        assert.deepEqual(again.data, r.data, 'same request -> same points (with and without .json)');
        nedSeries.push({ question: q, llm: l, points: r.data });
      }
    }
    const all = nedSeries.flatMap((s) => s.points);
    assert.equal(new Set(all.map((p) => p.id)).size, all.length, 'point ids are globally unique');
    assert.ok(all.some((p) => typeof p.min_position === 'number'), 'some points are ranked');
    assert.ok(all.some((p) => p.mentions_count === 0), 'some points do not name the hotel');
    assert.ok(all.some((p) => p.mentions_count >= 1 && p.min_position === null), 'some points name it without a position (contract sample id 7)');
    assert.ok(all.some((p) => p.mentions_count >= 2), 'some points name it more than once');
    for (const s of nedSeries) {
      assert.ok(s.points.some((p) => p.mentions_count === 0) && s.points.some((p) => p.min_position !== null), 'every chart mixes states');
    }
  });

  test('hook: place title containing "zero" -> every point mentions_count 0, min_position null', async () => {
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('Zero Mentions Hotel'), ['Spa']);
    const qs = (await call('GET', '/questions', { token: t })).data; // paused ones have answers too (5 Nov 2026)
    for (const q of qs) {
      for (const llmId of [1, 2, 3]) {
        const r = await mock.analytics(t, p.id, q.id, llmId);
        assert.equal(r.status, 200);
        assert.ok(r.data.length >= 6);
        for (const pt of r.data) {
          assertPoint(pt);
          assert.equal(pt.mentions_count, 0);
          assert.equal(pt.min_position, null);
        }
        if (llmId === 1) {
          const show = await call('GET', `/analytics_data/${r.data[0].id}.json`, { token: t });
          assertResponseConsistent(show.data, r.data[0], q, p.title);
        }
      }
    }
  });

  test('hook: offering title containing "nodata" -> []', async () => {
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('Quiet Hotel'), ['Parking nodata', 'Spa']);
    const [noData, spa] = await mock.offeringsOf(t, p.id);
    for (const q of await mock.questionsFor(t, noData.id)) {
      for (const llmId of [1, 2, 3]) assert.deepEqual((await mock.analytics(t, p.id, q.id, llmId)).data, []);
    }
    const [q] = await mock.questionsFor(t, spa.id);
    assert.ok((await mock.analytics(t, p.id, q.id, 1)).data.length >= 6, 'other offerings still have data');
  });

  test('new place: points generated on demand, ids continue globally and resolve via show', async () => {
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('Fresh Hotel'), ['Gym']);
    const [q] = (await call('GET', '/questions', { token: t })).data;
    const r = await mock.analytics(t, p.id, q.id, 2);
    assert.equal(r.status, 200);
    const nedIds = new Set(nedSeries.flatMap((s) => s.points.map((x) => x.id)));
    assert.ok(r.data.every((pt) => !nedIds.has(pt.id)));
    for (const pt of r.data) {
      const show = await call('GET', `/analytics_data/${pt.id}`, { token: t });
      assert.equal(show.status, 200);
      assertResponseConsistent(show.data, pt, q, p.title);
    }
  });
});

describe('analytics_data show', () => {
  test('every Ned point resolves and is consistent with its point and question', async () => {
    const titleById = new Map();
    let ourId = null;
    for (const s of nedSeries) {
      for (const pt of s.points) {
        const r = await call('GET', `/analytics_data/${pt.id}.json`, { token: C2 });
        assert.equal(r.status, 200);
        assertResponseConsistent(r.data, pt, s.question, 'The Ned');
        for (const m of r.data.mentions) {
          assert.equal(titleById.get(m.recognized.id) ?? m.recognized.title, m.recognized.title, 'recognized id <-> title is stable');
          titleById.set(m.recognized.id, m.recognized.title);
          if (m.recognized.title === 'The Ned') {
            ourId ??= m.recognized.id;
            assert.equal(m.recognized.id, ourId, 'our place is one recognized entity');
          }
        }
      }
    }
    assert.ok(ourId !== null);
    assert.deepEqual((await call('GET', `/analytics_data/${nedSeries[0].points[0].id}`, { token: C2 })).status, 200, 'without .json');
  });
  test('ranked point: our place at exactly min_position; mentioned-without-position point: our place unranked', async () => {
    const all = nedSeries.flatMap((s) => s.points.map((pt) => ({ pt, q: s.question })));
    const ranked = all.find(({ pt }) => pt.min_position >= 2);
    const unranked = all.find(({ pt }) => pt.mentions_count >= 1 && pt.min_position === null);
    const r1 = (await call('GET', `/analytics_data/${ranked.pt.id}`, { token: C2 })).data;
    assert.equal(r1.mentions.find((m) => m.position === ranked.pt.min_position).recognized.title, 'The Ned');
    assert.ok(r1.mentions.filter((m) => m.position !== null && m.position < ranked.pt.min_position).every((m) => m.recognized.title !== 'The Ned'));
    assert.match(r1.response_text, new RegExp(`\\n${ranked.pt.min_position}\\. \\*\\*The Ned\\*\\*: `));
    const r2 = (await call('GET', `/analytics_data/${unranked.pt.id}`, { token: C2 })).data;
    const ned = r2.mentions.filter((m) => m.recognized.title === 'The Ned');
    assert.equal(ned.length, unranked.pt.mentions_count);
    assert.ok(ned.every((m) => m.position === null));
    assert.ok(r2.response_text.includes('The Ned'));
  });
  test('findings (1.3.0, c:459-466): some Ned answers have one, some two, the rest []; all English (owner, 1 Dec 2026), the second in Russian under ANSWERS_RU=1; ids unique', async () => {
    // The Ned's findings in one mock: every point of every question and assistant, as nedSeries lists them.
    const findingsOf = async (own) => {
      const out = [];
      for (const s of nedSeries) {
        const pts = own ? (await own.analytics(C2, NED, s.question.id, s.llm.id)).data : s.points;
        for (const pt of pts) out.push((await (own ? own.api : call)('GET', `/analytics_data/${pt.id}.json`, { token: C2 })).data.findings);
      }
      return out;
    };
    const all = await findingsOf(null);
    const counts = all.map((f) => f.length);
    assert.ok(counts.includes(0) && counts.includes(1) && counts.includes(2), JSON.stringify(counts));
    const texts = all.flat().map((f) => f.text);
    assert.ok(texts.some((x) => /^The answer doesn't mention “(Dog-friendly|Rooftop bar)” at The Ned/.test(x)));
    assert.ok(all.filter((f) => f.length === 2).every((f) => /^The answer doesn't say that The Ned has “(Dog-friendly|Rooftop bar)”\. /.test(f[1].text)), 'the second one in English');
    assert.ok(texts.every((x) => !/[А-Яа-яЁё]/.test(x)), 'no Russian');
    const ids = all.flat().map((f) => f.id);
    assert.equal(new Set(ids).size, ids.length);
    const ru = await withMock({ ANSWERS_RU: '1' }, findingsOf);
    // (Its own mock gives its ids in its own order of reads, so the rows are compared by kind, not by id; the id
    // discipline suite compares two fresh mocks row by row.)
    assert.ok([0, 1, 2].every((n) => ru.some((f) => f.length === n)), 'ANSWERS_RU=1: none, one and two');
    assert.ok(ru.flat().length > 0 && ru.every((f) => !f[0] || /^The answer doesn't mention “(Dog-friendly|Rooftop bar)” at The Ned/.test(f[0].text)), 'ANSWERS_RU=1: the first one as before');
    assert.ok(ru.filter((f) => f.length === 2).every((f) => /^В ответе не сказано, что у The Ned есть «/.test(f[1].text)), 'ANSWERS_RU=1: the second one in Russian');
  });
  test('foreign, unknown and non-numeric response ids -> 404', async () => {
    const id = nedSeries[0].points[0].id;
    for (const [token, p] of [[C1, `/analytics_data/${id}.json`], [freshCompany(), `/analytics_data/${id}`],
      [C2, '/analytics_data/999999.json'], [C2, '/analytics_data/abc']]) {
      const r = await call('GET', p, { token });
      assert.equal(r.status, 404, p);
      assert.deepEqual(r.data, NOT_FOUND);
    }
  });
  test('responses of a deleted offering are gone', async () => {
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('Gone Hotel'), ['Gym']);
    const [o] = (await call('GET', '/offerings', { token: t })).data;
    const [q] = await mock.questionsFor(t, o.id);
    const [pt] = (await mock.analytics(t, p.id, q.id, 1)).data;
    assert.equal((await call('GET', `/analytics_data/${pt.id}`, { token: t })).status, 200);
    assert.equal((await call('DELETE', `/offerings/${o.id}`, { token: t })).status, 204);
    assert.equal((await call('GET', `/analytics_data/${pt.id}`, { token: t })).status, 404);
  });
});

// ---------------------------------------------------------------------------
// Contract 1.5.0 (everything the text leaves open is a mock assumption: tests/README "Mock assumptions")
// ---------------------------------------------------------------------------

const INVALID = ['is invalid'];
const REQUIRED = ['is required'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Runs fn against its own mock started with env, then stops it.
async function withMock(env, fn) {
  const own = await startMock(env);
  try {
    return await fn(own);
  } finally {
    await own.stop();
  }
}

describe('places website_url (1.5.0: param c:349, sample c:709-716)', () => {
  test('POST stores it trimmed and every read returns it between title and updated_at; left out, null or blank -> null (mock assumption, backend question 97)', async () => {
    const t = freshCompany();
    const a = await newPlace(t, uniq('Site Hotel'), { website_url: '  https://site.example/  ' });
    assertPlace(a);
    assert.equal(a.website_url, 'https://site.example/');
    assert.deepEqual(Object.keys(a).slice(-3), ['title', 'website_url', 'updated_at']);
    assert.deepEqual((await call('GET', `/places/${a.id}`, { token: t })).data, a);
    assert.deepEqual((await call('GET', `/places/${a.id}/edit`, { token: t })).data, a);
    for (const extra of [{}, { website_url: null }, { website_url: '' }, { website_url: '   ' }]) {
      const p = await newPlace(t, uniq('No site'), extra);
      assertPlace(p);
      assert.equal(p.website_url, null, JSON.stringify(extra));
    }
    assert.deepEqual(sampleProblems((await call('GET', '/places', { token: t })).data, 'places#index'), []);
    assert.deepEqual(sampleProblems((await call('GET', '/places', { token: C2 })).data, 'places#index'), [], 'The Ned with its website');
  });
  test('PATCH / PUT: a string replaces it, null or blank clears it, left out it stays; updated_at moves only on a change (mock assumption, backend question 97)', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    await sleep(5);
    const set = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { website_url: 'https://one.example/' } } });
    assert.equal(set.status, 200);
    assertPlace(set.data);
    assert.deepEqual([set.data.website_url, set.data.title, set.data.notes], ['https://one.example/', p.title, p.notes]);
    assert.ok(Date.parse(set.data.updated_at) > Date.parse(p.updated_at), 'updated_at bumped');
    const kept = await call('PUT', `/places/${p.id}.json`, { token: t, body: { place: { notes: 'Near Bank' } } });
    assert.deepEqual([kept.status, kept.data.website_url, kept.data.notes], [200, 'https://one.example/', 'Near Bank']);
    const same = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { website_url: ' https://one.example/ ' } } });
    assert.equal(same.data.updated_at, kept.data.updated_at, 'the same value: updated_at kept');
    for (const website_url of [null, '  ']) {
      assert.equal((await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { website_url: 'https://two.example/' } } })).data.website_url, 'https://two.example/');
      const cleared = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { website_url } } });
      assert.deepEqual([cleared.status, cleared.data.website_url], [200, null], JSON.stringify(website_url));
    }
    assert.deepEqual((await call('GET', `/places/${p.id}`, { token: t })).data.website_url, null);
  });
  test('422 {errors:{website_url:["is invalid"]}} for a value that is not a string or contains "invalid" (hook), on POST (in one hash with the other errors) and PATCH; nothing stored (mock assumption, backend question 97)', async () => {
    const t = freshCompany();
    for (const website_url of [42, true, ['https://a.example/'], { url: 'https://a.example/' }, 'https://invalid.example/', 'INVALID']) {
      const r = await call('POST', '/places', { token: t, body: { place: { title: uniq('Bad site'), category_id: 1, notes: '', website_url } } });
      assert.deepEqual([r.status, r.data], [422, { errors: { website_url: INVALID } }], JSON.stringify(website_url));
    }
    const all = await call('POST', '/places', { token: t, body: { place: { title: ' ', website_url: 5 } } });
    assert.deepEqual([all.status, all.data], [422, { errors: { title: BLANK, category_id: MUST_EXIST, website_url: INVALID } }]);
    assert.deepEqual((await call('GET', '/places', { token: t })).data, []);
    const p = await newPlace(t, uniq('Good site'), { website_url: 'https://good.example/' });
    for (const website_url of [7, 'https://invalid.example/']) {
      const r = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: { title: 'Renamed', website_url } } });
      assert.deepEqual([r.status, r.data], [422, { errors: { website_url: INVALID } }], JSON.stringify(website_url));
    }
    assert.deepEqual((await call('GET', `/places/${p.id}`, { token: t })).data, p, 'a refused PATCH changes nothing');
  });
  test('backend\'s answer 97 (11 Nov 2026, evening: "https:// нужен"): a website_url without an http:// or https:// scheme, with nothing after it or with a space inside (the consumer\'s rule, check.js WEBSITE) -> 422 {errors:{website_url:["is invalid"]}} on POST, PATCH and PUT, nothing stored; http:// and https:// in any case are taken, trimmed (the 422 shape and taking http://: mock assumptions)', async () => {
    const t = freshCompany();
    const noScheme = ['hyatt.com', '  hyatt.com  ', 'www.hyatt.com/rooms', '//hyatt.com', 'hyatt.com/?go=https://x.example', 'https:/hyatt.com',
      'https//hyatt.com', 'javascript:alert(1)', 'mailto:hello@zeroeight.app', 'tel:112', 'ftp://hyatt.com',
      'https://', 'HTTP://', '  http://  ', 'https://a b', 'https://hyatt.com/a\tb'];
    for (const website_url of noScheme) {
      const r = await call('POST', '/places', { token: t, body: { place: { title: uniq('No scheme'), category_id: 1, notes: '', website_url } } });
      assert.deepEqual([r.status, r.data], [422, { errors: { website_url: INVALID } }], `POST ${website_url}`);
    }
    assert.deepEqual((await call('GET', '/places', { token: t })).data, [], 'nothing created');
    const p = await newPlace(t, uniq('Scheme Hotel'), { website_url: 'https://scheme.example/' });
    for (const method of ['PATCH', 'PUT']) {
      for (const website_url of noScheme) {
        const r = await call(method, `/places/${p.id}`, { token: t, body: { place: { website_url } } });
        assert.deepEqual([r.status, r.data], [422, { errors: { website_url: INVALID } }], `${method} ${website_url}`);
      }
    }
    assert.deepEqual((await call('GET', `/places/${p.id}`, { token: t })).data, p, 'a refused write changes nothing');
    for (const [method, sent, stored] of [['PATCH', 'http://scheme.example', 'http://scheme.example'], ['PUT', 'HTTP://Cafe.Example/Menu', 'HTTP://Cafe.Example/Menu'],
      ['PATCH', '  HTTPS://scheme.example/rooms  ', 'HTTPS://scheme.example/rooms']]) {
      const r = await call(method, `/places/${p.id}`, { token: t, body: { place: { website_url: sent } } });
      assert.deepEqual([r.status, r.data.website_url], [200, stored], `${method} ${sent}`);
    }
    assert.equal((await newPlace(t, uniq('Http Hotel'), { website_url: 'http://http-hotel.example/' })).website_url, 'http://http-hotel.example/');
  });
  test('backend\'s answer 97 (11 Nov 2026, evening): PATCH / PUT take any subset of title, category_id, notes and website_url ("можно передать только website_url"); what is left out is kept; an empty place changes nothing', async () => {
    const t = freshCompany();
    const p = await newPlace(t, uniq('Subset Hotel'), { notes: 'Near Bank', website_url: 'https://subset.example/' });
    const read = async () => (await call('GET', `/places/${p.id}`, { token: t })).data;
    const pick = (x) => [x.title, x.category_id, x.notes, x.website_url];
    let want = pick(p);
    const renamed = uniq('Subset Renamed');
    for (const [method, place, i, v] of [['PATCH', { website_url: 'https://only-site.example/' }, 3, 'https://only-site.example/'],
      ['PATCH', { title: renamed }, 0, renamed], ['PUT', { category_id: 2 }, 1, 2], ['PATCH', { notes: 'Opposite the Bank' }, 2, 'Opposite the Bank'],
      ['PUT', { website_url: 'https://put-site.example/' }, 3, 'https://put-site.example/']]) {
      const r = await call(method, `/places/${p.id}`, { token: t, body: { place } });
      want = Object.assign([...want], { [i]: v });
      assert.equal(r.status, 200, `${method} ${JSON.stringify(place)}`);
      assertPlace(r.data);
      assert.deepEqual(pick(r.data), want, `${method} ${JSON.stringify(place)}: only that field changed`);
      assert.deepEqual(await read(), r.data);
    }
    const kept = await read();
    const none = await call('PATCH', `/places/${p.id}`, { token: t, body: { place: {} } });
    assert.deepEqual([none.status, none.data], [200, kept], 'an empty place: nothing changes, updated_at kept');
    const two = await call('PATCH', `/places/${p.id}.json`, { token: t, body: { place: { title: 'Subset Two', website_url: 'https://two.example/' } } });
    assert.deepEqual(pick(two.data), ['Subset Two', 2, 'Opposite the Bank', 'https://two.example/']);
  });
  test('POST of a title the company already has: 200 with the existing place as it is (the website_url sent is not stored; mock assumption, backend question 97)', async () => {
    const t = freshCompany();
    const title = uniq('Same site');
    const a = await newPlace(t, title);
    const b = await call('POST', '/places', { token: t, body: { place: { title, category_id: 1, notes: '', website_url: 'https://b.example/' } } });
    assert.deepEqual([b.status, b.data], [200, a]);
  });
});

describe('questions own and tags (1.5.0: sample c:790-805)', () => {
  test('every read and write has own and tags between offering_id and created_at; by default own:true and tags:[] (mock assumption, backend questions 90 and 99); PATCH ignores both (no params, c:351-354)', async () => {
    const seeded = (await call('GET', '/questions', { token: C2 })).data;
    assert.deepEqual(sampleProblems(seeded, 'questions#index'), []);
    assert.ok(seeded.length >= 7 && seeded.every((q) => q.own === true && q.tags.length === 0), JSON.stringify(seeded.map((q) => [q.own, q.tags])));
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id);
    const created = await call('POST', '/questions', { token: t, body: { question: { text: 'Is it quiet?', offering_id: o.id, active: true, language_id: 1 } } });
    assert.equal(created.status, 201);
    assertQuestion(created.data);
    assert.deepEqual([created.data.own, created.data.tags], [true, []]);
    const patched = await call('PATCH', `/questions/${created.data.id}`, { token: t, body: { question: { text: 'Is it quiet at night?', own: false, tags: [{ id: 1, title: 'long' }] } } });
    assert.deepEqual([patched.status, patched.data.text, patched.data.own, patched.data.tags], [200, 'Is it quiet at night?', true, []]);
    const shown = (await call('GET', `/questions/${created.data.id}`, { token: t })).data;
    assert.deepEqual(sampleProblems([created.data, patched.data, shown, ...(await call('GET', '/questions', { token: t })).data], 'questions#index'), []);
  });
  test('NOT_OWN=auto: the questions auto-created for an offering are own:false; the seeded "Asked tonight" one and POST /questions own:true (mock assumption, backend question 90)', async () => {
    await withMock({ NOT_OWN: 'auto' }, async (own) => {
      const qs = (await own.api('GET', '/questions', { token: C2 })).data;
      assert.deepEqual(qs.map((q) => q.own), [false, false, false, false, false, false, true]);
      assert.equal(qs.at(-1).text, TONIGHT);
      const [o] = (await own.api('GET', '/offerings', { token: C2 })).data;
      const r = await own.api('POST', '/questions', { token: C2, body: { question: { text: 'Do dogs stay free?', offering_id: o.id, language_id: 1 } } });
      assert.deepEqual([r.status, r.data.own], [201, true]);
      assert.match(own.log(), /NOT_OWN=auto/);
    });
  });
  test('NOT_OWN=auto: PATCH, PUT and DELETE of an own:false question -> 422 {"error": "you is not question owner"} (backend\'s answer 90, 11 Nov 2026, evening: "не 2xx и не 403"; the 422 and the shape: mock assumptions), before any validation or hook, nothing changed; own:true questions are written as before; reads and the AI calls are not refused (mock assumption); another company\'s question is still 404', async () => {
    await withMock({ NOT_OWN: 'auto' }, async (own) => {
      const NOT_OWNER = { error: 'you is not question owner' };
      const before = (await own.api('GET', '/questions', { token: C2 })).data;
      assert.deepEqual(before.filter((q) => q.id <= 3).map((q) => q.own), [false, false, false]);
      const points = (await own.analytics(C2, NED, 1, 1)).data;
      for (const [method, body] of [['PATCH', { question: { text: 'Changed?' } }], ['PUT', { question: { text: 'Changed?', offering_id: 2 } }],
        ['PATCH', { question: { active: false } }], ['PATCH', { question: { text: ' ' } }], ['PATCH', { question: { text: 'Boom error500' } }],
        ['PATCH', { question: { offering_id: 999999 } }], ['PATCH', undefined], ['DELETE', undefined]]) {
        for (const id of [1, '3.json']) {
          const r = await own.api(method, `/questions/${id}`, { token: C2, body });
          assert.deepEqual([r.status, r.data], [422, NOT_OWNER], `${method} /questions/${id} ${JSON.stringify(body)}`);
        }
      }
      assert.deepEqual((await own.api('GET', '/questions', { token: C2 })).data, before, 'nothing changed, nothing deleted');
      assert.deepEqual((await own.analytics(C2, NED, 1, 1)).data, points, 'its answers stay');
      for (const p of ['/questions/1', '/questions/1/edit']) assert.deepEqual((await own.api('GET', p, { token: C2 })).data, before[0], p);
      assert.equal((await own.api('POST', '/responses/why_because', { token: C2, body: { question_id: 1 } })).status, 200, 'why_because');
      assert.equal((await own.api('POST', '/summaries', { token: C2, body: { question_id: 1 } })).status, 201, 'POST /summaries');
      assert.equal((await own.api('GET', '/responses?question_id=1', { token: C2 })).status, 200, 'GET /responses');
      assert.equal((await own.api('POST', `/responses/${points[0].id}/continue_chat`, { token: C2, body: { message: 'Hi' } })).status, 200, 'continue_chat');
      const tonight = await own.api('PATCH', '/questions/7', { token: C2, body: { question: { text: 'Is the rooftop bar open in December?' } } });
      assert.deepEqual([tonight.status, tonight.data.own, tonight.data.text], [200, true, 'Is the rooftop bar open in December?'], 'own:true: written');
      const mine = await own.api('POST', '/questions', { token: C2, body: { question: { text: 'Do dogs stay free?', offering_id: 1, active: true, language_id: 1 } } });
      assert.deepEqual([mine.status, mine.data.own], [201, true]);
      assert.equal((await own.api('PUT', `/questions/${mine.data.id}`, { token: C2, body: { question: { text: 'Do dogs stay for free?' } } })).status, 200);
      assert.equal((await own.api('DELETE', `/questions/${mine.data.id}`, { token: C2 })).status, 204);
      for (const method of ['PATCH', 'DELETE']) {
        const r = await own.api(method, '/questions/1', { token: C1, body: method === 'PATCH' ? { question: { text: 'Mine?' } } : undefined });
        assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${method} by another company`);
      }
    });
  });
  test('QUESTION_TAGS=1 | blank | many: the auto-created questions carry records of the GET /tags catalog, keys as in the sample; the others [] (mock assumption, backend question 99)', async () => {
    for (const [value, first, second] of [['1', ['short'], ['long']], ['blank', ['short', ''], ['long']], ['many', null, ['long', 'Ru', 'Комфорт и сервис для гостей с детьми']]]) {
      await withMock({ QUESTION_TAGS: value }, async (own) => {
        const catalog = (await own.api('GET', '/tags', { token: C2 })).data;
        assert.deepEqual(sampleProblems(catalog, 'tags#index'), [], value);
        const qs = (await own.api('GET', '/questions', { token: C2 })).data;
        assert.deepEqual(sampleProblems(qs, 'questions#index'), [], value);
        for (const q of qs) for (const tag of q.tags) assert.deepEqual(tag, catalog.find((c) => c.id === tag.id), `${value}: a catalog record`);
        assert.deepEqual(qs[0].tags.map((x) => x.title), first ?? catalog.map((c) => c.title), value);
        assert.deepEqual(qs[1].tags.map((x) => x.title), second, value);
        assert.deepEqual([qs[2].tags, qs.at(-1).tags], [[], []], `${value}: the inactive one and "Asked tonight"`);
        if (value === 'many') assert.equal(catalog.length, 12);
      });
    }
  });
});

describe('tags (1.5.0: c:290, sample c:1060-1076)', () => {
  test('GET /tags and /tags.json: the sample rows verbatim, the same for every company (mock assumption: one global catalog, backend questions 88 and 99)', async () => {
    const sample = JSON.parse(sampleText('tags#index'));
    const r = await call('GET', '/tags', { token: C1 });
    assert.equal(r.status, 200);
    assert.deepEqual(r.data, sample);
    assert.deepEqual(sampleProblems(r.data, 'tags#index'), []);
    for (const t of r.data) shape(t, KEYS.tag, 'tag');
    assert.deepEqual((await call('GET', '/tags.json', { token: C2 })).data, sample);
  });
  test('only GET /tags exists: member routes and writes -> 404', async () => {
    for (const [m, p] of [['GET', '/tags/1'], ['POST', '/tags'], ['PATCH', '/tags/1'], ['DELETE', '/tags/1']]) {
      const r = await call(m, p, { token: C2, body: m === 'GET' || m === 'DELETE' ? undefined : { tag: { title: 'x' } } });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${m} ${p}`);
    }
  });
  test('hook TAGS=error500 | empty', async () => {
    for (const [value, status, data] of [['error500', 500, { error: 'Something went wrong' }], ['empty', 200, []]]) {
      await withMock({ TAGS: value }, async (own) => {
        const r = await own.api('GET', '/tags', { token: C2 });
        assert.deepEqual([r.status, r.data], [status, data], value);
      });
    }
  });
});

describe('suggested_offerings ?place_id (1.5.0: sample label c:902; required — backend\'s answer to question 85, relayed by the owner on 11 Nov 2026: "его всегда надо передавать. Строго.")', () => {
  test('given: that place\'s rows (with .json too); another company\'s, an unknown or a non-numeric place -> 404 (mock assumption: the backend says an authorisation error, not 2xx, for another company\'s ids — answer of 11 Nov 2026; the mock keeps its 404, backend question 88)', async () => {
    const r = await call('GET', `/suggested_offerings?place_id=${NED}`, { token: C2 });
    assert.equal(r.status, 200);
    assert.equal(r.data.length, 9);
    assert.ok(r.data.every((x) => x.place_id === NED));
    assert.deepEqual((await call('GET', `/suggested_offerings.json?place_id=${NED}`, { token: C2 })).data, r.data);
    assert.deepEqual((await call('GET', `/suggested_offerings?place_id=%20${NED}%20`, { token: C2 })).data, r.data, 'spaces around the id are trimmed, as Rails casts it');
    for (const [token, id] of [[C1, NED], [C2, 999999], [C2, 'abc'], [C2, '12abc'], [C2, 'null']]) {
      const res = await call('GET', `/suggested_offerings?place_id=${id}`, { token });
      assert.deepEqual([res.status, res.data], [404, NOT_FOUND], String(id));
    }
  });
  test('not given, blank or only other params -> 404 {"error": "Not found"}, never the company-wide list of 1.3.1 (mock assumption: the backend said "Без него 500 или 404", 11 Nov 2026; the mock picks 404)', async () => {
    for (const token of [C2, C1, freshCompany()]) {
      for (const p of ['/suggested_offerings', '/suggested_offerings.json', '/suggested_offerings?place_id=', '/suggested_offerings?place_id=%20',
        '/suggested_offerings?question_id=1', `/suggested_offerings?air_place_id=${NED}`, `/suggested_offerings?id=${NED}`]) { // air_place_id: its 1.x name
        const r = await call('GET', p, { token });
        assert.deepEqual([r.status, r.data], [404, NOT_FOUND], p);
      }
    }
  });
  test('another place of the same company: only its rows ([]); The Ned keeps its 9', async () => {
    await withMock({}, async (own) => {
      const before = (await own.api('GET', NED_SUGGESTED, { token: C2 })).data;
      const other = (await own.api('POST', '/places', { token: C2, body: { place: { title: 'Ned Annexe', category_id: 1, notes: '' } } })).data;
      assert.deepEqual((await own.api('GET', `/suggested_offerings?place_id=${other.id}`, { token: C2 })).data, []);
      assert.equal(before.length, 9);
      assert.deepEqual((await own.api('GET', NED_SUGGESTED, { token: C2 })).data, before);
      const none = await own.api('GET', '/suggested_offerings', { token: C2 });
      assert.deepEqual([none.status, none.data], [404, NOT_FOUND], 'two places: still no company-wide list');
    });
  });
});

describe('responses index (1.5.0: c:279, sample c:720-779)', () => {
  test('422 without ?question_id and ?offering_id (or with blank ones), and with both (1.6.0, c:722: one of them; status and body mock assumptions); 404 for another company\'s, an unknown or a non-numeric question (mock assumptions, backend questions 85 and 88)', async () => {
    for (const p of ['/responses', '/responses.json', '/responses?question_id=', '/responses?place_id=12', '/responses?question_id=&offering_id=']) {
      const r = await call('GET', p, { token: C2 });
      assert.deepEqual([r.status, r.data], [422, { errors: { base: ['question_id or offering_id is required'] } }], p);
    }
    for (const p of ['/responses?question_id=1&offering_id=1', '/responses?offering_id=1&question_id=999999']) {
      const r = await call('GET', p, { token: C2 });
      assert.deepEqual([r.status, r.data], [422, { errors: { base: ['question_id and offering_id cannot be given together'] } }], p);
    }
    assert.equal((await call('GET', '/responses?question_id=&offering_id=1', { token: C2 })).status, 200, 'a blank one counts as not given');
    for (const [token, id] of [[C1, 1], [C2, 999999], [C2, 'abc']]) {
      const r = await call('GET', `/responses?question_id=${id}`, { token });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
    }
  });
  test('a question not asked yet ("Asked tonight") and an offering with "nodata": [] (mock assumption, backend questions 86 and 91)', async () => {
    const tonight = (await call('GET', '/questions', { token: C2 })).data.find((q) => q.text === TONIGHT);
    assert.deepEqual((await call('GET', `/responses?question_id=${tonight.id}`, { token: C2 })).data, []);
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('Quiet Hotel'), ['Parking nodata']);
    const [q] = await mock.questionsFor(t, (await mock.offeringsOf(t, p.id))[0].id);
    assert.deepEqual((await call('GET', `/responses?question_id=${q.id}`, { token: t })).data, []);
  });
  test('mock assumption (backend questions 86 and 91): the analytics answers come first, i.e. the chart points of every assistant in llms order with the same ids, created_at and response_text as GET /analytics_data/:id, request_text = the question, base null; keys and types as in the sample; 1.5.1: question_id the question, llm_id the point\'s assistant, category "question"', async () => {
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('Listed Hotel'), ['Gym']);
    const [q] = await mock.questionsFor(t, (await mock.offeringsOf(t, p.id))[0].id);
    const points = [];
    for (const l of [1, 2, 3]) points.push(...(await mock.analytics(t, p.id, q.id, l)).data.map((pt) => ({ ...pt, llm: l })));
    const r = await call('GET', `/responses?question_id=${q.id}`, { token: t });
    assert.equal(r.status, 200);
    assert.deepEqual(sampleProblems(r.data, 'responses#index'), []);
    for (const x of r.data) shape(x, KEYS.listed, 'responses row');
    assert.deepEqual(KEYS.listed.slice(-4), ['question_id', 'offering_id', 'llm_id', 'category'], 'the 1.5.1 keys and 1.6.0\'s offering_id, last, in the sample\'s order');
    assert.deepEqual(r.data.map((x) => [x.id, x.created_at]), points.map((pt) => [pt.id, pt.created_at]));
    assert.deepEqual(r.data.map((x) => [x.question_id, x.offering_id, x.llm_id, x.category]), points.map((pt) => [q.id, null, pt.llm, 'question']),
      '1.6.0 (mock assumption): offering_id null on a row born from a question');
    for (const x of r.data) {
      assert.deepEqual([x.base_response_id, x.request_text], [null, q.text]);
      assert.equal(x.response_text, (await call('GET', `/analytics_data/${x.id}`, { token: t })).data.response_text, `${x.id}`);
    }
    assert.deepEqual((await call('GET', `/responses.json?question_id=${q.id}`, { token: t })).data, r.data, 'with .json; nothing new');
  });
  test('mock assumption (backend questions 86 and 91): read before the chart, the list makes the same ids the chart then shows (the answers are made on first read, as GET /analytics_data does)', async () => {
    const t = freshCompany();
    const p = await mock.seedPlace(t, uniq('List First Hotel'), ['Spa']);
    const [q] = await mock.questionsFor(t, (await mock.offeringsOf(t, p.id))[0].id);
    const listed = (await call('GET', `/responses?question_id=${q.id}`, { token: t })).data.map((x) => x.id);
    const points = [];
    for (const l of [1, 2, 3]) points.push(...(await mock.analytics(t, p.id, q.id, l)).data.map((pt) => pt.id));
    assert.deepEqual(listed, points);
  });
  test('1.5.1 (c:723-785): the analytics answers ("question") first, then the question\'s other answers oldest first: follow-ups "continue_chat" (the assistant of their chain\'s root), why_because "why_because" (the first assistant of GET /llms: mock assumption); 1.6.0: summary answers no longer listed (c:780-785 drop "summary"), offering_id null; every category one of c:781-785; the summaries\' nested response has the nine keys (c:1044-1054)', async () => {
    await withMock({ SUMMARY_AFTER_POLLS: '1' }, async (own) => {
      const t = makeJwt(7);
      const p = await own.seedPlace(t, uniq('Every Kind Hotel'), ['Gym']);
      const [q] = await own.questionsFor(t, (await own.offeringsOf(t, p.id))[0].id);
      const [pt] = (await own.analytics(t, p.id, q.id, 2)).data; // an answer of assistant 2
      const [llm1] = (await own.api('GET', '/llms', { token: t })).data;
      const roots = (await own.api('GET', `/responses?question_id=${q.id}`, { token: t })).data;
      const chat1 = (await own.api('POST', `/responses/${pt.id}/continue_chat`, { token: t, body: { message: 'Quieter?' } })).data;
      const why = (await own.api('POST', '/responses/why_because', { token: t, body: { question_id: q.id } })).data;
      const { data: { id: sid } } = await own.api('POST', '/summaries', { token: t, body: { question_id: q.id } });
      const [summary] = (await own.api('GET', `/summaries?question_id=${q.id}`, { token: t })).data;
      assert.equal(summary.id, sid, 'ready on its first read');
      const chat2 = (await own.api('POST', `/responses/${chat1.id}/continue_chat`, { token: t, body: { message: 'Cheaper?' } })).data;
      const r = await own.api('GET', `/responses?question_id=${q.id}`, { token: t });
      assert.equal(r.status, 200);
      assert.deepEqual(sampleProblems(r.data, 'responses#index'), []);
      assert.deepEqual(r.data.slice(0, roots.length), roots, 'the analytics answers first, as they were');
      assert.ok(roots.every((x) => x.category === 'question'));
      assert.deepEqual(r.data.slice(roots.length).map((x) => [x.id, x.base_response_id, x.question_id, x.offering_id, x.llm_id, x.category]), [
        [chat1.id, pt.id, q.id, null, 2, 'continue_chat'],
        [why.id, null, q.id, null, llm1.id, 'why_because'],
        [chat2.id, chat1.id, q.id, null, 2, 'continue_chat'],
      ]);
      assert.equal(r.data.some((x) => x.id === summary.response_id), false, '1.6.0: the summary\'s answer is not listed');
      assert.deepEqual(Object.keys(summary.response), KEYS.summaryResponse, 'the nested response: the nine keys of the 1.6.0 summaries sample');
      const { question_id, offering_id, llm_id, category } = summary.response;
      assert.deepEqual({ question_id, offering_id, llm_id, category }, { question_id: q.id, offering_id: null, llm_id: llm1.id, category: 'summary' });
      const values = contract.samples['responses#index'].categories.values;
      assert.ok(r.data.every((x) => values.includes(x.category)), 'every category one of c:781-785');
      assert.deepEqual(new Set(r.data.map((x) => x.category)), new Set(['question', 'continue_chat', 'why_because']));
      // The seeded summary (The Ned's question 1): GET /summaries shows it; GET /responses lists none (1.6.0).
      const ned = (await own.api('GET', '/responses?question_id=1', { token: C2 })).data;
      const [seeded] = (await own.api('GET', '/summaries?question_id=1', { token: C2 })).data;
      assert.ok(seeded);
      assert.ok(ned.length > 0 && ned.every((x) => x.category === 'question'), 'only the analytics answers');
    });
    await withMock({ SUMMARIES: 'empty' }, async (own) => {
      const ned = (await own.api('GET', '/responses?question_id=1', { token: C2 })).data;
      assert.ok(ned.length > 0 && ned.every((x) => x.category === 'question'), 'SUMMARIES=empty: no seeded summary answer either');
    });
  });
  test('hook RESPONSES=error500 | empty', async () => {
    for (const [value, status, data] of [['error500', 500, { error: 'Something went wrong' }], ['empty', 200, []]]) {
      await withMock({ RESPONSES: value }, async (own) => {
        const r = await own.api('GET', '/responses?question_id=1', { token: C2 });
        assert.deepEqual([r.status, r.data], [status, data], value);
      });
    }
  });
});

describe('responses continue_chat (1.5.0: c:280, params c:358-360)', () => {
  let t;
  let place;
  let question;
  let roots;
  const listed = async () => (await call('GET', `/responses?question_id=${question.id}`, { token: t })).data;
  const chat = (id, body, token = t) => call('POST', `/responses/${id}/continue_chat`, { token, body });
  before(async () => {
    t = freshCompany();
    place = await mock.seedPlace(t, uniq('Chat Hotel'), ['Gym']);
    [question] = await mock.questionsFor(t, (await mock.offeringsOf(t, place.id))[0].id);
    roots = await listed();
  });

  test('a flat {"message"} body (mock assumption, backend question 87) -> 200 {id, response_text} (c:360): an id of its own sequence (100001 up), Markdown text; listed after the analytics answers with base_response_id = :id and request_text = the message as sent (backend question 92)', async () => {
    const root = roots.at(-1);
    const message = '  Is there a quieter room?  ';
    const r = await chat(root.id, { message });
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.data), ['id', 'response_text']);
    assert.deepEqual([replyProblems('responses#continue_chat', r.data), replyBeyond('responses#continue_chat', r.data)], [[], []]);
    assert.ok(r.data.id >= 100001, `${r.data.id}`);
    assert.match(r.data.response_text, /^# Follow-up: Is there a quieter room\?\n\nYou wrote: “Is there a quieter room\?”/);
    assert.match(r.data.response_text, /\n\| Hotel \| Why it fits \| Price \|\n\|---\|---\|---\|\n/);
    const list = await listed();
    assert.deepEqual(list.slice(0, roots.length), roots, 'the analytics answers first, unchanged');
    const [f, ...more] = list.slice(roots.length);
    assert.equal(more.length, 0);
    shape(f, KEYS.listed, 'follow-up');
    assert.deepEqual([f.id, f.base_response_id, f.request_text, f.response_text], [r.data.id, root.id, message, r.data.response_text]);
    assert.deepEqual([f.question_id, f.llm_id, f.category], [question.id, root.llm_id, 'continue_chat'], '1.5.1: its question, the assistant of its root, continue_chat');
    assert.match(f.created_at, ISO);
    assert.deepEqual(sampleProblems(list, 'responses#index'), []);
  });
  test('a follow-up can be continued: a chain by base_response_id (as 89 -> 96 -> 97, c:747-773); ids grow; a Russian message gets an English answer (the backend asks every assistant for English, owner, 1 Dec 2026), a Russian one under ANSWERS_RU=1 (the old mock assumption, backend questions 92 and 96)', async () => {
    const first = await chat(roots[0].id, { message: 'Какой отель дешевле?' });
    assert.equal(first.status, 200);
    assert.match(first.data.response_text, /^# Follow-up: Какой отель дешевле\?\n\nYou wrote: “Какой отель дешевле\?”/);
    assert.ok(!/[А-Яа-яЁё]/.test(first.data.response_text.replaceAll('Какой отель дешевле?', '')), 'English but for the quoted message');
    await withMock({ ANSWERS_RU: '1' }, async (own) => {
      const [pt] = (await own.analytics(C2, NED, 1, 1)).data;
      const ru = await own.api('POST', `/responses/${pt.id}/continue_chat`, { token: C2, body: { message: 'Какой отель дешевле?' } });
      assert.match(ru.data.response_text, /^# Уточнение: Какой отель дешевле\?\n\nВы написали: «Какой отель дешевле\?»/, 'ANSWERS_RU=1: Russian');
      const en = await own.api('POST', `/responses/${ru.data.id}/continue_chat`, { token: C2, body: { message: 'And the cheapest?' } });
      assert.match(en.data.response_text, /^# Follow-up: And the cheapest\?/, 'ANSWERS_RU=1: an English message, an English answer');
    });
    const second = await call('POST', `/responses/${first.data.id}/continue_chat.json`, { token: t, body: { message: 'Да я один в горы' } });
    assert.equal(second.status, 200);
    assert.ok(second.data.id > first.data.id);
    assert.deepEqual((await listed()).slice(-2).map((x) => [x.id, x.base_response_id, x.request_text]),
      [[first.data.id, roots[0].id, 'Какой отель дешевле?'], [second.data.id, first.data.id, 'Да я один в горы']]);
  });
  test('backend\'s answer 92 (11 Nov 2026, evening: "Отвечает тот же ассистент, что в исходном ответе"): a follow-up comes from the assistant of the answer its chain starts at, at every step, the inactive one too (mock assumption); 1.5.1: its row carries that llm_id (c:732), and the mock\'s text still names the model; GET /responses lists each follow-up under the response it continues', async () => {
    const models = (await call('GET', '/llms', { token: t })).data;
    assert.deepEqual(models.map((l) => [l.id, l.active]), [[1, true], [2, true], [3, false]]);
    for (const llm of models) {
      const [pt] = (await mock.analytics(t, place.id, question.id, llm.id)).data;
      const first = await chat(pt.id, { message: 'Which one is quieter?' });
      assert.equal(first.status, 200, llm.model);
      assert.ok(first.data.response_text.includes(`In short, going on from the previous answer (${pt.id}, ${llm.model}):`), `${llm.model}: ${first.data.response_text.split('\n')[2]}`);
      const second = await chat(first.data.id, { message: 'А если с завтраком?' });
      assert.ok(second.data.response_text.includes(`In short, going on from the previous answer (${first.data.id}, ${llm.model}):`), `${llm.model}, a follow-up of a follow-up (a Russian message, an English answer)`);
      const third = await chat(second.data.id, { message: 'And the cheapest?' });
      assert.ok(third.data.response_text.includes(`(${second.data.id}, ${llm.model}):`), `${llm.model}, the third step`);
      for (const other of models.filter((l) => l !== llm)) assert.ok(![first, second, third].some((x) => x.data.response_text.includes(other.model)), `${llm.model}: never ${other.model}`);
      const rows = (await listed()).filter((x) => [first, second, third].some((f) => f.data.id === x.id));
      assert.deepEqual(rows.map((x) => [x.id, x.base_response_id, x.response_text]),
        [[first.data.id, pt.id, first.data.response_text], [second.data.id, first.data.id, second.data.response_text], [third.data.id, second.data.id, third.data.response_text]],
        `${llm.model}: listed in the order written, each under the response it continues`);
      assert.deepEqual(rows.map((x) => [x.llm_id, x.category]), Array(3).fill([llm.id, 'continue_chat']), `${llm.model}: llm_id at every step`);
    }
  });
  test('mock assumption (backend question 86): follow-ups are no chart points; the points stay as they were and GET /analytics_data/<follow-up id> -> 404', async () => {
    const points = (await mock.analytics(t, place.id, question.id, 1)).data;
    const f = await chat(points[0].id, { message: 'And with breakfast?' });
    assert.equal(f.status, 200);
    assert.deepEqual((await mock.analytics(t, place.id, question.id, 1)).data, points);
    const r = await call('GET', `/analytics_data/${f.data.id}.json`, { token: t });
    assert.deepEqual([r.status, r.data], [404, NOT_FOUND]);
  });
  test('a missing, blank or non-string message, or a wrapped {"response": {"message"}} body -> 422 {errors:{message:["can\'t be blank"]}} (mock assumptions, backend question 87); nothing stored', async () => {
    const before = (await listed()).length;
    for (const body of [undefined, {}, { message: '' }, { message: '   ' }, { message: 5 }, { message: null }, { response: { message: 'Hi' } }]) {
      const r = await chat(roots[0].id, body);
      assert.deepEqual([r.status, r.data], [422, { errors: { message: BLANK } }], JSON.stringify(body));
    }
    assert.equal((await listed()).length, before);
  });
  test('404 for another company\'s, an unknown or a non-numeric response, and for a why_because or summary answer (listed since 1.5.1, not continued: as before; mock assumptions, backend questions 88, 92 and 94)', async () => {
    for (const [token, id] of [[C1, roots[0].id], [t, 999999], [t, 100000], [t, 'abc']]) {
      const r = await chat(id, { message: 'Hi' }, token);
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
    }
    const why = (await call('POST', '/responses/why_because', { token: t, body: { question_id: question.id } })).data;
    assert.equal((await chat(why.id, { message: 'Hi' })).status, 404, 'a why_because answer');
    const [seeded] = (await call('GET', '/summaries?question_id=1', { token: C2 })).data;
    assert.equal((await chat(seeded.response_id, { message: 'Hi' }, C2)).status, 404, 'a summary answer');
  });
  test('message hooks: "error500" -> 500, "error422" -> 422 {errors:{message:["is too long"]}}; nothing stored (mock assumption, backend question 87)', async () => {
    const before = (await listed()).length;
    const boom = await chat(roots[0].id, { message: 'Boom error500' });
    assert.deepEqual([boom.status, boom.data], [500, { error: 'Something went wrong' }]);
    const long = await chat(roots[0].id, { message: 'Too long error422' });
    assert.deepEqual([long.status, long.data], [422, { errors: { message: ['is too long'] } }]);
    assert.equal((await listed()).length, before);
  });
  test('CHAT_LATENCY delays continue_chat and why_because, on top of LATENCY (mock assumption, backend questions 87 and 93)', async () => {
    await withMock({ LATENCY: '150', CHAT_LATENCY: '300' }, async (own) => {
      const [pt] = (await own.analytics(C2, NED, 1, 1)).data;
      let started = Date.now();
      assert.equal((await own.api('POST', `/responses/${pt.id}/continue_chat`, { token: C2, body: { message: 'Hi' } })).status, 200);
      assert.ok(Date.now() - started >= 440, `${Date.now() - started}ms: LATENCY + CHAT_LATENCY`);
      started = Date.now();
      assert.equal((await own.api('POST', '/responses/why_because', { token: C2, body: { question_id: 1 } })).status, 200);
      assert.ok(Date.now() - started >= 440, `${Date.now() - started}ms: LATENCY + CHAT_LATENCY`);
      assert.match(own.log(), /LATENCY=150ms.*CHAT_LATENCY=300ms/);
    });
  });
  test('hook CHAT=error500 | error504 | stored504 | nulltext | drop | storeddrop (mock assumptions, backend questions 87 and 93): what the client gets, and whether the follow-up is stored; storeddrop: the connection breaks while the reply comes, and GET /responses gives it (backend\'s answer 92/93, 11 Nov 2026, evening)', async () => {
    for (const [mode, stored] of [['error500', false], ['error504', false], ['stored504', true], ['nulltext', true], ['drop', false], ['storeddrop', true]]) {
      await withMock({ CHAT: mode }, async (own) => {
        const [pt] = (await own.analytics(C2, NED, 1, 1)).data;
        const post = own.api('POST', `/responses/${pt.id}/continue_chat`, { token: C2, body: { message: 'Hi' } });
        if (mode.endsWith('drop')) await assert.rejects(post, TypeError, `${mode}: the connection closes with no reply`);
        else {
          const r = await post;
          if (mode === 'error500') assert.deepEqual([r.status, r.data], [500, { error: 'Something went wrong' }]);
          if (mode.endsWith('504')) assert.deepEqual([r.status, r.data], [504, { error: 'Gateway Timeout' }], mode);
          if (mode === 'nulltext') assert.deepEqual([r.status, replyProblems('responses#continue_chat', r.data), r.data.response_text], [200, [], null]);
        }
        const follow = (await own.api('GET', '/responses?question_id=1', { token: C2 })).data.filter((x) => x.base_response_id !== null);
        assert.equal(follow.length, stored ? 1 : 0, mode);
        if (mode.startsWith('stored')) assert.deepEqual([follow[0].base_response_id, follow[0].request_text], [pt.id, 'Hi'], mode);
        if (mode.startsWith('stored')) assert.match(follow[0].response_text, /^# Follow-up: Hi\n/, mode);
        if (mode === 'nulltext') assert.equal(follow[0].response_text, null);
        assert.equal((await own.api('POST', '/responses/why_because', { token: C2, body: { question_id: 1 } })).status, 200, `${mode}: why_because is not affected`);
      });
    }
  });
});

describe('responses why_because (1.5.0: c:281, params c:362-364)', () => {
  test('a flat {"question_id"} body (mock assumption, backend question 87) -> 200 {id, response_text} (c:364), an id of its own sequence; 1.5.1: GET /responses lists the answer after the others, base null, category "why_because", the first assistant of GET /llms (mock assumption; until 1.5.1 it was not listed, backend question 94)', async () => {
    const before = (await call('GET', '/responses?question_id=1', { token: C2 })).data;
    const r = await call('POST', '/responses/why_because', { token: C2, body: { question_id: 1 } });
    assert.equal(r.status, 200);
    assert.deepEqual(Object.keys(r.data), ['id', 'response_text']);
    assert.deepEqual([replyProblems('responses#why_because', r.data), replyBeyond('responses#why_because', r.data)], [[], []]);
    assert.ok(r.data.id >= 100001, `${r.data.id}`);
    assert.match(r.data.response_text, /^# Why the answers look like this\n\nQuestion: “Which hotels in London are best for dog-friendly\?”\n\n/);
    assert.match(r.data.response_text, /\n\|---\|---\|\n/);
    const again = await call('POST', '/responses/why_because.json', { token: C2, body: { question_id: '1' } });
    assert.equal(again.status, 200, 'an integer-like string is taken, as Rails does');
    assert.ok(again.data.id > r.data.id);
    const after = (await call('GET', '/responses?question_id=1', { token: C2 })).data;
    assert.deepEqual(after.slice(0, before.length), before, 'what was listed stays as it was');
    const [llm1] = (await call('GET', '/llms', { token: C2 })).data;
    assert.deepEqual(after.slice(before.length).map((x) => [x.id, x.base_response_id, x.request_text, x.response_text, x.question_id, x.llm_id, x.category]),
      [r.data, again.data].map((x) => [x.id, null, 'Which hotels in London are best for dog-friendly?', x.response_text, 1, llm1.id, 'why_because']));
    assert.deepEqual(sampleProblems(after, 'responses#index'), []);
  });
  test('a Russian question gets an English answer (owner, 1 Dec 2026), a Russian one under ANSWERS_RU=1; a question not asked yet and a paused one get one too (mock assumption, backend question 94)', async () => {
    const t = freshCompany();
    const p = await newPlace(t);
    const o = await newOffering(t, p.id, 'Spa');
    const text = 'Какие отели со спа лучше?';
    const q = (await call('POST', '/questions', { token: t, body: { question: { text, offering_id: o.id, language_id: 1 } } })).data;
    const r = await call('POST', '/responses/why_because', { token: t, body: { question_id: q.id } });
    assert.equal(r.status, 200);
    assert.match(r.data.response_text, /^# Why the answers look like this\n\nQuestion: “Какие отели со спа лучше\?”/);
    assert.ok(!/[А-Яа-яЁё]/.test(r.data.response_text.replaceAll(text, '')), 'English but for the quoted question');
    await withMock({ ANSWERS_RU: '1' }, async (own) => {
      const ownPlace = (await own.api('POST', '/places', { token: t, body: { place: { title: 'Spa Hotel', category_id: 1, notes: '' } } })).data;
      const ownOffer = (await own.api('POST', '/offerings', { token: t, body: { offering: { title: 'Spa', place_id: ownPlace.id } } })).data;
      const ownQ = (await own.api('POST', '/questions', { token: t, body: { question: { text, offering_id: ownOffer.id, language_id: 1 } } })).data;
      const ru = await own.api('POST', '/responses/why_because', { token: t, body: { question_id: ownQ.id } });
      assert.match(ru.data.response_text, /^# Почему ответы такие\n\nВопрос: «Какие отели со спа лучше\?»/, 'ANSWERS_RU=1: Russian');
    });
    const paused = (await call('GET', '/questions/3', { token: C2 })).data;
    assert.equal(paused.active, false, 'The Ned\'s question 3 is paused');
    assert.equal((await call('POST', '/responses/why_because', { token: C2, body: { question_id: 3 } })).status, 200);
  });
  test('422 {errors:{question_id:["can\'t be blank"]}} for a missing or blank one or a wrapped body; 404 for another company\'s, an unknown or a non-numeric question (mock assumptions, backend questions 87 and 88)', async () => {
    for (const body of [undefined, {}, { question_id: '' }, { question_id: null }, { response: { question_id: 1 } }]) {
      const r = await call('POST', '/responses/why_because', { token: C2, body });
      assert.deepEqual([r.status, r.data], [422, { errors: { question_id: BLANK } }], JSON.stringify(body));
    }
    for (const [token, id] of [[C1, 1], [C2, 999999], [C2, 'abc']]) {
      const r = await call('POST', '/responses/why_because', { token, body: { question_id: id } });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
    }
    assert.equal((await call('GET', '/responses/why_because', { token: C2 })).status, 404, 'POST only');
  });
  test('hook WHY=error500 | error504 | nulltext | drop | storeddrop, apart from CHAT (mock assumptions, backend questions 87 and 93); storeddrop stores the answer (it takes the next id of the 1.5.0 sequence), drop does not', async () => {
    for (const [mode, status] of [['error500', 500], ['error504', 504], ['nulltext', 200], ['drop', null], ['storeddrop', null]]) {
      await withMock({ WHY: mode }, async (own) => {
        const [pt] = (await own.analytics(C2, NED, 1, 1)).data;
        const chatId = async () => (await own.api('POST', `/responses/${pt.id}/continue_chat`, { token: C2, body: { message: 'Hi' } })).data.id;
        const before = await chatId();
        const post = own.api('POST', '/responses/why_because', { token: C2, body: { question_id: 1 } });
        if (status === null) await assert.rejects(post, TypeError, `${mode}: the connection closes with no reply`);
        else {
          const r = await post;
          assert.equal(r.status, status, mode);
          if (mode === 'nulltext') assert.deepEqual([replyProblems('responses#why_because', r.data), r.data.response_text], [[], null]);
        }
        const stored = ['nulltext', 'storeddrop'].includes(mode);
        assert.equal(await chatId(), before + (stored ? 2 : 1), `${mode}: continue_chat is not affected; the why answer ${stored ? 'is' : 'is not'} stored`);
      });
    }
  });
});

describe('summaries index (1.5.0: c:287, sample c:1036-1058; polled as c:377 says)', () => {
  test('seed: The Ned\'s first Dog-friendly question has one finished summary, keys and types as in the sample, its request_text c:1048 verbatim and its response_text c:1049 in English, the same Markdown (verbatim under ANSWERS_RU=1; owner, 1 Dec 2026), written 74.7 s after it was asked for', async () => {
    const [sample] = JSON.parse(sampleText('summaries#index'));
    assert.equal(JSON.parse(`{${textAt(1049).trim().replace(/,$/, '')}}`).response_text, sample.response.response_text, 'the sample read whole and line 1049 alone agree (1.6.0: a comma after it)');
    const r = await call('GET', '/summaries?question_id=1', { token: C2 });
    assert.equal(r.status, 200);
    assert.deepEqual(sampleProblems(r.data, 'summaries#index'), []);
    assert.equal(r.data.length, 1);
    const [s] = r.data;
    shape(s, KEYS.summary, 'summary');
    shape(s.response, KEYS.summaryResponse, 'summary.response');
    assert.deepEqual([s.question_id, s.response_id, s.from, s.to, s.response.base_response_id], [1, s.response.id, null, null, null]);
    // 1.6.0 (c:1050-1053): the nested response names its question, no offering, its assistant (the first of GET /llms, as
    // the seed's), and category "summary".
    assert.deepEqual([s.response.question_id, s.response.offering_id, s.response.llm_id, s.response.category], [1, null, 1, 'summary']);
    assert.ok(s.response_id >= 100001, `${s.response_id}`);
    assert.equal(s.response.request_text, sample.response.request_text);
    // English: the sample translated, line for line the same Markdown (headings and their levels, table rows, list items,
    // the rule, bold and inline code), and no Russian letter left.
    const en = s.response.response_text;
    const skeleton = (md) => md.split('\n').map((l) => (l.match(/^(#+ |\|---|\| |- |\d+\. |---$|\*\*)/) || [''])[0]);
    assert.deepEqual(skeleton(en), skeleton(sample.response.response_text), 'the same Markdown, line for line');
    assert.deepEqual(en.match(/`[^`]+`/g), sample.response.response_text.match(/`[^`]+`/g), 'the same inline code');
    assert.ok(!/[А-Яа-яЁё]/.test(en), 'English');
    assert.match(en, /^# Analysis of the answers: “spa hotels with the best sea view in the centre of Sochi”\n\n## 1\. Who gets into the answers\n/);
    assert.equal(Date.parse(s.response.created_at) - Date.parse(s.created_at), 74710);
    await withMock({ ANSWERS_RU: '1' }, async (own) => {
      const [ru] = (await own.api('GET', '/summaries?question_id=1', { token: C2 })).data;
      assert.deepEqual({ ...ru, response: { ...ru.response, response_text: en, created_at: null }, created_at: null, updated_at: null },
        { ...s, response: { ...s.response, created_at: null }, created_at: null, updated_at: null }, 'ANSWERS_RU=1: the same row');
      assert.equal(ru.response.response_text, sample.response.response_text, 'ANSWERS_RU=1: c:1049 verbatim');
      assert.equal(ru.response.response_text.length, 7056);
    });
    assert.deepEqual((await call('GET', '/summaries.json?question_id=1', { token: C2 })).data, r.data, 'with .json');
    assert.deepEqual((await call('GET', '/summaries?question_id=2', { token: C2 })).data, [], 'another question: none');
  });
  test('422 for a missing or blank ?question_id ("is required"); 404 for another company\'s, an unknown or a non-numeric question (mock assumptions, backend questions 85 and 88)', async () => {
    for (const p of ['/summaries', '/summaries.json', '/summaries?question_id=', '/summaries?place_id=12']) {
      const r = await call('GET', p, { token: C2 });
      assert.deepEqual([r.status, r.data], [422, { errors: { question_id: REQUIRED } }], p);
    }
    for (const [token, id] of [[C1, 1], [C2, 999999], [C2, 'abc']]) {
      const r = await call('GET', `/summaries?question_id=${id}`, { token });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
    }
  });
  test('hook SUMMARIES=error500 | empty (empty: the seeded summary is left out, posted ones still listed)', async () => {
    await withMock({ SUMMARIES: 'error500' }, async (own) => {
      const r = await own.api('GET', '/summaries?question_id=1', { token: C2 });
      assert.deepEqual([r.status, r.data], [500, { error: 'Something went wrong' }]);
      assert.equal((await own.api('POST', '/summaries', { token: C2, body: { question_id: 1 } })).status, 201, 'POST is not affected');
    });
    await withMock({ SUMMARIES: 'empty', SUMMARY_AFTER_POLLS: '1' }, async (own) => {
      const read = async () => (await own.api('GET', '/summaries?question_id=1', { token: C2 })).data;
      assert.deepEqual(await read(), [], 'no seeded summary');
      const { data: { id } } = await own.api('POST', '/summaries', { token: C2, body: { question_id: 1 } });
      assert.deepEqual((await read()).map((s) => s.id), [id]);
    });
  });
});

describe('summaries create (1.5.0: c:288, params c:375-377)', () => {
  test('POST with a flat {"question_id"} body (mock assumption, backend question 87) -> 201 {id} (c:377); while it is not ready GET leaves it out ([] for a question with no other summary, never a row with response null), on the SUMMARY_AFTER_POLLS-th read of its question it appears with its answer (backend\'s answer 95, 11 Nov 2026, evening); a POST makes a new one every time (mock assumption)', async () => {
    await withMock({ SUMMARY_AFTER_POLLS: '2' }, async (own) => {
      const r = await own.api('POST', '/summaries', { token: C2, body: { question_id: 2 } });
      assert.equal(r.status, 201);
      assert.deepEqual(Object.keys(r.data), ['id']);
      assert.deepEqual([replyProblems('summaries#create', r.data), replyBeyond('summaries#create', r.data)], [[], []]);
      const read = async () => (await own.api('GET', '/summaries?question_id=2', { token: C2 })).data;
      assert.deepEqual(await read(), [], 'not ready: absent ("Пока сводка не готова, её … просто нет: приходит пустой массив")');
      const list = await read();
      assert.deepEqual(sampleProblems(list, 'summaries#index'), []);
      assert.deepEqual(list.map((s) => s.id), [r.data.id], 'ready on the 2nd read of its question: it appears');
      const [done] = list;
      assert.deepEqual([done.question_id, done.from, done.to], [2, null, null]);
      assert.ok(done.response_id >= 100001);
      assert.equal(done.response_id, done.response.id);
      shape(done.response, KEYS.summaryResponse, 'summary.response');
      assert.equal(done.response.base_response_id, null);
      assert.equal(done.response.request_text, 'Даны ответы на вопрос I\'m visiting London for a weekend. Can you recommend a hotel with dog-friendly?. Найди закономерности которые преобладают и дай советы владельцу заведения.');
      assert.match(done.response.response_text, /^# Summary of the answers: “I'm visiting London/);
      for (const piece of ['\n|---|---|---|\n', '\n\n---\n\n', '`3–6`', '\n## 2. Patterns\n', '\n### Advice\n']) assert.ok(done.response.response_text.includes(piece), piece);
      // Answer 95: created_at is when it was asked for, response.created_at when its answer came.
      assert.ok(Date.parse(done.response.created_at) >= Date.parse(done.created_at));
      assert.equal(done.updated_at, done.response.created_at);
      assert.deepEqual(await read(), [done], 'ready: stays as it is');
      const again = await own.api('POST', '/summaries.json', { token: C2, body: { question_id: '2' } });
      assert.equal(again.status, 201);
      assert.ok(again.data.id > r.data.id);
      assert.deepEqual(await read(), [done], 'the new one not ready: only the ready one is listed');
      const both = await read();
      assert.deepEqual(both.map((s) => s.id), [r.data.id, again.data.id], 'oldest first, the new one there once ready');
      assert.ok(both.every((s) => s.response !== null && s.response_id === s.response.id), 'never a row without its answer');
      assert.match(own.log(), /SUMMARY_AFTER_POLLS=2/);
    });
  });
  test('SUMMARY_LATENCY: absent until that many ms after the POST, then it appears at the next read; created_at is when it was asked for, response.created_at (and updated_at) when its answer came (backend\'s answer 95, 11 Nov 2026, evening)', async () => {
    await withMock({ SUMMARY_LATENCY: '400' }, async (own) => {
      const { data: { id } } = await own.api('POST', '/summaries', { token: C2, body: { question_id: 3 } });
      const read = async () => (await own.api('GET', '/summaries?question_id=3', { token: C2 })).data;
      assert.deepEqual(await read(), [], 'not ready: absent');
      await sleep(450);
      const [done, ...more] = await read();
      assert.deepEqual([done.id, more.length], [id, 0]);
      assert.equal(Date.parse(done.response.created_at) - Date.parse(done.created_at), 400);
      assert.equal(done.updated_at, done.response.created_at);
    });
  });
  test('1.6.0 (mock assumption): a posted summary is written at its due time even when only GET /responses is read (1.5.1 listed its answer there; 1.6.0 lists no summary answers, c:780-785), so the first GET /summaries after it shows it with the due time; under SUMMARY_AFTER_POLLS only the reads of GET /summaries count', async () => {
    const summaryRows = async (own) => (await own.api('GET', '/responses?question_id=3', { token: C2 })).data.filter((x) => x.category === 'summary');
    await withMock({ SUMMARY_LATENCY: '400' }, async (own) => {
      const { data: { id } } = await own.api('POST', '/summaries', { token: C2, body: { question_id: 3 } });
      assert.deepEqual(await summaryRows(own), [], 'not due: not listed');
      await sleep(450);
      assert.deepEqual(await summaryRows(own), [], 'due: still not listed in GET /responses (1.6.0)');
      const [done] = (await own.api('GET', '/summaries?question_id=3', { token: C2 })).data;
      assert.equal(done.id, id);
      assert.equal(done.response.category, 'summary');
      assert.equal(Date.parse(done.response.created_at) - Date.parse(done.created_at), 400, 'written at its due time, not at the read');
    });
    await withMock({ SUMMARY_AFTER_POLLS: '2' }, async (own) => {
      const { data: { id } } = await own.api('POST', '/summaries', { token: C2, body: { question_id: 3 } });
      for (let i = 0; i < 3; i += 1) assert.deepEqual(await summaryRows(own), [], `GET /responses read ${i + 1}: not counted`);
      const read = async () => (await own.api('GET', '/summaries?question_id=3', { token: C2 })).data;
      assert.deepEqual(await read(), [], '1st GET /summaries: not ready');
      const [done] = await read();
      assert.equal(done.id, id, '2nd GET /summaries: ready');
      assert.deepEqual(await summaryRows(own), [], 'and GET /responses still lists no summary answer');
    });
  });
  test('backend\'s answer 95 (11 Nov 2026, evening): a question with a ready summary and one not ready lists only the ready one, in .json too, and never a row with response_id or response null; the new one joins when ready, oldest first', async () => {
    await withMock({ SUMMARY_AFTER_POLLS: '3' }, async (own) => {
      const reads = [];
      const read = async (p = '/summaries?question_id=1') => {
        const r = await own.api('GET', p, { token: C2 });
        assert.equal(r.status, 200);
        reads.push(...r.data);
        return r.data.map((s) => s.id);
      };
      const [seeded] = await read();
      const { data: { id } } = await own.api('POST', '/summaries', { token: C2, body: { question_id: 1 } });
      assert.deepEqual(await read(), [seeded], '1st read after the POST: the seeded one only');
      assert.deepEqual(await read('/summaries.json?question_id=1'), [seeded], '2nd read (.json): still only the seeded one');
      assert.deepEqual(await read(), [seeded, id], '3rd read: ready, after the seeded one');
      assert.ok(reads.every((s) => s.response_id !== null && s.response !== null && s.response.id === s.response_id), JSON.stringify(reads.map((s) => [s.id, s.response_id])));
      assert.deepEqual(sampleProblems(reads, 'summaries#index'), []);
    });
  });
  test('422 {errors:{question_id:["can\'t be blank"]}} for a missing or blank one or a wrapped {"summary": {...}} body (mock assumption, backend question 87); 404 for another company\'s, an unknown or a non-numeric question (backend question 88); nothing created', async () => {
    for (const body of [undefined, {}, { question_id: ' ' }, { question_id: null }, { summary: { question_id: 1 } }]) {
      const r = await call('POST', '/summaries', { token: C2, body });
      assert.deepEqual([r.status, r.data], [422, { errors: { question_id: BLANK } }], JSON.stringify(body));
    }
    for (const [token, id] of [[C1, 1], [C2, 999999], [C2, 'abc']]) {
      const r = await call('POST', '/summaries', { token, body: { question_id: id } });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
    }
    assert.equal((await call('GET', '/summaries?question_id=1', { token: C2 })).data.length, 1, 'nothing created');
  });
  test('hook SUMMARY=never | nulltext | error500 | error422: never -> a posted summary never appears, as one still queued or failed (backend\'s answer 95, 11 Nov 2026, evening: "Неудавшаяся сводка не появляется вовсе"), the ready ones stay listed; nulltext -> it appears with response_text null; error500 / error422 -> the POST fails and nothing appears (mock assumptions)', async () => {
    const post = (own, question_id = 2) => own.api('POST', '/summaries', { token: C2, body: { question_id } });
    const read = async (own, id = 2) => (await own.api('GET', `/summaries?question_id=${id}`, { token: C2 })).data;
    await withMock({ SUMMARY: 'never', SUMMARY_AFTER_POLLS: '1' }, async (own) => {
      assert.equal((await post(own)).status, 201);
      for (let i = 0; i < 3; i++) assert.deepEqual(await read(own), [], `read ${i + 1}: never there`);
      const [seeded] = await read(own, 1);
      assert.equal((await post(own, 1)).status, 201);
      for (let i = 0; i < 3; i++) assert.deepEqual((await read(own, 1)).map((s) => s.id), [seeded.id], `question 1, read ${i + 1}: only the ready one`);
    });
    await withMock({ SUMMARY: 'nulltext', SUMMARY_AFTER_POLLS: '1' }, async (own) => {
      assert.equal((await post(own)).status, 201);
      const list = await read(own);
      assert.deepEqual(sampleProblems(list, 'summaries#index'), []);
      assert.equal(list.length, 1);
      assert.equal(list[0].response.response_text, null);
    });
    await withMock({ SUMMARY: 'error500' }, async (own) => {
      assert.deepEqual(await post(own).then((r) => [r.status, r.data]), [500, { error: 'Something went wrong' }]);
      assert.deepEqual(await read(own), []);
    });
    await withMock({ SUMMARY: 'error422' }, async (own) => {
      assert.deepEqual(await post(own).then((r) => [r.status, r.data]), [422, { errors: { question_id: INVALID } }]);
      assert.deepEqual(await read(own), []);
    });
  });
});

describe('web_offerings (1.5.0: c:292, sample c:1078-1170)', () => {
  test('The Ned: 10 rows, keys and types as in the sample, oldest first, one prompt and one answer (an id of its own sequence), url = the place\'s website_url (or a subpage, or null) (mock assumption, backend question 98)', async () => {
    const r = await call('GET', `/web_offerings?place_id=${NED}`, { token: C2 });
    assert.equal(r.status, 200);
    assert.deepEqual(sampleProblems(r.data, 'web_offerings#index'), []);
    for (const w of r.data) shape(w, KEYS.web, 'web offering');
    assert.equal(r.data.length, 10);
    const ids = r.data.map((w) => w.id);
    assert.deepEqual(ids, [...ids].sort((a, b) => a - b));
    const times = r.data.map((w) => Date.parse(w.created_at));
    assert.deepEqual(times, [...times].sort((a, b) => a - b), 'oldest first');
    assert.ok(r.data.every((w) => w.place_id === NED && w.prompt_id === 8 && w.comments === null && w.created_at === w.updated_at));
    assert.equal(new Set(r.data.map((w) => w.response_id)).size, 1);
    assert.ok(r.data[0].response_id >= 100001);
    assert.deepEqual([...new Set(r.data.map((w) => w.url))].sort(), ['https://the-ned.example/', 'https://the-ned.example/rooftop', null].sort());
    assert.deepEqual((await call('GET', `/web_offerings.json?place_id=${NED}`, { token: C2 })).data, r.data, 'with .json');
  });
  test('the rows cover every already_included_* flag as true, false and null, a null title and argumentation, a duplicate title, titles equal to an offer (in any case) and to a suggestion, and the sample\'s "no internet access" text (c:1088): English (owner, 1 Dec 2026), English and Russian under ANSWERS_RU=1', async () => {
    const rows = (await call('GET', `/web_offerings?place_id=${NED}`, { token: C2 })).data;
    for (const flag of ['already_included_offering', 'already_included_suggestion', 'already_included_web']) {
      assert.deepEqual(new Set(rows.map((w) => w[flag])), new Set([true, false, null]), flag);
    }
    assert.equal(rows.filter((w) => w.title === null).length, 1);
    assert.equal(rows.filter((w) => w.argumentation === null).length, 1);
    assert.equal(rows.filter((w) => w.title === 'Rooftop pool').length, 2, 'a duplicate title');
    const offers = (await call('GET', '/offerings', { token: C2 })).data.map((o) => o.title);
    assert.ok(rows.some((w) => w.title === 'Dog-friendly' && w.already_included_offering === true) && offers.includes('Dog-friendly'));
    assert.ok(rows.some((w) => w.title === 'rooftop bar' && w.already_included_offering === false) && offers.includes('Rooftop bar'), 'another case, not flagged');
    const suggestions = (await call('GET', NED_SUGGESTED, { token: C2 })).data.map((x) => x.title);
    assert.ok(rows.some((w) => w.title === 'Members\' club' && w.already_included_suggestion === true) && suggestions.includes('Members\' club'));
    assert.ok(rows.every((w) => !/[А-Яа-я]/.test(`${w.title} ${w.argumentation}`)), 'English');
    assert.ok(rows.some((w) => w.title === 'View of St Paul\'s Cathedral' && /^I have no internet access, so I cannot open https:\/\/the-ned\.example\/ and quote it word for word\./.test(w.argumentation ?? '')));
    const ru = await withMock({ ANSWERS_RU: '1' }, async (own) => (await own.api('GET', `/web_offerings?place_id=${NED}`, { token: C2 })).data);
    assert.deepEqual(ru.map((w) => [w.id, w.already_included_offering, w.already_included_suggestion, w.already_included_web, w.url]),
      rows.map((w) => [w.id, w.already_included_offering, w.already_included_suggestion, w.already_included_web, w.url]), 'ANSWERS_RU=1: the same rows');
    assert.ok(ru.some((w) => /[А-Яа-я]/.test(w.argumentation ?? '')) && ru.some((w) => w.argumentation && !/[А-Яа-я]/.test(w.argumentation)), 'ANSWERS_RU=1: English and Russian');
    assert.ok(ru.some((w) => w.title === 'Вид на собор Святого Павла' && /^У меня нет доступа к интернету, поэтому открыть https:\/\/the-ned\.example\/ и привести дословную цитату невозможно\./.test(w.argumentation ?? '')), 'ANSWERS_RU=1: as c:1088');
  });
  test('422 without ?place_id or with a blank one; 404 for another company\'s, an unknown or a non-numeric place; another place of the company: [] (mock assumptions, backend questions 85, 88 and 98)', async () => {
    for (const p of ['/web_offerings', '/web_offerings?place_id=', '/web_offerings?question_id=1']) {
      const r = await call('GET', p, { token: C2 });
      assert.deepEqual([r.status, r.data], [422, { errors: { place_id: REQUIRED } }], p);
    }
    for (const [token, id] of [[C1, NED], [C2, 999999], [C2, 'abc']]) {
      const r = await call('GET', `/web_offerings?place_id=${id}`, { token });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
    }
    const t = freshCompany();
    const p = await newPlace(t, uniq('Web Hotel'), { website_url: 'https://web.example/' });
    assert.deepEqual((await call('GET', `/web_offerings?place_id=${p.id}`, { token: t })).data, [], 'nothing read for a new place');
  });
  test('only GET /web_offerings exists: member routes and writes -> 404', async () => {
    for (const [m, p] of [['GET', '/web_offerings/1'], ['POST', '/web_offerings'], ['PATCH', '/web_offerings/1'], ['DELETE', '/web_offerings/1']]) {
      const r = await call(m, p, { token: C2, body: m === 'GET' || m === 'DELETE' ? undefined : {} });
      assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${m} ${p}`);
    }
  });
  test('hook WEB_OFFERINGS=error500 | empty | many (English; half Russian under ANSWERS_RU=1)', async () => {
    for (const [value, check, env = {}] of [
      ['error500', (r) => assert.deepEqual([r.status, r.data], [500, { error: 'Something went wrong' }])],
      ['empty', (r) => assert.deepEqual([r.status, r.data], [200, []])],
      ['many', (r) => {
        assert.equal(r.status, 200);
        assert.equal(r.data.length, 110);
        assert.deepEqual(sampleProblems(r.data, 'web_offerings#index'), []);
        const extra = r.data.slice(10);
        assert.equal(new Set(extra.map((w) => w.title)).size, 100, 'unique titles');
        assert.ok(extra.every((w) => !/[А-Яа-я]/.test(`${w.title} ${w.argumentation}`)), 'English');
        assert.ok(extra.filter((w) => w.title.length > 50).length >= 20, 'long titles');
      }],
      ['many', (r) => {
        const extra = r.data.slice(10);
        assert.equal(new Set(extra.map((w) => w.title)).size, 100, 'ANSWERS_RU=1: unique titles');
        assert.equal(extra.filter((w) => /[А-Яа-я]/.test(w.title)).length, 50, 'ANSWERS_RU=1: half in Russian');
        assert.ok(extra.some((w) => /[А-Яа-я]/.test(w.title) && w.title.length > 50) && extra.some((w) => !/[А-Яа-я]/.test(w.title) && w.title.length > 50), 'ANSWERS_RU=1: long titles in both languages');
      }, { ANSWERS_RU: '1' }],
    ]) {
      await withMock({ WEB_OFFERINGS: value, ...env }, async (own) => check(await own.api('GET', `/web_offerings?place_id=${NED}`, { token: C2 })));
    }
  });
  // Build 55-39 ("From your website", the 5-minute checks of owner's question 13; backend's answer 98: the reading is
  // started by hand, so rows appear while the page checks).
  test('hook WEB_OFFERINGS_AFTER=n: a place\'s first n-1 reads answer [], then its rows; counted per place', async () => {
    await withMock({ WEB_OFFERINGS_AFTER: '3' }, async (own) => {
      const read = async () => (await own.api('GET', `/web_offerings?place_id=${NED}`, { token: C2 })).data;
      assert.deepEqual(await read(), []);
      assert.deepEqual(await read(), []);
      assert.equal((await read()).length, 10);
      assert.equal((await read()).length, 10, 'and from then on');
      const t = makeJwt(2);
      const p = (await own.api('POST', '/places', { token: t, body: { place: { title: uniq('After Hotel'), category_id: 1, website_url: 'https://after.example/' } } })).data;
      assert.deepEqual((await own.api('GET', `/web_offerings?place_id=${p.id}`, { token: t })).data, [], 'a new place: its own count, and no rows');
    });
  });
  // Mock only (never in a release): the e2e tests drive the page with the release gate of texts.js on or off.
  test('hook WEB_OFFERINGS_FLAG=on|off: /admin/texts.js is served with its gate line set to true | false, nothing else changed; without the switch it is served as it is', async () => {
    const file = await fs.readFile(new URL('../../ai-connect/texts.js', import.meta.url), 'utf8');
    const appFile = await fs.readFile(new URL('../../ai-connect/app.js', import.meta.url), 'utf8');
    const gate = /^export const WEB_OFFERINGS = (?:true|false);$/m;
    assert.match(file, gate);
    for (const [value, want] of [['off', 'false'], ['on', 'true']]) {
      await withMock({ WEB_OFFERINGS_FLAG: value }, async (own) => {
        const served = await (await fetch(`${own.base}/admin/texts.js`)).text();
        assert.equal(served, file.replace(gate, `export const WEB_OFFERINGS = ${want};`), value);
        assert.equal(await (await fetch(`${own.base}/admin/app.js`)).text(), appFile, 'other files as they are');
      });
    }
    await withMock({}, async (own) => assert.equal(await (await fetch(`${own.base}/admin/texts.js`)).text(), file));
  });
});

// ---------------------------------------------------------------------------
// Contract 1.6.0 (build 55-41): districts, point categories, points, geo questions, the offering buttons
// ---------------------------------------------------------------------------

describe('1.6.0: districts, point_categories, points (c:228, c:257, c:259; samples c:423-430, c:636-661, c:664-704)', () => {
  test('GET /districts and GET /point_categories: the samples\' rows as written, for every company (global lists: mock assumption); .json too', async () => {
    for (const token of [C1, C2]) {
      const d = await call('GET', '/districts', { token });
      assert.deepEqual([d.status, d.data], [200, contract.samples['districts#index'].body]);
      assert.deepEqual(sampleProblems(d.data, 'districts#index'), []);
      const c = await call('GET', '/point_categories.json', { token });
      assert.deepEqual([c.status, c.data], [200, contract.samples['point_categories#index'].body]);
      assert.deepEqual(sampleProblems(c.data, 'point_categories#index'), []);
    }
  });
  test('GET /points: The Ned\'s own point ("place", place 12 embedded with website_url last) and Trafalgar Square ("famous", no place) for company 2; only Trafalgar Square for company 1 (points of the caller\'s places plus the place-less ones: mock assumption); lat / lng as decimal strings', async () => {
    const r = await call('GET', '/points', { token: C2 });
    assert.equal(r.status, 200);
    assert.deepEqual(sampleProblems(r.data, 'points#index'), []);
    for (const pt of r.data) shape(pt, KEYS.geoPoint, 'point');
    assert.deepEqual(r.data.map((x) => [x.id, x.title, x.place_id, x.point_category_id, x.point_category.title, x.district.title, x.lat, x.lng]), [
      [1, 'The Ned', NED, 1, 'place', 'city', '51.513613', '-0.090221'],
      [2, 'Trafalgar Square', null, 2, 'famous', 'city', '51.507923', '-0.12792'],
    ]);
    const ned = (await call('GET', `/places/${NED}`, { token: C2 })).data;
    const { website_url, ...rest } = ned;
    assert.deepEqual(r.data[0].place, { ...rest, website_url }, 'the place as GET /places/:id has it, website_url moved last (c:679-688)');
    assert.deepEqual(Object.keys(r.data[0].place).slice(-2), ['updated_at', 'website_url']);
    assert.equal(r.data[1].place, null);
    assert.deepEqual((await call('GET', '/points', { token: C1 })).data.map((x) => x.id), [2]);
    assert.deepEqual((await call('GET', '/points.json?place_id=12', { token: C2 })).data, r.data, 'no params in the contract: a query is ignored');
  });
  test('a new place gets no point; deleting a place takes its point with it (mock assumptions); POINTS=error500 | empty', async () => {
    await withMock({}, async (own) => {
      const p = (await own.api('POST', '/places', { token: C2, body: { place: { title: uniq('Pointless Hotel'), category_id: 1, notes: '' } } })).data;
      assert.deepEqual((await own.api('GET', '/points', { token: C2 })).data.map((x) => x.place_id), [NED, null]);
      assert.equal((await own.api('DELETE', `/places/${p.id}`, { token: C2 })).status, 204);
      assert.equal((await own.api('DELETE', `/places/${NED}`, { token: C2 })).status, 204);
      assert.deepEqual((await own.api('GET', '/points', { token: C2 })).data.map((x) => x.id), [2]);
    });
    for (const [value, status, data] of [['error500', 500, { error: 'Something went wrong' }], ['empty', 200, []]]) {
      await withMock({ POINTS: value }, async (own) => {
        const r = await own.api('GET', '/points', { token: C2 });
        assert.deepEqual([r.status, r.data], [status, data], value);
        assert.equal((await own.api('GET', '/districts', { token: C2 })).status, 200, 'the other lists are not touched');
      });
    }
  });
});

describe('1.6.0: geo questions (c:850-896, c:898, c:1206, c:1270-1316)', () => {
  test('GET /questions: The Ned\'s question 2 is a geo question with row 7\'s keys (point_id 2, the point Trafalgar Square, no created_at / updated_at); every other question keeps rows 1-2\'s keys (mock assumptions)', async () => {
    const qs = (await call('GET', '/questions', { token: C2 })).data;
    assert.deepEqual(sampleProblems(qs, 'questions#index'), []);
    const geo = qs.filter((q) => Object.hasOwn(q, 'point'));
    assert.deepEqual(geo.map((q) => [q.id, q.point_id, q.point.title, q.point.place, q.active, q.own]), [[2, 2, 'Trafalgar Square', null, true, true]]);
    shape(geo[0], KEYS.geoQuestion, 'geo question');
    assert.deepEqual(geo[0].point, (await call('GET', '/points', { token: C2 })).data[1], 'the point as GET /points lists it');
    // 1.8.1: no seeded question has a time of day, so none has the key dayphase (mock assumption).
    assert.ok(qs.filter((q) => q.id !== 2).every((q) => JSON.stringify(Object.keys(q)) === JSON.stringify(KEYS.question.filter((k) => k !== 'dayphase'))));
    assert.deepEqual((await call('GET', '/questions/2', { token: C2 })).data, geo[0], 'GET /questions/:id the same');
  });
  test('GET /analytics_data/:id: the full question object (c:1270-1316); for the geo question its point, for the others point_id null and point null (mock assumption)', async () => {
    for (const [qid, point] of [[2, 2], [1, null]]) {
      const [pt] = (await mock.analytics(C2, NED, qid, 1)).data;
      const r = (await call('GET', `/analytics_data/${pt.id}.json`, { token: C2 })).data;
      assert.deepEqual(sampleProblems(r, 'analytics#show'), []);
      shape(r.question, KEYS.responseQuestion, 'response.question');
      assert.deepEqual([r.question.id, r.question.point_id, r.question.point?.id ?? null], [qid, point, point]);
    }
  });
  test('POST /questions makes a plain question (no point_id param, c:351-354); PATCH keeps a geo question\'s point and its shape', async () => {
    await withMock({}, async (own) => {
      const made = await own.api('POST', '/questions', { token: C2, body: { question: { text: uniq('Where to walk a dog'), offering_id: 1, active: true, language_id: 1 } } });
      assert.equal(made.status, 201);
      shape(made.data, KEYS.question, 'created question');
      const patched = await own.api('PATCH', '/questions/2', { token: C2, body: { question: { text: 'A geo question, renamed', offering_id: 1 } } });
      assert.equal(patched.status, 200);
      shape(patched.data, KEYS.geoQuestion, 'patched geo question');
      assert.deepEqual([patched.data.text, patched.data.point_id], ['A geo question, renamed', 2]);
    });
  });
});

describe('1.8.1 (kept by 2.0.0): languages, dayphases, a question\'s language / dayphase / wdays (c:226, c:244, c:355-356, samples c:402-420, c:590-606, c:787-900)', () => {
  test('GET /languages and GET /dayphases (.json too): the samples\' rows verbatim, for every company; index only', async () => {
    for (const [p, key] of [['/languages', 'languages#index'], ['/dayphases', 'dayphases#index']]) {
      for (const token of [C1, C2]) {
        for (const path of [p, `${p}.json`]) {
          const r = await call('GET', path, { token });
          assert.equal(r.status, 200, path);
          assert.deepEqual(r.data, JSON.parse(sampleText(key)), `${path}: the sample, key order included`);
          assert.deepEqual(sampleProblems(r.data, key), []);
        }
      }
      for (const [m, path] of [['GET', `${p}/1`], ['POST', p], ['PATCH', `${p}/1`], ['DELETE', `${p}/1`]]) assert.equal((await call(m, path, { token: C2 })).status, 404, `${m} ${path}`);
      assert.equal((await call('GET', p)).status, 401, `${p} is behind auth`);
    }
  });
  test('every seeded question is English, any time of day, every day: language row 1, no dayphase, wdays [] (mock assumption)', async () => {
    const qs = (await call('GET', '/questions', { token: C2 })).data;
    const english = JSON.parse(sampleText('languages#index'))[0];
    assert.ok(qs.length > 5);
    assert.deepEqual(qs.filter((q) => JSON.stringify([q.language, Object.hasOwn(q, 'dayphase'), q.wdays]) !== JSON.stringify([english, false, []])).map((q) => q.id), []);
  });
  test('POST /questions takes language_id (required by c:355) and dayphase_id (optional, c:356): the question comes back with that language and dayphase, in their places; an unknown or non-numeric id -> 422 "must exist" under language / dayphase, nothing stored', async () => {
    await withMock({}, async (own) => {
      const [english, french] = JSON.parse(sampleText('languages#index'));
      const [, evening] = JSON.parse(sampleText('dayphases#index'));
      const post = (extra) => own.api('POST', '/questions', { token: C2, body: { question: { text: uniq('Is there a quiet bar'), offering_id: 1, active: true, ...extra } } });
      const fr = await post({ language_id: 2, dayphase_id: 2 });
      assert.equal(fr.status, 201);
      assertQuestion(fr.data);
      assert.deepEqual([fr.data.language, fr.data.dayphase, fr.data.wdays, Object.keys(fr.data).slice(-3)], [french, evening, [], ['language', 'dayphase', 'wdays']]);
      assert.deepEqual((await own.api('GET', `/questions/${fr.data.id}`, { token: C2 })).data, fr.data);
      const en = await post({ language_id: '1' }); // a numeric string, as Rails casts it
      assert.deepEqual([en.status, en.data.language, Object.hasOwn(en.data, 'dayphase')], [201, english, false]);
      const none = await post({ language_id: 1, dayphase_id: null });
      assert.deepEqual([none.status, Object.hasOwn(none.data, 'dayphase')], [201, false]);
      const before = (await own.api('GET', '/questions', { token: C2 })).data.length;
      for (const [extra, errors] of [[{ language_id: 9 }, { language: MUST_EXIST }], [{ language_id: 'x' }, { language: MUST_EXIST }], [{ language_id: null }, { language: MUST_EXIST }], [{}, { language: MUST_EXIST }],
        [{ language_id: 1, dayphase_id: 9 }, { dayphase: MUST_EXIST }], [{ language_id: 3, dayphase_id: 'morning' }, { language: MUST_EXIST, dayphase: MUST_EXIST }]]) {
        const r = await post(extra);
        assert.deepEqual([r.status, r.data], [422, { errors }], JSON.stringify(extra));
      }
      assert.equal((await own.api('GET', '/questions', { token: C2 })).data.length, before, 'nothing stored');
    });
  });
  test('PATCH /questions/:id: without language_id / dayphase_id both stay (what the page sends: the backend\'s answer 141); sent, they are taken (one params block, c:351-356; mock assumption), null dayphase_id clears it; unknown -> 422', async () => {
    await withMock({}, async (own) => {
      const made = (await own.api('POST', '/questions', { token: C2, body: { question: { text: uniq('Dogs at breakfast'), offering_id: 1, active: true, language_id: 2, dayphase_id: 1 } } })).data;
      const patch = (q) => own.api('PATCH', `/questions/${made.id}`, { token: C2, body: { question: q } });
      const kept = await patch({ text: 'Dogs at breakfast?', offering_id: 1 });
      assert.deepEqual([kept.status, kept.data.language.id, kept.data.dayphase.id], [200, 2, 1]);
      const moved = await patch({ language_id: 1, dayphase_id: 2 });
      assert.deepEqual([moved.data.language.id, moved.data.dayphase.id], [1, 2]);
      const cleared = await patch({ dayphase_id: null });
      assert.deepEqual([cleared.status, Object.hasOwn(cleared.data, 'dayphase')], [200, false]);
      assertQuestion(cleared.data);
      assert.deepEqual((await patch({ language_id: 5 })).data, { errors: { language: MUST_EXIST } });
      assert.equal((await own.api('GET', `/questions/${made.id}`, { token: C2 })).data.language.id, 1, 'nothing changed by the refused one');
    });
  });
  test('point categories end with their image {url, thumb: {url}} under /uploads/ (2.0.0), in GET /point_categories, GET /points and a geo question\'s point (mock assumption: each category its own image)', async () => {
    const cats = (await call('GET', '/point_categories', { token: C2 })).data;
    assert.deepEqual(sampleProblems(cats, 'point_categories#index'), []);
    assert.deepEqual(cats, JSON.parse(sampleText('point_categories#index')), 'the sample verbatim');
    const embedded = [...(await call('GET', '/points', { token: C2 })).data.map((p) => p.point_category),
      (await call('GET', '/questions/2', { token: C2 })).data.point.point_category];
    assert.ok(embedded.length >= 2);
    for (const c of embedded) assert.deepEqual(c, cats.find((x) => x.id === c.id));
  });
});

describe('2.0.0: pagination (since 1.9.0, c:295-320): page / per_page on the eight listed index routes, X-* headers; without them everything as before', () => {
  const raw = async (p, token = C2) => {
    const res = await fetch(`${mock.base}/api/v2${p}`, { headers: { Authorization: `Bearer ${token}` } });
    const headers = Object.fromEntries(['x-total-count', 'x-page', 'x-per-page', 'x-total-pages'].map((h) => [h, res.headers.get(h)]));
    return { status: res.status, data: await res.json(), headers };
  };
  const NONE = { 'x-total-count': null, 'x-page': null, 'x-per-page': null, 'x-total-pages': null };
  test('the routes the section lists are exactly the mock\'s paged ones, as check.js knows them', () => {
    assert.deepEqual(contract.pagination.routes.map((r) => r.quote.trim()), ['GET /api/v2/responses', 'GET /api/v2/analytics_data', 'GET /api/v2/questions',
      'GET /api/v2/fact_checkings', 'GET /api/v2/facts', 'GET /api/v2/offerings', 'GET /api/v2/suggested_offerings', 'GET /api/v2/web_offerings']);
  });
  test('GET /questions: without page / per_page the whole list and no X-* header (c:309); per_page alone is page 1 (c:310), page alone 50 a page (c:311); the slices add up to the list', async () => {
    const all = await raw('/questions');
    assert.deepEqual([all.status, all.headers], [200, NONE]);
    const n = all.data.length;
    assert.ok(n > 5, `${n} questions`);
    const first = await raw('/questions?per_page=2');
    assert.deepEqual([first.data, first.headers], [all.data.slice(0, 2), { 'x-total-count': String(n), 'x-page': '1', 'x-per-page': '2', 'x-total-pages': String(Math.ceil(n / 2)) }]);
    const pages = [];
    for (let p = 1; p <= Math.ceil(n / 4); p++) pages.push(...(await raw(`/questions?page=${p}&per_page=4`)).data);
    assert.deepEqual(pages, all.data);
    const p1 = await raw('/questions?page=1');
    assert.deepEqual([p1.data, p1.headers['x-per-page'], p1.headers['x-total-pages']], [all.data.slice(0, 50), '50', String(Math.ceil(n / 50))]);
    assert.deepEqual((await raw(`/questions.json?page=${n + 1}&per_page=1`)).data, [], 'past the last page: []');
  });
  test('a value below 1 or not a number is its default (c:312): page 1, per_page 50', async () => {
    const all = (await raw('/questions')).data;
    for (const q of ['page=0&per_page=3', 'page=-2&per_page=3', 'page=abc&per_page=3']) {
      const r = await raw(`/questions?${q}`);
      assert.deepEqual([r.data, r.headers['x-page'], r.headers['x-per-page']], [all.slice(0, 3), '1', '3'], q);
    }
    const r = await raw('/questions?page=1&per_page=0');
    assert.deepEqual([r.data, r.headers['x-per-page']], [all.slice(0, 50), '50']);
  });
  test('the other listed routes page too, with their own params and checks (offerings, suggested_offerings, web_offerings, responses, analytics_data, facts, fact_checkings); an unlisted route ignores page and per_page', async () => {
    for (const p of ['/offerings', `/suggested_offerings?place_id=${NED}`, `/web_offerings?place_id=${NED}`, '/responses?question_id=1',
      `/analytics_data.json?place_id=${NED}&question_id=1&llm_id=1`, '/facts', '/fact_checkings']) {
      const all = await raw(p);
      assert.equal(all.status, 200, p);
      assert.ok(all.data.length >= 2, `${p}: ${all.data.length} rows`);
      const sep = p.includes('?') ? '&' : '?';
      const second = await raw(`${p}${sep}page=2&per_page=1`);
      assert.deepEqual([second.data, second.headers['x-total-count'], second.headers['x-page']], [all.data.slice(1, 2), String(all.data.length), '2'], p);
    }
    assert.deepEqual((await raw('/suggested_offerings?page=1')).status, 404, 'still required: ?place_id');
    for (const p of ['/places', '/llms', '/tags', '/points', '/languages']) {
      const r = await raw(`${p}?page=2&per_page=1`);
      assert.deepEqual([r.data, r.headers], [(await raw(p)).data, NONE], p);
    }
  });
});

describe('1.6.0: POST /responses/existing_offering and /weighted_offering (c:282-283, params c:366-373, replies c:368 and c:373); GET /responses?offering_id= (c:721-722)', () => {
  const MD = (text) => /^# .+/m.test(text) && /^- .+/m.test(text) && /^\|---\|/m.test(text);
  test('a flat body -> 200 {id, response_text} (as why_because, mock assumption: the status), Markdown with a heading, a list and a table, different on every call; stored as GET /responses?offering_id= rows, oldest first: category, question_id null, the offering, the assistant (existing: the first active one; weighted: the one sent), request_text a line about what was asked', async () => {
    await withMock({}, async (own) => {
      const post = (p, body) => own.api('POST', p, { token: C2, body });
      const e1 = await post('/responses/existing_offering', { offering_id: 1 });
      const w1 = await post('/responses/weighted_offering.json', { offering_id: 1, llm_id: 2 });
      const e2 = await post('/responses/existing_offering', { offering_id: 1 });
      const w3 = await post('/responses/weighted_offering', { offering_id: 1, llm_id: 3 }); // the inactive assistant: not refused
      for (const [r, action] of [[e1, 'responses#existing_offering'], [w1, 'responses#weighted_offering'], [e2, 'responses#existing_offering'], [w3, 'responses#weighted_offering']]) {
        assert.equal(r.status, 200, action);
        assert.deepEqual([replyProblems(action, r.data), replyBeyond(action, r.data)], [[], []], action);
        assert.ok(r.data.id > 100000, 'an id of the 1.5.0 sequence');
        assert.ok(MD(r.data.response_text), r.data.response_text);
      }
      assert.notEqual(e1.data.response_text, e2.data.response_text, 'every call reads differently');
      const list = await own.api('GET', '/responses?offering_id=1', { token: C2 });
      assert.equal(list.status, 200);
      assert.deepEqual(sampleProblems(list.data, 'responses#index'), []);
      assert.deepEqual(list.data.map((x) => [x.id, x.base_response_id, x.question_id, x.offering_id, x.llm_id, x.category, x.response_text]), [
        [e1.data.id, null, null, 1, 1, 'existing_offering', e1.data.response_text],
        [w1.data.id, null, null, 1, 2, 'weighted_offering', w1.data.response_text],
        [e2.data.id, null, null, 1, 1, 'existing_offering', e2.data.response_text],
        [w3.data.id, null, null, 1, 3, 'weighted_offering', w3.data.response_text],
      ]);
      assert.match(list.data[0].request_text, /^How is “Dog-friendly” at The Ned perceived in the answers/);
      assert.match(list.data[1].request_text, /^How does claude-opus-5-5 perceive “Dog-friendly” at The Ned by its own weights/);
      assert.deepEqual((await own.api('GET', '/responses?offering_id=2', { token: C2 })).data, [], 'another offering: none');
      const byQuestion = (await own.api('GET', '/responses?question_id=1', { token: C2 })).data;
      assert.ok(byQuestion.every((x) => x.offering_id === null && x.category === 'question'), 'not in a question\'s list');
    });
  });
  test('continue_chat may continue an offering answer (mock assumption; the sample\'s row 97, a continue_chat row, names an offering): the follow-up keeps the offering and the assistant, has no question, and is listed under the offering', async () => {
    await withMock({}, async (own) => {
      const w = (await own.api('POST', '/responses/weighted_offering', { token: C2, body: { offering_id: 2, llm_id: 2 } })).data;
      const f1 = await own.api('POST', `/responses/${w.id}/continue_chat`, { token: C2, body: { message: 'And for families?' } });
      assert.equal(f1.status, 200);
      const f2 = (await own.api('POST', `/responses/${f1.data.id}/continue_chat`, { token: C2, body: { message: 'And at night?' } })).data;
      const list = (await own.api('GET', '/responses?offering_id=2', { token: C2 })).data;
      assert.deepEqual(list.map((x) => [x.id, x.base_response_id, x.question_id, x.offering_id, x.llm_id, x.category]), [
        [w.id, null, null, 2, 2, 'weighted_offering'], [f1.data.id, w.id, null, 2, 2, 'continue_chat'], [f2.id, f1.data.id, null, 2, 2, 'continue_chat'],
      ]);
      assert.match(f1.data.response_text, /claude-opus-5-5/, 'the assistant of the answer it continues');
      assert.equal((await own.api('POST', `/responses/${w.id}/continue_chat`, { token: C1, body: { message: 'x' } })).status, 404, 'another company');
    });
  });
  test('422 {errors: {<key>: ["can\'t be blank"]}} for a missing, blank or wrapped id (both keys when both are missing); 404 for another company\'s, an unknown or a non-numeric offering and an unknown assistant (mock assumptions, as why_because); nothing stored', async () => {
    await withMock({}, async (own) => {
      const post = (p, body, token = C2) => own.api('POST', p, { token, body });
      for (const body of [undefined, {}, { offering_id: ' ' }, { offering_id: null }, { offering: { offering_id: 1 } }]) {
        const r = await post('/responses/existing_offering', body);
        assert.deepEqual([r.status, r.data], [422, { errors: { offering_id: BLANK } }], JSON.stringify(body));
      }
      for (const [body, errors] of [[{}, { offering_id: BLANK, llm_id: BLANK }], [{ offering_id: 1 }, { llm_id: BLANK }], [{ llm_id: 1 }, { offering_id: BLANK }],
        [{ offering_id: 1, llm_id: '' }, { llm_id: BLANK }]]) {
        const r = await post('/responses/weighted_offering', body);
        assert.deepEqual([r.status, r.data], [422, { errors }], JSON.stringify(body));
      }
      for (const [p, body, token] of [['/responses/existing_offering', { offering_id: 1 }, C1], ['/responses/existing_offering', { offering_id: 999999 }, C2],
        ['/responses/existing_offering', { offering_id: 'abc' }, C2], ['/responses/weighted_offering', { offering_id: 1, llm_id: 99 }, C2],
        ['/responses/weighted_offering', { offering_id: 1, llm_id: 1 }, C1]]) {
        const r = await post(p, body, token);
        assert.deepEqual([r.status, r.data], [404, NOT_FOUND], `${p} ${JSON.stringify(body)}`);
      }
      assert.deepEqual((await own.api('GET', '/responses?offering_id=1', { token: C2 })).data, [], 'nothing stored');
      for (const [token, id] of [[C1, 1], [C2, 999999], [C2, 'abc']]) {
        const r = await own.api('GET', `/responses?offering_id=${id}`, { token });
        assert.deepEqual([r.status, r.data], [404, NOT_FOUND], String(id));
      }
      assert.equal((await own.api('GET', '/responses/existing_offering', { token: C2 })).status, 404, 'POST only');
    });
  });
  test('hooks EXISTING= / WEIGHTED= error500 | error504 | stored504 | nulltext | drop | storeddrop, each apart from the other and from WHY (mock assumptions, as CHAT / WHY)', async () => {
    for (const [mode, status, stored] of [['error500', 500, false], ['error504', 504, false], ['stored504', 504, true], ['nulltext', 200, true], ['drop', null, false], ['storeddrop', null, true]]) {
      for (const [env, path, body, action, other] of [
        ['EXISTING', '/responses/existing_offering', { offering_id: 1 }, 'responses#existing_offering', ['/responses/weighted_offering', { offering_id: 1, llm_id: 2 }]],
        ['WEIGHTED', '/responses/weighted_offering', { offering_id: 1, llm_id: 2 }, 'responses#weighted_offering', ['/responses/existing_offering', { offering_id: 1 }]],
      ]) {
        await withMock({ [env]: mode }, async (own) => {
          const post = own.api('POST', path, { token: C2, body });
          if (status === null) await assert.rejects(post, TypeError, `${env}=${mode}: the connection closes with no reply`);
          else {
            const r = await post;
            assert.equal(r.status, status, `${env}=${mode}`);
            if (mode === 'nulltext') assert.deepEqual([replyProblems(action, r.data), r.data.response_text], [[], null]);
          }
          const rows = (await own.api('GET', '/responses?offering_id=1', { token: C2 })).data;
          assert.equal(rows.length, stored ? 1 : 0, `${env}=${mode}: ${stored ? 'stored' : 'not stored'}`);
          assert.equal((await own.api('POST', other[0], { token: C2, body: other[1] })).status, 200, `${env}=${mode}: the other button is not affected`);
          assert.equal((await own.api('POST', '/responses/why_because', { token: C2, body: { question_id: 1 } })).status, 200, 'nor why_because');
        });
      }
    }
  });
  test('hook OFFERING_LATENCY: existing_offering and weighted_offering wait for it; CHAT_LATENCY does not slow them (mock assumptions)', async () => {
    await withMock({ OFFERING_LATENCY: '400' }, async (own) => {
      for (const [p, body] of [['/responses/existing_offering', { offering_id: 1 }], ['/responses/weighted_offering', { offering_id: 1, llm_id: 1 }]]) {
        const t0 = Date.now();
        assert.equal((await own.api('POST', p, { token: C2, body })).status, 200);
        assert.ok(Date.now() - t0 >= 390, `${p}: ${Date.now() - t0} ms`);
      }
    });
    await withMock({ CHAT_LATENCY: '1500' }, async (own) => {
      const t0 = Date.now();
      assert.equal((await own.api('POST', '/responses/existing_offering', { token: C2, body: { offering_id: 1 } })).status, 200);
      assert.ok(Date.now() - t0 < 1400, `${Date.now() - t0} ms`);
    });
  });
  test('RESPONSES_BIG=1 still works (fix round C of 55-39): The Ned\'s question 1 lists its analytics answers and 400 rows more, every one of a listed category, no summary answer (1.6.0); RESPONSES=empty answers [] for the offering form too', async () => {
    await withMock({ RESPONSES_BIG: '1' }, async (own) => {
      const rows = (await own.api('GET', '/responses?question_id=1', { token: C2 })).data;
      const roots = rows.filter((x) => x.category === 'question').length;
      assert.equal(rows.length - roots, 400);
      assert.deepEqual(new Set(rows.map((x) => x.category)), new Set(['question', 'continue_chat', 'why_because']));
      assert.deepEqual(sampleProblems(rows.slice(0, roots + 20), 'responses#index'), []);
    });
    await withMock({ RESPONSES: 'empty' }, async (own) => {
      await own.api('POST', '/responses/existing_offering', { token: C2, body: { offering_id: 1 } });
      assert.deepEqual((await own.api('GET', '/responses?offering_id=1', { token: C2 })).data, []);
    });
  });
  test('deleting an offering takes its offering answers with it (mock assumption)', async () => {
    await withMock({}, async (own) => {
      const t = makeJwt(81);
      const p = await own.seedPlace(t, uniq('Gone Hotel'), ['Gym', 'Spa']);
      const [gym, spa] = await own.offeringsOf(t, p.id);
      const e = (await own.api('POST', '/responses/existing_offering', { token: t, body: { offering_id: gym.id } })).data;
      assert.equal((await own.api('DELETE', `/offerings/${gym.id}`, { token: t })).status, 204);
      assert.equal((await own.api('POST', `/responses/${e.id}/continue_chat`, { token: t, body: { message: 'x' } })).status, 404, 'its answer is gone');
      assert.deepEqual((await own.api('GET', `/responses?offering_id=${spa.id}`, { token: t })).data, []);
    });
  });
});

describe('1.5.0 id discipline: analytics ids, findings and mentions exactly as before 1.5.0', () => {
  // Taken on the 1.3.1 mock (the P1 build, 11 Nov 2026): on a fresh mock, The Ned's 18 series (6 seeded questions x 3
  // assistants, GET /questions order, llm 1-3) with every point's GET /analytics_data/:id, timestamps left out
  // (each is BOOT-relative and its rounding can move by 1 ms between runs). Findings (id % 3, id % 6) and mention
  // wording (id % 2, id % 3) follow the response ids, so a shifted id changes this digest. 2.0.0 (build 55-69) renamed
  // two of its keys (air_category_id, air_offering_id: no "air_" any more, c:5) and nothing else: NED_SHA256 is the
  // same series under the new names; NED_SHA256_1x is the 1.3.1 digest itself, matched with the two old names put back.
  const NED_SHA256 = 'c5177ed7e1fb85a9841550b4d10c063903df582fb575289c3246028d92eb157b';
  const NED_SHA256_1x = '39d4ca39930938253f7497244455badf48858bd868e261dc12155c3468bc9fe5';
  const FIRST_POINTS = [[1, 2, 7], [2, 0, null], [3, 1, 5], [4, 1, null], [5, 0, null], [6, 1, null], [7, 1, 1]];
  const FIRST_FINDINGS = [[1, 2], [], [], [7], [], [], [13, 14]];
  const FIRST_MENTIONS = [[1, 8], [9, 12], [13, 17], [18, 24], [25, 29], [30, 35], [36, 39]];
  const ISO_ANY = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
  const strip = (v) => JSON.parse(JSON.stringify(v, (k, x) => (typeof x === 'string' && ISO_ANY.test(x) ? 'T' : x)));

  // The 1.5.0 and 1.6.0 calls, then The Ned's series as the digest reads them.
  async function readNed(own) {
    for (const [m, p, body] of [['GET', '/tags'], ['GET', '/summaries?question_id=1'], ['POST', '/summaries', { question_id: 1 }],
      ['GET', `/web_offerings?place_id=${NED}`], ['POST', '/responses/why_because', { question_id: 1 }], ['GET', `/suggested_offerings?place_id=${NED}`],
      // 1.6.0 (build 55-41)
      ['GET', '/districts'], ['GET', '/point_categories'], ['GET', '/points'], ['POST', '/responses/existing_offering', { offering_id: 1 }],
      ['POST', '/responses/weighted_offering', { offering_id: 1, llm_id: 2 }], ['GET', '/responses?offering_id=1']]) {
      assert.ok([200, 201].includes((await own.api(m, p, { token: C2, body })).status), `${m} ${p}`);
    }
    const qs = (await own.api('GET', '/questions', { token: C2 })).data.filter((q) => q.text !== TONIGHT);
    const series = [];
    for (const q of qs) {
      for (const l of [1, 2, 3]) {
        const points = (await own.analytics(C2, NED, q.id, l)).data;
        const details = [];
        // 1.6.0: GET /analytics_data/:id gives the full question object (c:1270-1316); the 1.3.1 digest had its three keys.
        for (const pt of points) {
          const d = (await own.api('GET', `/analytics_data/${pt.id}.json`, { token: C2 })).data;
          details.push({ ...d, question: { id: d.question.id, offering_id: d.question.offering_id, text: d.question.text } });
        }
        series.push(strip({ question: q.id, llm: l, points, details }));
      }
    }
    return series;
  }

  // The snapshot holds the Russian second findings of 1.3.1, so it is read under ANSWERS_RU=1; the default mock (English
  // answers, owner, 1 Dec 2026) gives the very same series but for the text of those second findings, now English.
  test('the 1.5.0 and 1.6.0 calls take no analytics id: after them The Ned\'s series are byte-identical to the 1.3.1 snapshot (the analytics question read as its three 1.5.1 keys; ANSWERS_RU=1, and by default the same but the second findings in English); afterwards follow-ups and summaries leave the analytics sequence without a gap', async () => {
    const secondFindings = (series) => series.flatMap((x) => x.details.flatMap((d) => (d.findings[1] ? [d.findings[1].text] : [])));
    const blanked = (series) => series.map((x) => ({ ...x, details: x.details.map((d) => ({ ...d, findings: d.findings.map((f, i) => (i ? { ...f, text: '' } : f)) })) }));
    const english = await withMock({ SUMMARY_AFTER_POLLS: '1' }, readNed);
    await withMock({ SUMMARY_AFTER_POLLS: '1', ANSWERS_RU: '1' }, async (own) => {
      const series = await readNed(own);
      assert.deepEqual(blanked(english), blanked(series), 'by default the same series but the second findings');
      assert.ok(secondFindings(series).length > 0 && secondFindings(series).every((x) => /^В ответе не сказано/.test(x)), 'ANSWERS_RU=1: those in Russian');
      assert.ok(secondFindings(english).length === secondFindings(series).length && secondFindings(english).every((x) => /^The answer doesn't say that The Ned has/.test(x)), 'by default in English');
      const [first] = series;
      assert.deepEqual(first.points.map((p) => [p.id, p.mentions_count, p.min_position]), FIRST_POINTS);
      assert.deepEqual(first.details.map((d) => d.findings.map((f) => f.id)), FIRST_FINDINGS);
      assert.deepEqual(first.details.map((d) => [d.mentions[0].id, d.mentions.at(-1).id]), FIRST_MENTIONS);
      assert.equal(crypto.createHash('sha256').update(JSON.stringify(series)).digest('hex'), NED_SHA256);
      const keys = [...new Set(JSON.stringify(series).match(/"\w+":/g))].map((k) => k.slice(1, -2));
      assert.deepEqual(keys.filter((k) => /_id$/.test(k)), ['category_id', 'offering_id'], 'the only renamed keys of the series');
      const as1x = JSON.stringify(series).replace(/"(category_id|offering_id)":/g, '"air_$1":');
      assert.equal(crypto.createHash('sha256').update(as1x).digest('hex'), NED_SHA256_1x, 'byte-identical to the 1.3.1 snapshot but for the names');
      const all = series.flatMap((s) => s.points.map((p) => p.id));
      assert.deepEqual(all, all.map((_, i) => i + 1), 'ids 1..142 in the order read');
      assert.equal((await own.api('GET', '/summaries?question_id=1', { token: C2 })).data.length, 2);
      const f = (await own.api('POST', `/responses/${all[0]}/continue_chat`, { token: C2, body: { message: 'Hi' } })).data;
      assert.ok(f.id > 100000);
      const t = makeJwt(77);
      const p = await own.seedPlace(t, 'Id Check Hotel', ['Gym']);
      const [q] = await own.questionsFor(t, (await own.offeringsOf(t, p.id))[0].id);
      assert.equal((await own.analytics(t, p.id, q.id, 1)).data[0].id, all.length + 1, 'the next analytics answer takes the next analytics id');
    });
  });
});

// ---------------------------------------------------------------------------
// Env + static frontend (separate mock: FRONT_DIR fixture, FAIL_POOL, LATENCY)
// ---------------------------------------------------------------------------

describe('env, static frontend and logging', () => {
  let envMock;
  let dir;
  before(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-connect-front-'));
    const front = path.join(dir, 'front');
    await fs.mkdir(front);
    await fs.writeFile(path.join(front, 'index.html'), '<!doctype html><meta name="csrf-token" content="__CSRF_TOKEN__"><title>fixture</title>');
    await fs.writeFile(path.join(front, 'app.js'), 'export const fixture = 1;');
    await fs.writeFile(path.join(dir, 'secret.txt'), 'TOP-SECRET');
    envMock = await startMock({ FRONT_DIR: front, FAIL_POOL: '1', LATENCY: '150', SPEED: '20' });
  });
  after(async () => {
    await envMock?.stop();
    if (dir) await fs.rm(dir, { recursive: true, force: true });
  });

  test('index with CSRF token replaced, CSP and Referrer-Policy; SPA fallback; assets; no traversal', async () => {
    const tokens = [];
    for (const p of ['/admin/', '/admin/analytics', '/admin/authorized?token=x', '/admin/..%2fsecret.txt']) {
      const res = await fetch(envMock.base + p);
      assert.equal(res.status, 200, p);
      assert.match(res.headers.get('content-type'), /text\/html/);
      assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
      assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
      const html = await res.text();
      assert.ok(!html.includes('__CSRF_TOKEN__') && !html.includes('TOP-SECRET'), p);
      tokens.push(html.match(/content="([A-Za-z0-9_-]{43})"/)[1]);
    }
    assert.equal(new Set(tokens).size, tokens.length, 'fresh CSRF token per page load');
    const js = await fetch(`${envMock.base}/admin/app.js`);
    assert.equal(js.status, 200);
    assert.match(js.headers.get('content-type'), /text\/javascript/);
    assert.equal(await js.text(), 'export const fixture = 1;');
  });
  test('FAIL_POOL=1: POST /offerings with "Pool" -> 500, others 201', async () => {
    const t = makeJwt(5);
    const p = await envMock.seedPlace(t, uniq('Env Hotel'), []);
    const bad = await envMock.api('POST', '/offerings', { token: t, body: { offering: { title: 'Pool', place_id: p.id } } });
    assert.equal(bad.status, 500);
    assert.equal((await envMock.api('POST', '/offerings', { token: t, body: { offering: { title: 'Spa', place_id: p.id } } })).status, 201);
    assert.deepEqual((await envMock.api('GET', '/offerings', { token: t })).data.map((o) => o.title), ['Spa']);
  });
  test('LATENCY delays API responses', async () => {
    const started = Date.now();
    assert.equal((await envMock.api('GET', '/llms', { token: makeJwt(5) })).status, 200);
    assert.ok(Date.now() - started >= 140, `${Date.now() - started}ms`);
  });
  test('request log masks ?token= and the Bearer header', async () => {
    const jwt = makeJwt(5);
    await fetch(`${envMock.base}/admin/authorized?token=${jwt}`);
    await envMock.api('GET', '/places', { token: jwt });
    for (let i = 0; i < 50 && !/v2\/places -> 200/.test(envMock.log()); i++) await new Promise((r) => setTimeout(r, 20));
    const log = envMock.log();
    assert.match(log, /GET \/admin\/authorized\?token=\[FILTERED\] -> 200/);
    assert.match(log, /GET \/api\/v2\/places -> 200 \(\d+ms\) auth=Bearer \[FILTERED\]/);
    assert.ok(!log.includes(jwt.split('.')[2]), 'signature never logged');
    assert.match(log, /contract v2\.0\.0/);
  });
});
