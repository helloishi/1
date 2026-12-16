// Consumer-driven contract test, contract 2.0.0 (tests/contract/contract-2.0.0.json; "c:N" is a line of the 2.0.0 text,
// "1.5.0" ... "1.8.1" or "2.0.0" in front of it says when a route or rule came). 2.0.0 (build 55-69): every route under
// /api/v2/ (c:15, c:24: the old typo "/api/ai-connect/v1/" of line 15 is gone), the frontend under /admin/ (c:13-15, c:20),
// no "air_" in any name, and optional page / per_page on eight index routes (c:295-320; the page sends neither).
// 1.8.1 (build 55-52): GET /languages and GET /dayphases (c:226, c:244), read by the questions editor's Add form;
// POST /questions carries :language_id (required, c:355) and :dayphase_id when a time of day is chosen (c:356); an
// update carries neither (the backend's answer 141). 1.7.0 (build 55-44, groundwork) adds the
// fact checks: GET /fact_checkings, GET /fact_checkings/:id, PATCH and PUT /fact_checkings/:id (c:230-233; the params
// block c:379-381 is headed "POST", a route the table does not have: judgement call 55-44, PATCH with a flat body) and
// the full /facts resource (c:235-242; body {"fact": {title, description, place_id}}, c:336-339, judgement call
// 55-44 for the key). The checker knows them all; since step 2 journey B drives "Facts about your business" (the
// coverage test pins which routes it calls). 1.5.1 added question_id, llm_id and category
// to the GET /responses rows (a reply, not a request). 1.6.0 adds GET /districts, /point_categories and /points, POST
// /responses/existing_offering and /responses/weighted_offering, and GET /responses?offering_id= (c:721; one of the
// two params, c:722): the checker knows them all. Build 55-41 step 1 sent none of them; since step 2 journey A opens the
// two offer windows ("How AI answers see this offer", "How each AI sees this offer"): one GET
// /responses?offering_id= on the first opening (shared), one flat POST /responses/existing_offering
// {"offering_id"} and one flat POST /responses/weighted_offering {"offering_id", "llm_id"}. GET /districts,
// /point_categories and /points are still not sent.
// The real frontend is driven through every flow against the local mock: sign-in by link, start, new hotel (category
// list + choice), offers
// add / rename / untick / save, analytics switches incl. the hotel select, point -> popup, sign-out. Every request
// the page makes is recorded with its body and checked against the contract: allowed prefix, route (method + path,
// optional .json), required query params present and integer, integer ids in paths, body shape and required
// fields, Authorization: Bearer on every /api/v2 call, nothing outside /api/v2 and /admin except the
// native sign-out form. Owner decisions on top of the contract: README "Source of truth".
// 1.5.0: of the seven new routes (c:279-292) the page calls POST /responses/why_because (owner's decision 81
// revised, 11 Nov 2026, evening; build 55-36 P9): journey A opens "Why am I not in AI answers?" for its second business
// (the mock's "zero" hook: no answer names it) and presses "Ask AI why", then "Ask again"; the flat body
// {"question_id": …} (backend's answer 87) carries no query param. Since build 55-37 P7 (owner's decision 79, 12
// Nov 2026) also GET and POST /summaries: journey A opens "Summary of AI answers" for that question (one GET
// /summaries?question_id=, the param moved from "sampleOnly" to "confirmedQuery" by owner's decision 75 with the
// backend's answer 85) and presses "Make a summary" twice (one POST, flat); a rule bounds the background checks (no two
// GETs for one question less than 2 minutes apart unless pressed). Since build 55-37 P8 (owner's decision 80) also GET
// /responses and POST /responses/:id/continue_chat: since build 55-39 P1 (the design spec accepted on 13 Nov 2026,
// owner's question 0) the popup reads the question's follow-ups when it first opens for it (one GET
// /responses?question_id= per question per document, the param moved to "confirmedQuery" the same way; until 55-38 on
// a press of "Earlier follow-ups"), and journey A asks two follow-ups (flat {"message"}: the first to the answer open,
// the second to the first reply); journey B's popups read it as well. GET /tags is asserted unused. GET /web_offerings
// ("From your website", decision 83) sits behind the release gate WEB_OFFERINGS of ai-connect/texts.js (the owner's
// decision 12 of 13 Nov 2026): with it true the analytics page asks once per business with a website, as c:1078 shows
// (?place_id moved to "confirmedQuery" by owner's decision 75 with the backend's answer 85), only for a business read
// back first, never twice in one document while nothing is pressed; with it false the route is asserted unused. Owner's
// decision 82 (11 Nov 2026):
// the business's website: POST /places carries website_url when one is typed (c:349), and the offers screen sends
// PATCH /places/:id {"place": {"website_url": …}} only (owner's decision of 11 Nov 2026, evening, on the backend's answer
// 97), then GET /places/:id. Responses' (c:720) and summaries' (c:377, c:1036) query params are sent since build 55-37,
// web_offerings' (c:1078) since build 55-39 behind its gate (owner's decision 75 with the backend's answer 85). GET
// suggested_offerings' ?place_id (sample label c:902) is required, strictly, since the backend's answer to
// question 85 (11 Nov 2026): every such request carries the business on screen, read back from the API first.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, airCookie, makeJwt, uniq } from '../e2e/fixture.js';
import { expiredJwt } from '../helpers/mock.js';
import { WEB_OFFERINGS, FACTS } from '../../ai-connect/texts.js';
import {
  waitChart, clickPoint, readDialog, dialogGone, offersDriver, offeringWrites, pickCategory, OFFERS_PATH, ANALYTICS_PATH, until,
} from '../e2e/ui.js';
import {
  contract, checkRequest, replyProblems, replyBeyond, querySpec, confirmedSpec, sampleOnlySpec, paginationSpec, recordRequests, settleBodies, describeRequest,
  startRedirectProxy, routeKey, patient, LONG,
} from './check.js';

// ------------------------------------------------------------------ the checker itself (no browser)

const ORIGIN = 'http://localhost:3000';
const JWT = makeJwt(1);
const FORM = 'application/x-www-form-urlencoded';

// A request as recordRequests() stores it.
function req(method, url, { body, contentType, auth = `Bearer ${JWT}`, type = 'Fetch', token = JWT } = {}) {
  const headers = {};
  if (auth) headers.Authorization = auth;
  let postData = null;
  if (body !== undefined) {
    postData = typeof body === 'string' ? body : JSON.stringify(body);
    headers['Content-Type'] = contentType || 'application/json';
  }
  return { journey: 'self-test', step: '', token, origins: [ORIGIN], url: new URL(url, ORIGIN).href, method, headers, type, postData, hasPostData: postData != null };
}
const ruleSet = (r) => checkRequest(r).problems.map((p) => p.rule);
const OFFERING = { offering: { title: 'Sea view', place_id: 1 } };
// 1.5.0 c:351-354 + owner's decisions of 29 Oct 2026: create = text + offering_id + active: true; update = text +
// offering_id, never active. 1.8.1 (c:355-356): create + language_id (required; a GET /languages id) and, when a time of
// day is chosen, dayphase_id; update neither (owner's decision of 4 Dec 2026, the backend's answer 141).
const QUESTION = { question: { text: 'Which hotels in Sochi have a sea view?', offering_id: 1 } };
const NEW_QUESTION = { question: { ...QUESTION.question, active: true, language_id: 1 } };
const NEW_QUESTION_AT = { question: { ...NEW_QUESTION.question, dayphase_id: 2 } }; // "Evening" (c:413-418)
const PLACE = { place: { title: 'Hyatt Regency Sochi', category_id: 1, notes: '' } };
// 1.5.0 c:358-359: continue_chat's :message (the sample follow-up of c:761, typo kept), in a flat body (the backend's
// answer to question 87, 11 Nov 2026).
const CHAT = { message: 'У нас цель хорошо отдхнуть и недорого главное' };
// 1.7.0 c:336-339: a fact of place 3 (the sample's, c:572-575), wrapped in "fact" (judgement call 55-44).
const FACT = { fact: { title: 'Лучшие десерты в округе', description: '', place_id: 3 } };

describe('contract checker self-test (no browser)', () => {
  test('requests written the way the contract shows them conform', () => {
    const ok = [
      req('GET', '/api/v2/categories'),
      req('GET', '/api/v2/categories.json'),
      req('GET', '/api/v2/llms'),
      req('GET', '/api/v2/places.json'),
      req('GET', contract.params.analytics_data.example.quote.replace(/^GET /, '')), // line 1179
      req('GET', '/api/v2/analytics_data?place_id=1&question_id=2&llm_id=3'),
      req('GET', '/api/v2/analytics_data/1.json'), // line 1204, response id 1
      req('POST', '/api/v2/offerings', { body: OFFERING }),
      req('PATCH', '/api/v2/offerings/1', { body: OFFERING }),
      req('PUT', '/api/v2/offerings/1.json', { body: OFFERING }),
      req('DELETE', '/api/v2/offerings/1'),
      req('POST', '/api/v2/places', { body: PLACE }),
      req('POST', '/api/v2/places', { body: { place: { title: 'Hyatt Regency Sochi', category_id: 2 } } }), // notes optional
      req('POST', '/api/v2/places', { body: { place: { title: 'Hyatt Regency Sochi', category_id: 1, notes: null } } }),
      req('GET', '/admin/authorized?token=a.b.c', { auth: null, type: 'Document' }),
      req('GET', '/admin/app.js', { auth: null, type: 'Script' }),
      req('POST', '/users/sign_out', { body: '_method=delete', contentType: FORM, auth: null, type: 'Document' }),
      req('POST', '/users/sign_out', { body: '_method=delete&authenticity_token=abc', contentType: FORM, auth: null, type: 'Document' }),
      req('GET', 'data:,', { auth: null }),
      // 1.3.0: questions CRUD and suggested_offerings (1.5.0 c:270-277, c:285).
      req('POST', '/api/v2/questions', { body: NEW_QUESTION }),
      req('POST', '/api/v2/questions.json', { body: NEW_QUESTION }),
      req('PATCH', '/api/v2/questions/7', { body: QUESTION }),
      req('PUT', '/api/v2/questions/7.json', { body: QUESTION }),
      req('DELETE', '/api/v2/questions/7'),
      // suggested_offerings with its ?place_id (sample label c:902; required: backend's answer to question 85, 11 Nov 2026).
      req('GET', '/api/v2/suggested_offerings?place_id=12'),
      req('GET', '/api/v2/suggested_offerings.json?place_id=12'),
      req('GET', '/api/v2/suggested_offerings?place_id=4'), // c:902 as written
      // 1.5.0 (c:279-292): the new routes as the contract shows them. The POST bodies of c:358-376 are flat (the
      // backend's answer to question 87, 11 Nov 2026); the GET query params of responses and summaries are sent since
      // build 55-37 (owner's decision 75 with the backend's answer 85), web_offerings' since build 55-39 (behind its gate).
      req('GET', '/api/v2/responses?question_id=5'), // c:720
      req('GET', '/api/v2/responses.json?question_id=5'),
      req('POST', '/api/v2/responses/88/continue_chat', { body: CHAT }),
      req('POST', '/api/v2/responses/88/continue_chat.json', { body: CHAT }),
      req('POST', '/api/v2/responses/why_because', { body: { question_id: 5 } }),
      req('GET', '/api/v2/summaries?question_id=5'), // c:377, c:1036
      req('POST', '/api/v2/summaries', { body: { question_id: 5 } }),
      req('GET', '/api/v2/tags'),
      req('GET', '/api/v2/tags.json'),
      req('GET', '/api/v2/web_offerings?place_id=4'), // c:1078
      // 1.6.0 (c:228, c:257, c:259, c:282-283, c:720-722): the new routes as the contract shows them; the POST bodies of
      // c:366-373 flat, like the other route-headed blocks (backend's answer 87); GET /responses' second form.
      req('GET', '/api/v2/districts'),
      req('GET', '/api/v2/point_categories.json'),
      req('GET', '/api/v2/points'),
      req('POST', '/api/v2/responses/existing_offering', { body: { offering_id: 42 } }),
      req('POST', '/api/v2/responses/weighted_offering.json', { body: { offering_id: 42, llm_id: 1 } }),
      req('GET', '/api/v2/responses?offering_id=42'), // c:721
      req('GET', '/api/v2/responses.json?offering_id=42'),
      req('POST', '/api/v2/places', { body: { place: { ...PLACE.place, website_url: 'https://hyatt.com' } } }), // c:349, the sample's value c:715
      // A place update with only website_url: the backend's answer 97 (11 Nov 2026, evening) lets it leave out the
      // title and the category that c:346-347 mark required, and the owner's decision of that evening sends only it.
      req('PATCH', '/api/v2/places/1', { body: { place: { website_url: 'https://hyatt.com' } } }),
      req('PATCH', '/api/v2/places/1.json', { body: { place: { website_url: 'http://hyatt.com/sochi' } } }),
      // 1.7.0 (c:230-242): the fact checks. GET /facts and /fact_checkings with no query (none in the text; judgement call
      // 55-44); facts' body wrapped in "fact" (c:336-339; judgement call 55-44), description optional and "" or null as
      // the sample shows it (c:574, c:583); a checking's update by PATCH (or PUT) with the flat body of c:379-381.
      req('GET', '/api/v2/facts'),
      req('GET', '/api/v2/facts.json'),
      req('POST', '/api/v2/facts', { body: FACT }),
      req('POST', '/api/v2/facts', { body: { fact: { title: 'best seats', place_id: 3 } } }),
      req('POST', '/api/v2/facts', { body: { fact: { title: 'best seats', description: null, place_id: 3 } } }),
      req('PATCH', '/api/v2/facts/2', { body: FACT }),
      req('PUT', '/api/v2/facts/2.json', { body: FACT }),
      req('DELETE', '/api/v2/facts/2'),
      req('GET', '/api/v2/facts/2'),
      req('GET', '/api/v2/fact_checkings'),
      req('GET', '/api/v2/fact_checkings/11.json'),
      req('PATCH', '/api/v2/fact_checkings/12', { body: { status: 'approved' } }),
      req('PATCH', '/api/v2/fact_checkings/12', { body: { status: 'rejected', comment: 'We have no desserts.' } }),
      req('PUT', '/api/v2/fact_checkings/12', { body: { status: 'rejected' } }),
      // 1.8.1 (c:226, c:244, c:355-356): the two lists, and a question created with its language and a time of day.
      req('GET', '/api/v2/languages'),
      req('GET', '/api/v2/dayphases.json'),
      req('POST', '/api/v2/questions', { body: NEW_QUESTION_AT }),
      req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, language_id: 2 } } }),
      // 2.0.0 (since 1.9.0, c:295-320): page / per_page, optional, on the eight routes the section lists (c:297-304);
      // the example of c:320 as written.
      req('GET', '/api/v2/questions?page=2&per_page=20'),
      req('GET', '/api/v2/offerings?per_page=100'),
      req('GET', '/api/v2/responses?question_id=5&page=1'),
      req('GET', '/api/v2/analytics_data.json?place_id=1&question_id=2&llm_id=3&page=1&per_page=50'),
      req('GET', '/api/v2/suggested_offerings?place_id=4&page=3'),
      req('GET', '/api/v2/web_offerings?place_id=4&per_page=10'),
      req('GET', '/api/v2/fact_checkings?page=0'), // below 1: the text replaces it by the default (c:312); still one integer
      req('GET', contract.pagination.example.quote.replace(/^Пример: GET /, '')), // c:320
    ];
    for (const r of ok) assert.deepEqual(checkRequest(r).problems, [], describeRequest(r));
    // None of them names a param the contract does not: page / per_page on a listed route are documented.
    assert.deepEqual(ok.filter((r) => checkRequest(r).undocumented.length).map(describeRequest), []);
  });

  test('every rule catches its violation', () => {
    const cases = [
      ['prefix', req('GET', '/favicon.ico', { auth: null, type: 'Other' })],
      ['prefix', req('GET', '/users/sign_in', { auth: null, type: 'Document' })], // the link may be shown, not requested by the app
      // 2.0.0: line 24 names /api/v2/ (until 1.8.1 its line 15 said "/api/ai-connect/v1/", a typo); the old paths are
      // outside the allowed prefixes now: the typo, the 1.x API and the 1.x frontend folder.
      ['prefix', req('GET', '/api/ai-connect/v1/places')],
      ['prefix', req('GET', '/api/air/v1/places')],
      ['prefix', req('GET', '/ai-connect/analytics', { auth: null, type: 'Document' })],
      ['prefix', req('GET', '/admin', { auth: null, type: 'Document' })], // the prefix is "/admin/"
      ['prefix', req('GET', 'https://cdn.example.com/lib.js', { auth: null, type: 'Script' })],
      ['prefix', req('POST', '/users/sign_out', { body: '_method=delete', contentType: FORM, auth: null, type: 'Fetch' })], // a script call, not the native form
      ['route', req('GET', '/api/v2/features')], // gone in 1.1.0
      ['route', req('GET', '/api/v2/places/12/runs')], // gone in 1.1.0
      ['body', req('POST', '/api/v2/questions', { body: {} })], // 1.3.0: a route now, but the body is {"question": {...}}
      ['body', req('POST', '/api/v2/questions', { body: { question: { text: 'Is it quiet?', active: true, language_id: 1 } } })], // offering_id required
      ['body', req('POST', '/api/v2/questions', { body: { question: { text: '  ', offering_id: 1, active: true, language_id: 1 } } })], // blank text
      ['body', req('POST', '/api/v2/questions', { body: { question: { text: 'Is it quiet?', offering_id: '1', active: true, language_id: 1 } } })], // a string id
      // 1.5.0 c:354 (since 1.3.1): active is a boolean column (c:146); owner's decisions of 29 Oct 2026: true on create, never on update.
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...QUESTION.question, language_id: 1 } } })], // create without active
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, active: false } } })],
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, active: 'true' } } })], // not a boolean
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, active: null } } })],
      // 1.8.1 (c:355-356): language_id required on create (the column is null: false, c:152), one integer id; dayphase_id
      // optional, one integer id when sent (never null: "Any time" leaves it out).
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...QUESTION.question, active: true } } })], // the 1.7.1 body: no language_id
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, language_id: null } } })],
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, language_id: '1' } } })],
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, language_id: 'english' } } })], // the code, not the id
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, language: 1 } } })], // not the param's name
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, dayphase_id: null } } })],
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, dayphase_id: 'Morning' } } })],
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, wdays: [5, 7] } } })], // shown in replies, not a param
      // An update never sends them (owner's decision of 4 Dec 2026; the backend's answer 141, 5 Dec 2026).
      ['body', req('PATCH', '/api/v2/questions/7', { body: { question: { ...QUESTION.question, language_id: 1 } } })],
      ['body', req('PUT', '/api/v2/questions/7', { body: { question: { ...QUESTION.question, dayphase_id: 2 } } })],
      ['body', req('PATCH', '/api/v2/questions/7', { body: { question: { ...QUESTION.question, dayphase_id: null } } })],
      // 1.8.1: the two lists are index only (c:226, c:244).
      ['route', req('GET', '/api/v2/languages/1')],
      ['route', req('POST', '/api/v2/dayphases', { body: { dayphase: { title: 'Night' } } })],
      ['body', req('POST', '/api/v2/questions', { body: { question: { ...NEW_QUESTION.question, user_id: 4 } } })], // not a param
      ['body', req('PATCH', '/api/v2/questions/7', { body: NEW_QUESTION })], // active on update
      ['body', req('PATCH', '/api/v2/questions/7', { body: { question: { ...QUESTION.question, active: false } } })],
      ['body', req('PUT', '/api/v2/questions/7', { body: NEW_QUESTION })],
      ['body', req('PATCH', '/api/v2/questions/7', { body: { question: { text: 'Is it quiet?' } } })], // update needs both too
      ['body', req('DELETE', '/api/v2/questions/7', { body: QUESTION })],
      ['id', req('PATCH', '/api/v2/questions/undefined', { body: QUESTION })],
      ['id', req('DELETE', '/api/v2/questions/null')],
      ['route', req('POST', '/api/v2/suggested_offerings', { body: {} })], // index only
      ['route', req('GET', '/api/v2/suggested_offerings/1')],
      ['route', req('PATCH', '/api/v2/suggested_offerings/1', { body: {} })], // no way to link or dismiss one (backend question 39)
      ['route', req('DELETE', '/api/v2/llms/1')],
      ['route', req('GET', '/api/v2/places.xml')],
      ['query', req('GET', '/api/v2/analytics_data.json?place_id=1&question_id=1')],
      ['query', req('GET', '/api/v2/analytics_data.json?place_id=one&question_id=1&llm_id=1')],
      ['query', req('GET', '/api/v2/analytics_data.json?place_id=&question_id=1&llm_id=1')],
      ['query', req('GET', '/api/v2/analytics_data.json?place_id=1&place_id=2&question_id=1&llm_id=1')],
      ['id', req('GET', '/api/v2/analytics_data/undefined.json')],
      ['id', req('DELETE', '/api/v2/offerings/1e+21')],
      ['id', req('PATCH', '/api/v2/offerings/null', { body: OFFERING })],
      ['body', req('POST', '/api/v2/offerings', { body: { offering: { title: 'Sea view' } } })],
      ['body', req('POST', '/api/v2/offerings', { body: { offering: { title: '   ', place_id: 1 } } })],
      ['body', req('POST', '/api/v2/offerings', { body: { offering: { title: 'Sea view', place_id: '1' } } })],
      ['body', req('POST', '/api/v2/offerings', { body: { title: 'Sea view', place_id: 1 } })],
      ['body', req('POST', '/api/v2/offerings', { body: { offering: { title: 'Sea view', place_id: 1, feature_id: 7 } } })],
      ['body', req('PATCH', '/api/v2/offerings/1', { body: { offering: { title: 'Renamed' } } })],
      ['body', req('POST', '/api/v2/places', { body: { place: { title: 'X' } } })],
      ['body', req('POST', '/api/v2/places', { body: { place: { title: 'X', category_id: '1' } } })], // a string, not an integer
      ['body', req('POST', '/api/v2/places', { body: { place: { title: 'X', category_id: null } } })],
      ['body', req('POST', '/api/v2/places', { body: { place: { title: 'X', notes: '' } } })], // category_id missing
      ['body', req('POST', '/api/v2/places', { body: { place: { title: 'X', category: 'hotel', notes: '' } } })], // the 1.1.0 body
      ['body', req('POST', '/api/v2/places', { body: { place: { title: 'X', category_id: 1, category: 'hotel' } } })], // extra key
      ['body', req('POST', '/api/v2/places', { body: 'place[title]=X&place[category_id]=1', contentType: FORM })],
      ['route', req('GET', '/api/v2/categories/1')], // index only
      ['route', req('POST', '/api/v2/categories', { body: { category: { title: 'X' } } })],
      ['body', req('POST', '/api/v2/places')],
      ['body', req('DELETE', '/api/v2/offerings/1', { body: OFFERING })],
      ['auth', req('GET', '/api/v2/places', { auth: null })],
      ['auth', req('GET', '/api/v2/places', { auth: 'Token abc' })],
      ['auth', req('GET', '/api/v2/places', { auth: `Bearer ${makeJwt(2)}` })], // not the JWT of the sign-in link
      ['auth', req('GET', '/api/v2/places', { token: null })], // no usable JWT, yet an API call
      ['signout', req('POST', '/users/sign_out', { body: '_method=put', contentType: FORM, auth: null, type: 'Document' })],
      ['signout', req('POST', '/users/sign_out', { body: '_method=delete&user_id=4', contentType: FORM, auth: null, type: 'Document' })],
      ['signout', req('POST', '/users/sign_out', { body: { _method: 'delete' }, auth: null, type: 'Document' })],
      // 1.5.0: the new routes (c:279-292).
      ['route', req('GET', '/api/v2/responses/88')], // no show
      ['route', req('GET', '/api/v2/responses/why_because')], // POST only
      ['route', req('GET', '/api/v2/responses/88/continue_chat')],
      ['route', req('POST', '/api/v2/responses', { body: CHAT })], // index only
      ['route', req('POST', '/api/v2/responses/88/why_because', { body: { question_id: 5 } })], // why_because takes no :id
      ['route', req('GET', '/api/v2/summaries/2')],
      ['route', req('PATCH', '/api/v2/summaries/2', { body: { question_id: 5 } })],
      ['route', req('POST', '/api/v2/tags', { body: { tag: { title: 'long' } } })], // index only
      ['route', req('GET', '/api/v2/web_offerings/1')],
      ['route', req('PATCH', '/api/v2/web_offerings/1', { body: {} })],
      // 1.6.0: the new routes (c:228, c:257, c:259, c:282-283): index only, POST only, no :id.
      ['route', req('POST', '/api/v2/points', { body: {} })],
      ['route', req('GET', '/api/v2/points/1')],
      ['route', req('GET', '/api/v2/districts/1')],
      ['route', req('GET', '/api/v2/point_categories/2')],
      ['route', req('GET', '/api/v2/responses/existing_offering')], // POST only
      ['route', req('POST', '/api/v2/responses/88/weighted_offering', { body: { offering_id: 42, llm_id: 1 } })], // no :id
      ['route', req('POST', '/api/v2/offerings/42/existing_offering', { body: { offering_id: 42 } })],
      // A non-integer :id on continue_chat (c:280).
      ['id', req('POST', '/api/v2/responses/undefined/continue_chat', { body: CHAT })],
      ['id', req('POST', '/api/v2/responses/abc/continue_chat', { body: CHAT })],
      ['id', req('POST', '/api/v2/responses/1e+21/continue_chat', { body: CHAT })],
      ['id', req('POST', '/api/v2/responses/-1/continue_chat', { body: CHAT })],
      // The route-headed params (c:358-376), read flat for now (backend question 87): a wrapped body, a blank or missing
      // message, a string or null question_id, a key that is not a param, a form body, a GET with a body.
      ['body', req('POST', '/api/v2/responses/88/continue_chat', { body: { response: CHAT } })], // wrapped
      ['body', req('POST', '/api/v2/responses/88/continue_chat', { body: { message: '   ' } })], // blank
      ['body', req('POST', '/api/v2/responses/88/continue_chat', { body: { message: '' } })],
      ['body', req('POST', '/api/v2/responses/88/continue_chat', { body: { message: 5 } })],
      ['body', req('POST', '/api/v2/responses/88/continue_chat', { body: {} })],
      ['body', req('POST', '/api/v2/responses/88/continue_chat')], // no body
      ['body', req('POST', '/api/v2/responses/88/continue_chat', { body: { ...CHAT, llm_id: 1 } })], // not a param
      ['body', req('POST', '/api/v2/responses/88/continue_chat', { body: 'message=hi', contentType: FORM })],
      ['body', req('POST', '/api/v2/responses/why_because', { body: { question_id: '5' } })], // a string id
      ['body', req('POST', '/api/v2/responses/why_because', { body: { question_id: null } })],
      ['body', req('POST', '/api/v2/responses/why_because', { body: {} })],
      ['body', req('POST', '/api/v2/responses/why_because', { body: { response: { question_id: 5 } } })], // wrapped
      ['body', req('POST', '/api/v2/summaries', { body: { question_id: '5' } })],
      ['body', req('POST', '/api/v2/summaries', { body: { summary: { question_id: 5 } } })], // wrapped
      ['body', req('POST', '/api/v2/summaries', { body: { question_id: 5, from: '2026-11-01T00:00:00Z' } })], // from/to are columns (c:194-195), not params
      ['body', req('POST', '/api/v2/summaries')],
      ['body', req('GET', '/api/v2/tags', { body: { x: 1 } })],
      // 1.6.0 (c:366-373): existing_offering takes {offering_id}, weighted_offering {offering_id, llm_id},
      // both required, integers, flat (backend's answer 87: like the other POSTs).
      ['body', req('POST', '/api/v2/responses/existing_offering', { body: {} })],
      ['body', req('POST', '/api/v2/responses/existing_offering')],
      ['body', req('POST', '/api/v2/responses/existing_offering', { body: { offering_id: '42' } })], // a string id
      ['body', req('POST', '/api/v2/responses/existing_offering', { body: { offering: { offering_id: 42 } } })], // wrapped
      ['body', req('POST', '/api/v2/responses/existing_offering', { body: { offering_id: 42, llm_id: 1 } })], // not its param
      ['body', req('POST', '/api/v2/responses/weighted_offering', { body: { offering_id: 42 } })], // llm_id required
      ['body', req('POST', '/api/v2/responses/weighted_offering', { body: { llm_id: 1 } })],
      ['body', req('POST', '/api/v2/responses/weighted_offering', { body: { offering_id: 42, llm_id: null } })],
      ['body', req('POST', '/api/v2/responses/weighted_offering', { body: { offering_id: 42, llm_id: [1, 2] } })], // one assistant
      ['body', req('POST', '/api/v2/responses/weighted_offering', { body: 'offering_id=42&llm_id=1', contentType: FORM })],
      // 1.7.0 (c:230-242, c:336-339, c:379-381): no POST for a checking (the block's header says POST, the table has PATCH and
      // PUT); status one of the two values the line names, required; facts wrapped in "fact", title and place_id required.
      ['route', req('POST', '/api/v2/fact_checkings/12', { body: { status: 'approved' } })],
      ['route', req('POST', '/api/v2/fact_checkings', { body: { status: 'approved' } })],
      ['route', req('DELETE', '/api/v2/fact_checkings/12')],
      ['body', req('PATCH', '/api/v2/fact_checkings/12', { body: { status: 'received' } })], // shown in the sample, never sent
      ['body', req('PATCH', '/api/v2/fact_checkings/12', { body: { status: 'Approved' } })],
      ['body', req('PATCH', '/api/v2/fact_checkings/12', { body: { comment: 'no status' } })],
      ['body', req('PATCH', '/api/v2/fact_checkings/12', { body: { fact_checking: { status: 'approved' } } })], // wrapped
      ['body', req('PATCH', '/api/v2/fact_checkings/12', { body: { status: 'rejected', comment: null } })], // a comment is text when sent
      ['body', req('PATCH', '/api/v2/fact_checkings/12', { body: { status: 'approved', user_id: 27 } })], // not a param
      ['body', req('PATCH', '/api/v2/fact_checkings/12')],
      ['id', req('PATCH', '/api/v2/fact_checkings/undefined', { body: { status: 'approved' } })],
      ['body', req('POST', '/api/v2/facts', { body: FACT.fact })], // flat
      ['body', req('POST', '/api/v2/facts', { body: { facts: FACT.fact } })], // the block's plural name
      ['body', req('POST', '/api/v2/facts', { body: { fact: { description: 'x', place_id: 3 } } })], // title required
      ['body', req('POST', '/api/v2/facts', { body: { fact: { title: '   ', place_id: 3 } } })], // blank title
      ['body', req('POST', '/api/v2/facts', { body: { fact: { title: 'best seats' } } })], // place_id required
      ['body', req('PATCH', '/api/v2/facts/2', { body: { fact: { ...FACT.fact, place_id: '3' } } })], // a string id
      ['body', req('PATCH', '/api/v2/facts/2', { body: { fact: { ...FACT.fact, user_id: 27 } } })], // not a param
      ['body', req('DELETE', '/api/v2/facts/2', { body: FACT })],
      ['id', req('DELETE', '/api/v2/facts/abc')],
      // 1.6.0 (c:722): GET /responses takes one of question_id or offering_id, an integer, once.
      ['query', req('GET', '/api/v2/responses?offering_id=abc')],
      ['query', req('GET', '/api/v2/responses?offering_id=1&offering_id=2')],
      ['query', req('GET', '/api/v2/responses?question_id=5&offering_id=42')], // both: build 55-41's judgement call
      // place's :website_url (c:349): no column, so only the sample's type (c:715); clearing it is backend question 97.
      ['body', req('POST', '/api/v2/places', { body: { place: { ...PLACE.place, website_url: null } } })],
      ['body', req('POST', '/api/v2/places', { body: { place: { ...PLACE.place, website_url: 7 } } })],
      ['body', req('POST', '/api/v2/places', { body: { place: { ...PLACE.place, website: 'https://hyatt.com' } } })], // not the param's name
      // Owner's decision of 11 Nov 2026, evening (decision 82 per the backend's answer 97): the scheme is required (the
      // form adds https://), never blank (no Remove); a place update sends only website_url (never the title, the
      // category or notes). Answer 97 makes only the title and the category optional on update, nothing else.
      ['body', req('POST', '/api/v2/places', { body: { place: { ...PLACE.place, website_url: 'hyatt.com' } } })], // no scheme
      ['body', req('POST', '/api/v2/places', { body: { place: { ...PLACE.place, website_url: 'javascript:alert(1)' } } })],
      ['body', req('POST', '/api/v2/places', { body: { place: { ...PLACE.place, website_url: '' } } })],
      ['body', req('POST', '/api/v2/places', { body: { place: { category_id: 1, notes: '', website_url: 'https://hyatt.com' } } })], // a create still needs the title
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: { ...PLACE.place, website_url: 'https://hyatt.com' } } })], // the title, the category, notes
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: { title: 'Hyatt Regency Sochi', category_id: 1, website_url: 'https://hyatt.com' } } })],
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: { notes: '', website_url: 'https://hyatt.com' } } })],
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: {} } })],
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: { website_url: '' } } })], // no Remove
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: { website_url: null } } })],
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: { website_url: 'hyatt.com' } } })], // no scheme
      ['body', req('PATCH', '/api/v2/places/1', { body: { place: { website_url: 'https://' } } })],
      ['body', req('PATCH', '/api/v2/places/1', { body: { website_url: 'https://hyatt.com' } })], // the place params are wrapped (c:345), not flat
      ['body', req('PUT', '/api/v2/places/1', { body: { place: { title: 'X', category_id: 1, website_url: 'https://hyatt.com' } } })],
      // A sample-only query param (owner question 75), if sent, is still one integer as shown.
      ['query', req('GET', '/api/v2/web_offerings?place_id=4.0')],
      ['query', req('GET', '/api/v2/web_offerings?place_id=4&place_id=5')],
      // responses' ?question_id (c:720) is sent, always, since build 55-37 P8 (owner's decision 75 with the backend's
      // answer 85); 1.6.0 (c:722): it or ?offering_id, one of them. Neither, blank, not one integer, or given twice.
      ['query', req('GET', '/api/v2/responses')],
      ['query', req('GET', '/api/v2/responses?question_id=')],
      ['query', req('GET', '/api/v2/responses?question_id=five')],
      ['query', req('GET', '/api/v2/responses?question_id=5&question_id=6')],
      // summaries' ?question_id (c:377, c:1036) is sent, always, since build 55-37 P7 (owner's decision 75 with the
      // backend's answer 85): left out, blank or not one integer.
      ['query', req('GET', '/api/v2/summaries')],
      ['query', req('GET', '/api/v2/summaries?question_id=')],
      ['query', req('GET', '/api/v2/summaries?question_id=%3C5%3E')], // the placeholder of c:377, not a value
      // suggested_offerings' ?place_id (c:902) is required, strictly (backend's answer to question 85, 11 Nov 2026):
      // left out, blank, not an integer, given twice, or under another name.
      ['query', req('GET', '/api/v2/suggested_offerings')],
      ['query', req('GET', '/api/v2/suggested_offerings.json')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=abc')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=null')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=undefined')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=4.0')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=-1')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=1e%2B21')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=12&place_id=13')],
      ['query', req('GET', '/api/v2/suggested_offerings?place_id=12&place_id=12')],
      ['query', req('GET', '/api/v2/suggested_offerings?air_place_id=12')], // its 1.x name: under 2.0.0 another name
      // 2.0.0 (c:305-307): page / per_page, when sent on a listed route, are one integer each.
      ['query', req('GET', '/api/v2/questions?page=two')],
      ['query', req('GET', '/api/v2/questions?page=1&page=2')],
      ['query', req('GET', '/api/v2/offerings?per_page=')],
      ['query', req('GET', '/api/v2/facts?per_page=-1')],
      ['query', req('GET', '/api/v2/responses?question_id=5&per_page=1.5')],
    ];
    for (const [rule, r] of cases) {
      assert.ok(ruleSet(r).includes(rule), `"${rule}" expected for ${describeRequest(r)}; got ${JSON.stringify(checkRequest(r).problems)}`);
    }
  });

  test('a redirect hop counts as a request unless the browser aborted it before sending (fetch redirect: manual)', () => {
    const hop = (extra) => ({ ...req('GET', '/users/sign_in', { auth: null }), redirectedFrom: `${ORIGIN}/api/v2/places`, ...extra });
    const aborted = hop({ failed: { canceled: true, errorText: 'net::ERR_ABORTED' }, responded: false });
    assert.equal(checkRequest(aborted).kind, 'unsent');
    assert.deepEqual(checkRequest(aborted).problems, []);
    assert.deepEqual(ruleSet(hop({ failed: null, responded: true })), ['prefix'], 'a followed redirect leaves the prefixes');
    assert.deepEqual(ruleSet(hop({ failed: { canceled: true }, responded: true })), ['prefix'], 'answered, then cancelled: it was sent');
    assert.deepEqual(ruleSet({ ...req('GET', '/users/sign_in', { auth: null }), failed: { canceled: true } }), ['prefix'],
      'a cancelled request that is not a redirect hop was still sent');
  });

  test('query params the contract does not name are reported apart from the hard rules', () => {
    const r = checkRequest(req('GET', '/api/v2/offerings?place_id=12'));
    assert.equal(r.route.action, 'offerings#index');
    assert.deepEqual(r.problems, []);
    assert.deepEqual(r.undocumented, ['place_id']);
    assert.deepEqual(checkRequest(req('GET', '/api/v2/analytics_data.json?place_id=1&question_id=1&llm_id=1&x=1')).undocumented, ['x']);
    // 2.0.0: page / per_page are documented only on the eight routes the pagination section lists (c:297-304).
    for (const path of ['/api/v2/places?page=2', '/api/v2/llms?per_page=5', '/api/v2/languages?page=1', '/api/v2/points?page=1&per_page=2']) {
      const x = checkRequest(req('GET', path));
      assert.deepEqual([x.problems, x.undocumented.length > 0], [[], true], path);
    }
    assert.deepEqual(checkRequest(req('GET', '/api/v2/questions?page=1&per_page=2&sort=id')).undocumented, ['sort']);
    assert.deepEqual(checkRequest(req('GET', '/api/v2/questions?page=x')).problems.map((p) => p.msg), ['questions#index: page="x" is not an integer (line 306)']);
  });

  test('1.5.0: a query param the text shows only with a sample (owner question 75) is reported as "sampleOnly" when sent and "missingShown" when left out, never as a hard problem; on any other route the same name is undocumented (since build 55-39 none is left: web_offerings\' ?place_id is a confirmed one)', () => {
    const soft = (u) => {
      const r = checkRequest(req('GET', u));
      return { problems: r.problems, undocumented: r.undocumented, sampleOnly: r.sampleOnly, missingShown: r.missingShown };
    };
    // Build 55-39 ("From your website", behind its gate; owner's decision 75 with the backend's answer 85): sent it is
    // documented, left out a hard problem, another name undocumented.
    assert.deepEqual(soft('/api/v2/web_offerings?place_id=4'), { problems: [], undocumented: [], sampleOnly: [], missingShown: [] });
    const webSource = 'shown on line 1078; required by the answer to backend question 85, 11 Nov 2026';
    assert.deepEqual(soft('/api/v2/web_offerings').problems.map((p) => p.msg), [`web_offerings#index: required query param place_id is missing (${webSource})`]);
    assert.deepEqual(soft('/api/v2/web_offerings?place_id=abc').problems.map((p) => p.msg), [`web_offerings#index: place_id="abc" is not an integer (${webSource})`]);
    const q5 = soft('/api/v2/web_offerings?question_id=5');
    assert.deepEqual([q5.problems.map((p) => p.rule), q5.undocumented, q5.sampleOnly, q5.missingShown], [['query'], ['question_id'], [], []]);
    assert.deepEqual(soft('/api/v2/responses?question_id=5&llm_id=1').undocumented, ['llm_id']);
    assert.deepEqual(soft('/api/v2/tags?question_id=5').undocumented, ['question_id']);
    assert.deepEqual(soft('/api/v2/offerings?place_id=12'), { problems: [], undocumented: ['place_id'], sampleOnly: [], missingShown: [] });
    assert.deepEqual(soft('/api/v2/places'), { problems: [], undocumented: [], sampleOnly: [], missingShown: [] });
    // suggested_offerings' place_id is no longer one of them (backend's answer to question 85, 11 Nov 2026): sent, it
    // is documented, so it is neither sample-only nor undocumented.
    assert.deepEqual(soft('/api/v2/suggested_offerings?place_id=4'), { problems: [], undocumented: [], sampleOnly: [], missingShown: [] });
    assert.deepEqual(soft('/api/v2/suggested_offerings?place_id=4&question_id=5').undocumented, ['question_id']);
    // summaries' question_id is no longer one of them either (build 55-37 P7: sent since owner's decision 75 and
    // the backend's answer 85): sent it is documented, left out it is a hard problem (the next test).
    assert.deepEqual(soft('/api/v2/summaries?question_id=5'), { problems: [], undocumented: [], sampleOnly: [], missingShown: [] });
    // Nor responses' question_id (build 55-37 P8, the same way), nor its offering_id (1.6.0, documented by c:722).
    assert.deepEqual(soft('/api/v2/responses?question_id=5'), { problems: [], undocumented: [], sampleOnly: [], missingShown: [] });
    assert.deepEqual(soft('/api/v2/responses?offering_id=42'), { problems: [], undocumented: [], sampleOnly: [], missingShown: [] });
    // web_offerings' was the last sample-only param (build 55-39) until 2.0.0: the pagination example (c:320, "Пример:
    // GET /api/v2/facts?place_id=42&page=2&per_page=20") shows GET /facts?place_id=42, and the params section has nothing
    // for /facts. The fixture marks it "illustration" (lead's decision for 2.0.0: line 320 illustrates pagination, it is
    // not a sample address, so owner's decision 75 does not ask for it; open question to the backend): sent it is
    // "sampleOnly", left out it is NOT "missingShown"; never a hard problem; page / per_page there are documented.
    assert.deepEqual(contract.routes.filter((r) => sampleOnlySpec(r)).map((r) => [routeKey(r), querySpec(r), confirmedSpec(r)]), [['GET facts#index', null, null]]);
    // The one field so marked: every other sample-only param left out is still "missingShown".
    assert.deepEqual(Object.entries(contract.sampleOnly).filter(([k]) => !k.startsWith('$'))
      .flatMap(([action, spec]) => Object.entries(spec.fields).filter(([, f]) => f.illustration).map(([name]) => `${action} ?${name}`)), ['facts#index ?place_id']);
    assert.equal(contract.sampleOnly['facts#index'].fields.place_id.shownBy.map((x) => `${x.kind} ${x.line}`).join(), 'paginationExample 320');
    assert.deepEqual(soft('/api/v2/facts'), { problems: [], undocumented: [], sampleOnly: [], missingShown: [] });
    // The same field without the mark is reported when left out (the rule stays strict for a sample address).
    const field = contract.sampleOnly['facts#index'].fields.place_id;
    delete field.illustration;
    try {
      assert.deepEqual(soft('/api/v2/facts'), { problems: [], undocumented: [], sampleOnly: [], missingShown: ['place_id'] });
    } finally {
      field.illustration = true;
    }
    assert.deepEqual(soft('/api/v2/facts?place_id=42&page=2&per_page=20'), { problems: [], undocumented: [], sampleOnly: ['place_id'], missingShown: [] });
    assert.deepEqual(soft('/api/v2/facts?place_id=abc').problems.map((p) => p.msg), ['facts#index: place_id="abc" is not an integer (shown as one on line 320)']);
    assert.deepEqual(soft('/api/v2/fact_checkings?place_id=42').undocumented, ['place_id'], 'shown for GET /facts only');
  });

  // Build 55-37 P8 (owner's decision 80, 11 Nov 2026): GET /responses asks for one question, as c:720 shows it; owner's
  // decision 75 (answered as recommended by the backend's answer to question 85, 11 Nov 2026) sends it, always. 1.6.0
  // (c:721-722): or for one offering's existing_offering / weighted_offering answers; exactly one of the two.
  test('build 55-37 P8 (owner\'s decision 75 with the backend\'s answer 85) and 1.6.0 (c:722): GET /responses with neither ?question_id nor ?offering_id, with both, or with a value that is not one integer, is a hard "query" problem that names its line; continue_chat takes no query', () => {
    const query = (u) => checkRequest(req('GET', u)).problems.filter((p) => p.rule === 'query').map((p) => p.msg);
    const source = 'shown on line 720; documented by the answer to backend question 85, 11 Nov 2026';
    const offeringSource = 'shown on line 721; documented by line 722';
    const neither = 'responses#index: one of question_id or offering_id is required (line 722)';
    assert.deepEqual(query('/api/v2/responses'), [neither]);
    assert.deepEqual(query('/api/v2/responses.json'), [neither]);
    assert.deepEqual(query('/api/v2/responses?question_id=five'), [`responses#index: question_id="five" is not an integer (${source})`]);
    assert.deepEqual(query('/api/v2/responses?offering_id=five'), [`responses#index: offering_id="five" is not an integer (${offeringSource})`]);
    assert.deepEqual(query('/api/v2/responses?question_id=1&question_id=2'), ['responses#index: question_id is given 2 times']);
    assert.deepEqual(query('/api/v2/responses?question_id=5&offering_id=42'),
      ['responses#index: question_id and offering_id are given together; the text asks for one of them (line 722)']);
    const r = checkRequest(req('GET', '/api/v2/responses'));
    assert.deepEqual([r.problems.map((p) => p.rule), r.undocumented, r.sampleOnly, r.missingShown], [['query'], [], [], []]);
    assert.deepEqual(query('/api/v2/responses?question_id=5'), []);
    assert.deepEqual(query('/api/v2/responses?offering_id=42'), []);
    assert.deepEqual(checkRequest(req('GET', '/api/v2/responses?question_id=5&llm_id=1')).undocumented, ['llm_id']);
    // The POST takes no query: the response it continues is in the path, the message in the flat body (backend 87).
    assert.deepEqual(checkRequest(req('POST', '/api/v2/responses/97/continue_chat', { body: { message: 'Да я один в горы' } })).problems, []);
    assert.deepEqual(checkRequest(req('POST', '/api/v2/responses/97/continue_chat?question_id=5', { body: { message: 'x' } })).undocumented, ['question_id']);
  });

  // Build 55-37 P7 (owner's decision 79, 12 Nov 2026): GET /summaries asks for one question, as c:377 and c:1036 show it;
  // owner's decision 75 (answered as recommended by the backend's answer to question 85, 11 Nov 2026) sends it, always.
  test('build 55-37 P7 (owner\'s decision 75 with the backend\'s answer 85): GET /summaries without ?question_id, or with a value that is not one integer, is a hard "query" problem that names lines 377 and 1036 and the answer', () => {
    const query = (u) => checkRequest(req('GET', u)).problems.filter((p) => p.rule === 'query').map((p) => p.msg);
    const source = 'shown on lines 377, 1036; required by the answer to backend question 85, 11 Nov 2026';
    assert.deepEqual(query('/api/v2/summaries'), [`summaries#index: required query param question_id is missing (${source})`]);
    assert.deepEqual(query('/api/v2/summaries.json'), [`summaries#index: required query param question_id is missing (${source})`]);
    assert.deepEqual(query('/api/v2/summaries?question_id=%3C5%3E'), [`summaries#index: question_id="<5>" is not an integer (${source})`], 'c:377\'s placeholder is not a value');
    assert.deepEqual(query('/api/v2/summaries?question_id=1&question_id=2'), ['summaries#index: question_id is given 2 times']);
    const r = checkRequest(req('GET', '/api/v2/summaries'));
    assert.deepEqual([r.problems.map((p) => p.rule), r.undocumented, r.sampleOnly, r.missingShown], [['query'], [], [], []]);
    assert.deepEqual(query('/api/v2/summaries?question_id=5'), []);
    assert.deepEqual(checkRequest(req('GET', '/api/v2/summaries?question_id=5&place_id=1')).undocumented, ['place_id']);
    // The POST takes no query: its id goes in the flat body (backend 87).
    assert.deepEqual(checkRequest(req('POST', '/api/v2/summaries', { body: { question_id: 5 } })).problems, []);
  });

  test('backend\'s answer to question 85 (11 Nov 2026): GET /suggested_offerings without ?place_id, or with a value that is not one integer, is a hard "query" problem that names line 902 and the answer', () => {
    const query = (u) => checkRequest(req('GET', u)).problems.filter((p) => p.rule === 'query').map((p) => p.msg);
    assert.deepEqual(query('/api/v2/suggested_offerings'),
      ['suggested_offerings#index: required query param place_id is missing (shown on line 902; required by the answer to backend question 85, 11 Nov 2026)']);
    assert.deepEqual(query('/api/v2/suggested_offerings?place_id=abc'),
      ['suggested_offerings#index: place_id="abc" is not an integer (shown on line 902; required by the answer to backend question 85, 11 Nov 2026)']);
    assert.deepEqual(query('/api/v2/suggested_offerings?place_id=1&place_id=2'), ['suggested_offerings#index: place_id is given 2 times']);
    assert.deepEqual(query('/api/v2/suggested_offerings?place_id=1&place_id=x'),
      ['suggested_offerings#index: place_id is given 2 times', 'suggested_offerings#index: place_id="x" is not an integer (shown on line 902; required by the answer to backend question 85, 11 Nov 2026)']);
    assert.equal(query('/api/v2/suggested_offerings?place_id=').length, 1, 'blank: not an integer');
    // A missing one is not "missingShown" any more (that is the sample-only ones'), and nothing else is reported.
    const r = checkRequest(req('GET', '/api/v2/suggested_offerings'));
    assert.deepEqual([r.problems.map((p) => p.rule), r.undocumented, r.sampleOnly, r.missingShown], [['query'], [], [], []]);
    assert.deepEqual(query('/api/v2/suggested_offerings?place_id=12'), []);
    assert.deepEqual(query('/api/v2/suggested_offerings.json?place_id=12'), []);
    // The confirmed ones (summaries' since build 55-37 P7, responses' since P8): the analytics_data params (the params
    // section) are untouched.
    assert.deepEqual(contract.routes.filter((r) => confirmedSpec(r)).map((r) => [routeKey(r), Object.keys(confirmedSpec(r).fields), querySpec(r)]),
      [['GET responses#index', ['question_id', 'offering_id'], null], ['GET suggested_offerings#index', ['place_id'], null], ['GET summaries#index', ['question_id'], null],
        ['GET web_offerings#index', ['place_id'], null]]);
    assert.deepEqual(query('/api/v2/analytics_data.json?place_id=1&question_id=1'),
      ['analytics#index: required query param llm_id is missing (line 334)']);
  });

  test('1.5.0 and 1.6.0: replies of the POSTs headed by a route (c:360, c:364, c:368, c:373, c:377) carry the keys the prose names, typed (response_text nullable, c:168); keys beyond them are reported apart, not failed', () => {
    const route = (action) => contract.routes.find((r) => r.action === action);
    for (const action of ['responses#continue_chat', 'responses#why_because', 'responses#existing_offering', 'responses#weighted_offering']) {
      const r = route(action);
      assert.deepEqual(replyProblems(r, { id: 98, response_text: '# Один в горы' }), [], action);
      assert.deepEqual(replyProblems(r, { response_text: 'x', id: 98 }), [], 'the order is not checked: the prose is not a JSON sample');
      assert.deepEqual(replyProblems(r, { id: 98, response_text: null }), [], 'the column is nullable');
      assert.equal(replyProblems(r, { id: '98', response_text: 'x' }).length, 1, 'a string id');
      assert.equal(replyProblems(r, { id: 98 }).length, 1, 'response_text missing');
      assert.equal(replyProblems(r, { id: 98, response_text: 5 }).length, 1);
      assert.equal(replyProblems(r, [{ id: 98, response_text: 'x' }]).length, 1, 'not an object');
      const record = { id: 98, base_response_id: 88, created_at: '2026-11-10T11:16:22.292Z', request_text: 'x', response_text: 'y' };
      assert.deepEqual([replyProblems(r, record), replyBeyond(r, record)], [[], ['base_response_id', 'created_at', 'request_text']]);
    }
    assert.deepEqual(replyProblems('summaries#create', { id: 3 }), []);
    assert.deepEqual([replyProblems('summaries#create', { id: 3, response_id: null }), replyBeyond('summaries#create', { id: 3, response_id: null })], [[], ['response_id']]);
    assert.equal(replyProblems('summaries#create', {}).length, 1);
    assert.deepEqual(contract.routes.filter((r) => r.reply).map(routeKey), ['POST responses#continue_chat', 'POST responses#why_because',
      'POST responses#existing_offering', 'POST responses#weighted_offering', 'POST summaries#create']);
    assert.deepEqual([replyProblems(route('places#create'), 'anything'), replyBeyond(route('places#create'), { x: 1 })], [[], []], 'no prose reply: nothing to check');
  });

  test('routes resolve in contract order, like Rails', () => {
    const action = (m, u, o) => checkRequest(req(m, u, o)).route?.action;
    assert.equal(action('GET', '/api/v2/offerings/new'), 'offerings#new');
    assert.equal(action('GET', '/api/v2/offerings/7/edit'), 'offerings#edit');
    assert.equal(action('GET', '/api/v2/offerings/7.json'), 'offerings#show');
    assert.equal(action('GET', '/api/v2/places/new.json'), 'places#new');
    assert.equal(action('DELETE', '/api/v2/places/7'), 'places#destroy');
    assert.equal(action('GET', '/api/v2/questions/9'), 'questions#show');
    assert.equal(action('GET', '/api/v2/questions/new'), 'questions#new');
    assert.equal(action('GET', '/api/v2/questions/9/edit'), 'questions#edit');
    assert.equal(action('PATCH', '/api/v2/questions/9', { body: QUESTION }), 'questions#update');
    assert.equal(action('DELETE', '/api/v2/questions/9.json'), 'questions#destroy');
    assert.equal(action('GET', '/api/v2/suggested_offerings.json'), 'suggested_offerings#index');
    // 1.5.0: why_because (c:281) is not an :id of continue_chat (c:280), and the other way round.
    assert.equal(action('POST', '/api/v2/responses/why_because', { body: { question_id: 5 } }), 'responses#why_because');
    assert.equal(action('POST', '/api/v2/responses/7/continue_chat.json', { body: CHAT }), 'responses#continue_chat');
    assert.equal(action('GET', '/api/v2/responses.json'), 'responses#index');
    assert.equal(action('GET', '/api/v2/summaries'), 'summaries#index');
    assert.equal(action('POST', '/api/v2/summaries.json', { body: { question_id: 5 } }), 'summaries#create');
    assert.equal(action('GET', '/api/v2/web_offerings.json'), 'web_offerings#index');
    // 1.6.0: existing_offering and weighted_offering (c:282-283) are their own routes, not an :id of continue_chat.
    assert.equal(action('POST', '/api/v2/responses/existing_offering', { body: { offering_id: 1 } }), 'responses#existing_offering');
    assert.equal(action('POST', '/api/v2/responses/weighted_offering.json', { body: { offering_id: 1, llm_id: 1 } }), 'responses#weighted_offering');
    assert.equal(action('GET', '/api/v2/points.json'), 'points#index');
    assert.equal(action('GET', '/api/v2/districts'), 'districts#index');
    assert.equal(action('GET', '/api/v2/point_categories'), 'point_categories#index');
    // 1.7.0 (c:230-242): /facts/new and /facts/:id/edit before /facts/:id; a checking's PATCH and PUT are one action.
    assert.equal(action('GET', '/api/v2/facts/new'), 'facts#new');
    assert.equal(action('GET', '/api/v2/facts/2/edit'), 'facts#edit');
    assert.equal(action('GET', '/api/v2/facts/2.json'), 'facts#show');
    assert.equal(action('GET', '/api/v2/facts'), 'facts#index');
    assert.equal(action('DELETE', '/api/v2/facts/2'), 'facts#destroy');
    assert.equal(action('GET', '/api/v2/fact_checkings/11'), 'fact_checkings#show');
    assert.equal(action('PUT', '/api/v2/fact_checkings/11', { body: { status: 'approved' } }), 'fact_checkings#update');
    assert.equal(action('PATCH', '/api/v2/fact_checkings/11.json', { body: { status: 'approved' } }), 'fact_checkings#update');
    assert.equal(action('POST', '/api/v2/fact_checkings/11', { body: { status: 'approved' } }), undefined, 'no POST route (c:379 says POST)');
    assert.match(checkRequest(req('POST', '/api/v2/fact_checkings/11', { body: { status: 'approved' } })).problems[0].msg,
      /^no POST route for \/api\/v2\/fact_checkings\/11; the contract has GET\/PATCH\/PUT there/);
    const flat = checkRequest(req('PATCH', '/api/v2/fact_checkings/11', { body: { status: 'received' } })).problems.map((p) => p.msg);
    assert.equal(flat.length, 1);
    assert.match(flat[0], /^PATCH fact_checkings#update: body\.status must be one of \["approved","rejected"\], got "received" \(line 380; flat: not in the text; flat, as the other blocks headed by a route \(judgement call 55-44\)/);
  });

  test('every contract route is reachable with a conforming request', () => {
    for (const r of contract.routes) {
      const spec = r.body ? contract.params[r.body] : null;
      // Every field, active: true included, but no active on questions#update (owner's decisions of 29 Oct 2026). A
      // field typed by a sample (place.website_url, c:715) takes the sample's value (an http(s) address, as the owner's
      // decision of 11 Nov 2026, evening, wants it), and a place update sends only website_url (the same decision, on
      // the backend's answer 97).
      const sampled = (f) => f.typeFrom?.quote.match(/^\s*"[^"]+": "([^"]*)",?$/)?.[1];
      // 1.8.1: nor language_id / dayphase_id on questions#update (owner's decision of 4 Dec 2026, the backend's answer 141).
      const fields = spec ? Object.fromEntries(Object.entries(spec.fields)
        .filter(([k]) => !(r.action === 'questions#update' && ['active', 'language_id', 'dayphase_id'].includes(k)))
        .filter(([k]) => !(r.action === 'places#update' && k !== 'website_url'))
        .map(([k, f]) => [k, f.const ?? sampled(f) ?? (f.type === 'integer' ? 1 : f.type === 'boolean' ? true : 'x')])) : null;
      // 1.5.0: root null = the flat body of a route-headed block (backend's answer to question 87) (c:358-376).
      const body = spec ? (spec.root === null ? fields : { [spec.root]: fields }) : undefined;
      // The documented query params (the params section's and the confirmed ones) and, as the samples show them, the
      // sample-only ones.
      // 1.6.0: of a "oneOf" pair (GET /responses, c:722) only the first, as one form of the sample shows it.
      const oneOf = confirmedSpec(r)?.oneOf?.fields.slice(1) || [];
      // 2.0.0: and page / per_page where the pagination section lists the route.
      const names = [...Object.keys(querySpec(r)?.fields || {}), ...Object.keys(confirmedSpec(r)?.fields || {}), ...Object.keys(sampleOnlySpec(r)?.fields || {}),
        ...Object.keys(paginationSpec(r)?.fields || {})].filter((k) => !oneOf.includes(k));
      const query = names.length ? `?${names.map((k) => `${k}=1`).join('&')}` : '';
      const got = checkRequest(req(r.method, `${r.path.replace('(.:format)', '').replace(':id', '7')}${query}`, { body }));
      assert.equal(got.route && routeKey(got.route), routeKey(r), r.quote);
      assert.deepEqual([got.problems, got.undocumented, got.missingShown], [[], [], []], r.quote);
    }
  });
});

// ------------------------------------------------------------------ the frontend, recorded

const placeIdOnScreen = async (page) => Number((await page.evaluate(() => location.pathname)).match(/^\/admin\/hotels\/(\d+)\/offers$/)[1]);
const chart = (page, sel) => patient(() => waitChart(page, sel));
const dialog = (page) => patient(() => readDialog(page));


e2eSuite('contract 2.0.0: every request the frontend makes (consumer side)', (fresh) => {
  const log = [];
  const businesses = {}; // journey -> the ids of the businesses it opened (GET suggested_offerings may ask for these only)
  const checked = async () => {
    await settleBodies(log);
    return log.map((e) => ({ e, r: checkRequest(e) }));
  };
  const violations = async (rule) => {
    const lines = [];
    for (const { e, r } of await checked()) {
      for (const p of r.problems) if (p.rule === rule) lines.push(`${describeRequest(e)}\n      -> ${p.msg}`);
    }
    return lines.length > 30 ? [...lines.slice(0, 30), `... and ${lines.length - 30} more`] : lines;
  };

  // Fresh mock + page whose requests all land in `log`, tagged with journey / step / expected JWT / app origins.
  async function journey(t, name, opts) {
    const ctx = await fresh(t, opts);
    const tag = { journey: name, step: 'open', token: undefined, origins: new Set([ctx.mock.base]) };
    t.after(recordRequests(ctx.page, log, tag));
    return { ...ctx, tag, step: (s) => { tag.step = s; } };
  }

  test('journey A (company 1, no hotels yet): sign in by link -> new hotel (category) -> offers add -> analytics switches -> popup -> offers rename/untick/add -> second hotel -> hotel select -> reloads -> sign out', {
    timeout: 300000,
  }, async (t) => {
    const { mock, page, tag, step } = await journey(t, 'A');
    const token = makeJwt(1);
    tag.token = token;

    step('sign in by link');
    await page.goto(`${mock.base}${contract.auth.entry.path}?token=${token}`);
    await page.waitForPath('/admin/hotels/new', { timeout: LONG }); // no hotels yet: the start screen sends you here
    await page.waitForText('What are we checking?', { timeout: LONG });
    assert.equal(await page.evaluate(() => location.search), '', 'token removed from the address');
    assert.equal((await airCookie(page))?.value, token, 'the JWT is stored in a cookie (contract line 21)');

    step('new hotel');
    const title1 = uniq('Contract Hotel');
    await pickCategory(page, 'Hotel');
    await page.type('#hotel-title', title1);
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH, { timeout: LONG });
    const id1 = await placeIdOnScreen(page);
    await page.waitForText('Add at least one', { timeout: LONG }); // an empty list shows no counter (V13)

    step('offers: add + save');
    const s1 = offersDriver(page, mock, token, { id: id1 });
    for (const title of ['Dog-friendly', 'Late checkout', 'Spa']) await s1.add(title);
    await s1.save();
    await page.waitForPath(ANALYTICS_PATH, { timeout: LONG });
    let a = await chart(page, { place: id1 });
    assert.deepEqual(a.offerings.map((o) => o.text), ['Dog-friendly', 'Late checkout', 'Spa']);
    const saved = await s1.server(); // read through the mock's API from Node: not part of the page's traffic
    const idOf = (title) => saved.find((o) => o.title === title).id;

    step('analytics: offering, question and AI assistant switches');
    await page.clickText('Late checkout', { within: 'button.switch' });
    const lateQuestions = (await mock.questionsFor(token, idOf('Late checkout'))).filter((q) => q.active);
    a = await chart(page, { place: id1, offering: idOf('Late checkout'), question: lateQuestions[0].id });
    // 1.8.1: the switch also reads its badges ("Language: English"), so its text (.q-text) is the one clicked.
    await page.clickText(lateQuestions[1].text, { within: 'button.switch .q-text' });
    a = await chart(page, { question: lateQuestions[1].id });
    // ТЗ v5 A: the tabs are toggles — Claude joins ChatGPT on one chart (one request), then ChatGPT leaves (none).
    await page.clickText('Claude · claude-opus-5-5', { within: 'button.switch' });
    a = await chart(page, { question: lateQuestions[1].id, llm: '1,2' });
    await page.clickText('ChatGPT · gpt-4o', { within: 'button.switch' });
    a = await chart(page, { question: lateQuestions[1].id, llm: 2 });
    assert.ok(a.hasChart && a.points.length > 0, 'chart drawn');

    step('analytics: point -> answer popup');
    await clickPoint(page, 0);
    const d = await dialog(page);
    assert.match(d.ours, /^Your business was (named [0-9]+(st|nd|rd|th)|named, not ranked|not named)$/);
    assert.ok(d.fullText, 'the full answer is shown at once');
    // Owner's decision 80 (11 Nov 2026; c:279-280, c:358-360, c:720) as reshaped by the design spec (13 Nov 2026,
    // build 55-39 P1): the popup reads the question's follow-ups once when it first opens for it (GET
    // /responses?question_id=, as the sample shows it: owner's decision 75 with the backend's answer 85); a
    // follow-up goes to the answer open (POST /responses/<its id>/continue_chat {"message"}, flat, backend 87), the next
    // one to the newest stored turn, the reply before it (as c:770: 97 continues 96). Send is the composer's button.
    step('analytics: follow-up questions in the popup (decision 80, design spec of 13 Nov 2026)');
    const opened = Number(log.filter((e) => e.journey === 'A' && checkRequest(e).route?.action === 'analytics#show').at(-1).url.match(/analytics_data\/(\d+)/)[1]);
    const chatCalls = (action) => log.filter((e) => e.journey === 'A' && checkRequest(e).route?.action === action);
    await patient(() => page.waitFor(() => document.querySelector('dialog.answer-dialog .chat-composer') && document.querySelector('dialog.answer-dialog .chat-list-note')?.textContent === ''
      && document.querySelector('dialog.answer-dialog .chat-note')?.textContent.endsWith('replies with this answer in mind. Follow-ups don\'t change the chart.'), { message: 'the follow-ups read on opening', timeout: LONG }));
    for (const [n, words] of [[1, 'Is there parking for guests?'], [2, 'And for a van?']]) {
      await page.type('dialog.answer-dialog textarea.chat-field', words);
      await page.click('dialog.answer-dialog .chat-send');
      await patient(() => page.waitFor((k) => document.querySelectorAll('dialog.answer-dialog li.chat-turn:not(.chat-pending)').length === k
        && !document.querySelector('dialog.answer-dialog li.chat-pending'), { message: `follow-up ${n}`, timeout: LONG }, n));
    }
    const replies = await page.evaluate(() => [...document.querySelectorAll('dialog.answer-dialog li.chat-turn:not(.chat-pending)')].map((li) => Number(li.dataset.id)));
    assert.deepEqual(chatCalls('responses#index').map((e) => [e.method, new URL(e.url).search]), [['GET', `?question_id=${lateQuestions[1].id}`]], 'one read, for the answer\'s question');
    assert.deepEqual(chatCalls('responses#continue_chat').map((e) => [new URL(e.url).pathname, e.postData]), [
      [`/api/v2/responses/${opened}/continue_chat`, JSON.stringify({ message: 'Is there parking for guests?' })],
      [`/api/v2/responses/${replies[0]}/continue_chat`, JSON.stringify({ message: 'And for a van?' })],
    ], 'the first to the answer open, the second to the first reply');
    await page.clickText('Close', { within: 'dialog button' });
    await patient(() => dialogGone(page));

    step('offers: rename + untick + add + save');
    await page.clickText('Edit what you offer');
    await page.waitForPath(OFFERS_PATH, { timeout: LONG });
    await page.waitForText('3 selected', { timeout: LONG });
    await s1.rename('Spa', 'Spa and pool');
    await s1.tick('Late checkout'); // untick
    await s1.add('Gym');
    await s1.save();
    await page.waitForPath(ANALYTICS_PATH, { timeout: LONG });
    a = await chart(page, { place: id1 });
    assert.deepEqual(a.offerings.map((o) => o.text), ['Dog-friendly', 'Spa and pool', 'Gym']);
    assert.deepEqual(offeringWrites(page).slice(-3), [`PATCH /offerings/${idOf('Spa')}`, 'POST /offerings', `DELETE /offerings/${idOf('Late checkout')}`]);

    step('start -> add another hotel -> offers -> save');
    await page.clickText('Back to start');
    await page.waitForText('Your businesses', { timeout: LONG });
    await page.clickText('Add another business');
    await page.waitForText('What are we checking?', { timeout: LONG });
    // "Zero" is the mock's hook (any case): this business's answers never name it, so step 4 shows answers with no
    // position and the Insights item "Why am I not in AI answers?" is there (decision 81 revised).
    const title2 = uniq('Second Zero Contract Cafe');
    await pickCategory(page, 'Cafe');
    await page.type('#hotel-title', title2);
    // Owner's decision 82 (11 Nov 2026): a website typed without a scheme goes as https:// (c:349).
    await page.type('#place-website', 'second-cafe.example');
    await page.clickText('Continue');
    await page.waitForPath(OFFERS_PATH, { timeout: LONG });
    const id2 = await placeIdOnScreen(page);
    assert.notEqual(id2, id1);
    await page.waitForText('Add at least one', { timeout: LONG }); // an empty list shows no counter (V13)

    step('offers: change the website (decision 82)');
    await page.waitForText('Website: https://second-cafe.example · Change', { timeout: LONG });
    await page.click('main .site-change');
    await page.waitFor(() => document.activeElement?.id === 'site-input', { message: 'website field open' });
    await page.evaluate(() => { const i = document.querySelector('#site-input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.type('#site-input', 'https://second-cafe.example/menu');
    await page.press('Enter');
    await page.waitForText('Website saved.', { timeout: LONG });
    assert.equal((await mock.api('GET', `/places/${id2}`, { token })).data.website_url, 'https://second-cafe.example/menu');
    const s2 = offersDriver(page, mock, token, { id: id2 });
    await s2.add('Rooftop bar');
    await s2.save();
    await page.waitForPath(ANALYTICS_PATH, { timeout: LONG });
    a = await chart(page, { place: id2 });
    assert.deepEqual(a.select?.options, [`${id1}:${title1}`, `${id2}:${title2}`], 'two hotels: the hotel select');

    // Owner's decision 81 revised (11 Nov 2026, evening; c:281, c:362-364): "Ask AI why" sends one POST
    // /responses/why_because for the question chosen in step 2 (an id of the user's own GET /questions), "Ask again" one
    // more; each answer is drawn in the dialog. Build 55-39 P3 (contract 1.5.1's category, owner's decisions of 13 Nov
    // 2026): opening the item reads that question's GET /responses once (its earlier why replies are its "why_because"
    // rows; the same read as the popup's, c:720, once per question per document), nothing else.
    step('analytics: why am I not in AI answers (decision 81)');
    const WHY_ITEM = 'aside.side button.side-item[data-insight="why"]';
    const WHY_ASK = 'dialog.reading-dialog button.why-ask';
    await patient(() => page.waitFor((sel) => document.querySelector(sel)?.getClientRects().length > 0, { message: 'the why item', timeout: LONG }, WHY_ITEM));
    const asked = Number(await page.evaluate(() => new URLSearchParams(location.search).get('question')));
    assert.ok((await mock.questionsFor(token, (await s2.server()).find((o) => o.title === 'Rooftop bar').id)).some((q) => q.id === asked), 'the question chosen is the business\'s own');
    const whyCalls = () => log.filter((e) => e.journey === 'A' && checkRequest(e).route?.action === 'responses#why_because');
    const before = log.length;
    await page.click(WHY_ITEM);
    await patient(() => page.waitFor(() => document.querySelector('dialog.reading-dialog')?.open, { message: 'the why dialog' }));
    await page.waitForText('Ask AI why', { timeout: LONG });
    assert.deepEqual(log.slice(before).filter((e) => checkRequest(e).kind === 'api').map((e) => [e.method, new URL(e.url).pathname, new URL(e.url).search]),
      [['GET', '/api/v2/responses', `?question_id=${asked}`]], 'opening reads the question\'s responses once, nothing else');
    for (const [n, label] of [[1, 'Ask AI why'], [2, 'Ask again']]) {
      await page.clickText(label, { within: 'dialog button' });
      await patient(() => page.waitFor((sel) => { const b = document.querySelector(sel); return b && !b.hasAttribute('aria-disabled') && document.querySelector('dialog.reading-dialog .why-answer .md'); },
        { message: `${label}: the answer`, timeout: LONG }, WHY_ASK));
      assert.deepEqual(whyCalls().map((e) => [e.method, e.postData, e.status]), Array.from({ length: n }, () => ['POST', JSON.stringify({ question_id: asked }), 200]), `${label}: one call more`);
    }
    await page.press('Escape');
    await patient(() => page.waitFor(() => !document.querySelector('dialog.reading-dialog'), { message: 'the why dialog closed' }));

    // Owner's decision 79 (12 Nov 2026; c:287-288, c:375-377, c:1036): the summary item reads the question's summaries
    // once (GET /summaries?question_id=, as the samples show it: owner's decision 75 with the backend's answer 85);
    // "Make a summary" sends one POST /summaries {"question_id": …} (flat, backend 87), and a second press while that
    // summary is being written sends nothing. The checks for it come 2 minutes later at the soonest; the journey has
    // switched the business by then (they stop).
    step('analytics: summary of AI answers (press)');
    const SUM_ITEM = 'aside.side button.side-item[data-insight="summary"]';
    const sumCalls = (action) => log.filter((e) => e.journey === 'A' && checkRequest(e).route?.action === action);
    await page.click(SUM_ITEM);
    await patient(() => page.waitFor(() => document.querySelector('dialog.reading-dialog.reading-summary')?.open, { message: 'the summary dialog' }));
    await page.waitForText('No summary of the AI answers to this question yet.', { timeout: LONG });
    await until(() => sumCalls('summaries#index')[0]?.status, 'GET /summaries answered', LONG);
    assert.deepEqual(sumCalls('summaries#index').map((e) => [e.method, new URL(e.url).search, e.status]), [['GET', `?question_id=${asked}`, 200]], 'one read on opening');
    await page.evaluate(() => { const b = document.querySelector('dialog.reading-dialog button.sum-make'); b.click(); b.click(); });
    await until(() => sumCalls('summaries#create')[0]?.status, 'POST /summaries answered', LONG);
    // Build 55-39 P4 (function "menuIA", the status grammar): the item's shown words; screen readers hear ", being
    // written" instead of the dot (a span of their own, left out here).
    await page.waitFor(() => {
      const b = document.querySelector('aside.side button.side-item[data-insight="summary"]')?.cloneNode(true);
      b?.querySelectorAll('.sr-only').forEach((x) => x.remove());
      return b?.textContent === 'Summary of AI answers · writing…';
    }, { message: 'the item writing', timeout: LONG });
    await page.evaluate(() => document.querySelector('dialog.reading-dialog button.sum-make').click());
    assert.deepEqual(sumCalls('summaries#create').map((e) => [e.method, e.postData, e.status]), [['POST', JSON.stringify({ question_id: asked }), 201]], 'three presses, one POST');
    await page.press('Escape');
    await patient(() => page.waitFor(() => !document.querySelector('dialog.reading-dialog'), { message: 'the summary dialog closed' }));
    assert.equal(sumCalls('summaries#index').length, 1, 'no check yet');

    // Build 55-41, step 2 (contract 1.6.0: c:282-283, c:366-373, c:721-722; judgement calls 55-41): the offer windows of
    // the offer chosen in step 1. Opening "How AI answers see this offer" reads the offer's GET /responses?offering_id=
    // once (never with question_id, c:722), nothing else; "Ask AI" sends one flat POST /responses/existing_offering
    // {"offering_id"} (backend 87). "How each AI sees this offer" reads nothing more (the list is shared) and its
    // "Ask <assistant>" sends one flat POST /responses/weighted_offering {"offering_id", "llm_id"} for the assistant
    // chosen in step 3.
    step('analytics: the offer windows (build 55-41)');
    const here = await page.evaluate(() => Object.fromEntries(new URLSearchParams(location.search)));
    const offerNow = Number(here.offering);
    const llmNow = Number(String(here.llm).split(',')[0]);
    const offerCalls = (action) => log.filter((e) => e.journey === 'A' && checkRequest(e).route?.action === action);
    const fromOffer = log.length;
    await page.click('aside.side button.side-item[data-insight="existing"]');
    await patient(() => page.waitFor(() => document.querySelector('dialog.reading-dialog.reading-existing')?.open, { message: 'the existing window' }));
    await until(() => log.slice(fromOffer).some((e) => checkRequest(e).route?.action === 'responses#index' && e.status), 'the offer\'s list answered', LONG);
    assert.deepEqual(log.slice(fromOffer).filter((e) => checkRequest(e).kind === 'api').map((e) => [e.method, new URL(e.url).pathname, new URL(e.url).search]),
      [['GET', '/api/v2/responses', `?offering_id=${offerNow}`]], 'opening reads the offer\'s responses once, nothing else');
    await page.clickText('Ask AI', { within: 'dialog button' });
    await patient(() => page.waitFor(() => document.querySelector('dialog.reading-dialog .offer-answer .md'), { message: 'the existing reply', timeout: LONG }));
    assert.deepEqual(offerCalls('responses#existing_offering').map((e) => [e.method, e.postData, e.status]), [['POST', JSON.stringify({ offering_id: offerNow }), 200]], 'one flat POST');
    await page.press('Escape');
    await patient(() => page.waitFor(() => !document.querySelector('dialog.reading-dialog'), { message: 'the existing window closed' }));
    const fromWeighted = log.length;
    await page.click('aside.side button.side-item[data-insight="weighted"]');
    await patient(() => page.waitFor(() => document.querySelector('dialog.reading-dialog.reading-weighted .offer-ask'), { message: 'the weighted window' }));
    await page.click('dialog.reading-dialog button.offer-ask');
    await patient(() => page.waitFor(() => document.querySelector('dialog.reading-dialog .offer-answer .md'), { message: 'the weighted reply', timeout: LONG }));
    assert.deepEqual(log.slice(fromWeighted).filter((e) => checkRequest(e).kind === 'api').map((e) => [e.method, new URL(e.url).pathname, e.postData]),
      [['POST', '/api/v2/responses/weighted_offering', JSON.stringify({ offering_id: offerNow, llm_id: llmNow })]], 'no second read; one flat POST for step 3\'s assistant');
    await page.press('Escape');
    await patient(() => page.waitFor(() => !document.querySelector('dialog.reading-dialog'), { message: 'the weighted window closed' }));

    step('analytics: hotel select');
    await page.evaluate((id) => {
      const s = document.querySelector('.analytics-head select');
      s.value = String(id);
      s.dispatchEvent(new Event('change', { bubbles: true }));
    }, id1);
    a = await chart(page, { place: id1, offering: idOf('Dog-friendly') });
    assert.equal(a.select.value, String(id1));
    businesses.A = [id1, id2];

    step('reloads: analytics and offers deep links');
    await page.reload();
    await chart(page, { place: id1, offering: idOf('Dog-friendly') });
    await page.goto(`${mock.base}/admin/hotels/${id2}/offers`);
    await page.waitForText('1 selected', { timeout: LONG });

    step('storage and interception (contract lines 14 and 16)');
    const env = await page.evaluate(async () => ({
      cookies: document.cookie.split(';').map((c) => c.trim().split('=')[0]).filter(Boolean),
      localStorage: localStorage.length,
      sessionStorage: sessionStorage.length,
      indexedDB: indexedDB.databases ? (await indexedDB.databases()).length : 0,
      cacheStorage: typeof caches !== 'undefined' ? (await caches.keys()).length : 0,
      serviceWorkers: navigator.serviceWorker ? (await navigator.serviceWorker.getRegistrations()).length : 0,
      nativeFetch: /\[native code\]/.test(Function.prototype.toString.call(window.fetch)),
      nativeXhr: /\[native code\]/.test(Function.prototype.toString.call(XMLHttpRequest.prototype.open)),
    }));
    assert.deepEqual(env, {
      cookies: ['air_jwt'], localStorage: 0, sessionStorage: 0, indexedDB: 0, cacheStorage: 0,
      serviceWorkers: 0, nativeFetch: true, nativeXhr: true,
    }, 'only the JWT cookie is stored; nothing intercepts requests');

    step('sign-out form');
    const forms = await page.evaluate((action) => [...document.querySelectorAll('form')]
      .filter((f) => f.getAttribute('action') === action)
      .map((f) => ({
        method: f.getAttribute('method'),
        action: f.getAttribute('action'),
        inputs: [...f.querySelectorAll('input')].map((i) => ({
          type: i.getAttribute('type'), name: i.getAttribute('name'), value: i.value, autocomplete: i.getAttribute('autocomplete'),
        })),
        buttons: [...f.querySelectorAll('button')].map((b) => ({ type: b.getAttribute('type'), text: b.textContent.trim() })),
        csrf: document.querySelector('meta[name="csrf-token"]')?.content ?? null,
      })), contract.auth.signOut.action);
    assert.equal(forms.length, 1, 'one sign-out form on the screen');
    const [form] = forms;
    const so = contract.auth.signOut; // lines 30-34
    assert.deepEqual({ method: form.method, action: form.action }, { method: so.method, action: so.action });
    for (const input of so.inputs) assert.deepEqual(form.inputs.find((i) => i.name === input.name), input, `input ${input.name}`);
    assert.deepEqual(form.buttons, [so.button]);
    // Anything beyond the contract's form may only be Rails' CSRF field from <meta name="csrf-token"> (old spec, tz:73).
    assert.deepEqual(form.inputs.filter((i) => !so.inputs.some((c) => c.name === i.name)),
      [{ type: 'hidden', name: 'authenticity_token', value: form.csrf, autocomplete: 'off' }]);

    step('sign out');
    await page.clickText('Sign out');
    await page.waitForText('You are not signed in', { timeout: LONG });
    assert.equal(await airCookie(page), null, 'cookie cleared');
    assertNoJsErrors(page);
  });

  test('journey B (company 2, seeded "The Ned"): sign in by link -> start list -> analytics switches -> questions editor (add, edit, delete) -> popups of a named and a not-named point', {
    timeout: 180000,
  }, async (t) => {
    const { mock, page, tag, step } = await journey(t, 'B');
    const token = makeJwt(2);
    tag.token = token;

    step('sign in by link: the one business opens its analytics (Р3)');
    await page.goto(`${mock.base}${contract.auth.entry.path}?token=${token}`);
    let a = await chart(page, { place: 12, offering: 1, question: 1, llm: 1 });
    assert.equal(a.hotelName, 'The Ned');
    businesses.B = [12];

    step('back to the start list -> hotel');
    await page.clickText('Back to start');
    await page.waitForText('Your businesses', { timeout: LONG });
    await page.clickText('The Ned', { within: 'a.row .row-title' });
    a = await chart(page, { place: 12, offering: 1, question: 1, llm: 1 });
    assert.equal(a.hotelName, 'The Ned');

    step('analytics: switches');
    await page.clickText('Rooftop bar', { within: 'button.switch' });
    a = await chart(page, { offering: 2, question: 4 });
    // 1.8.1: the switch also reads its badges ("Language: English"), so its text (.q-text) is the one clicked.
    await page.clickText(a.questions[1].text, { within: 'button.switch .q-text' });
    a = await chart(page, { offering: 2, question: 5 });
    // ТЗ v5 A/B: both assistants on one chart, the period (no request), back to all answers, then Claude alone.
    await page.clickText('Claude · claude-opus-5-5', { within: 'button.switch' });
    a = await chart(page, { offering: 2, question: 5, llm: '1,2' });
    assert.ok(a.points.length > 0, 'two assistants drawn');
    for (const [label, period] of [['30 days', '30'], ['7 days', '7'], ['All', undefined]]) {
      await page.clickText(label, { within: '.period button' });
      await patient(() => page.waitFor((want) => new URLSearchParams(location.search).get('period') === want, { message: `period ${label}` }, period ?? null));
    }
    for (const cls of ['named', 'not']) {
      const i = a.points.findIndex((p) => p.cls === cls);
      if (i < 0) continue;
      await clickPoint(page, i);
      await dialog(page);
      await page.press('Escape');
      await patient(() => dialogGone(page));
    }
    // ТЗ v5 D: who else gets named, for both assistants (details one at a time), then an answer from its list.
    step('analytics: who else gets named');
    await page.click('.who-else');
    await patient(() => page.waitFor(() => document.querySelector('dialog.rivals-dialog table.rivals') && !document.querySelector('.rivals-dialog .sheet-cancel'),
      { message: 'competitors loaded', timeout: LONG }));
    await page.click('.rivals-dialog .rival-name');
    await page.click('.rivals-dialog tr.rival-answers:not([hidden]) .rival-answer');
    await dialog(page);
    await page.press('Escape');
    await patient(() => dialogGone(page));
    await page.click('.rivals-dialog .dialog-close');
    // ТЗ v5 C: compare all questions (every pair), then a cell back on the page.
    step('analytics: compare all questions');
    await page.click('.compare-all');
    await patient(() => page.waitFor(() => document.querySelector('dialog.matrix-dialog') && !document.querySelector('.matrix .is-loading'),
      { message: 'matrix loaded', timeout: LONG }));
    await page.click('.matrix button.cell');
    await patient(() => page.waitFor(() => !document.querySelector('dialog.matrix-dialog'), { message: 'matrix closed' }));
    a = await chart(page, { offering: 2 });
    // tz-1.3.0 §B: the questions editor of step 2: add (POST /questions), edit (PATCH /questions/:id) and delete
    // (DELETE /questions/:id), each followed by GET /questions.
    step('analytics: edit questions');
    const qeStatus = (want) => patient(() => page.waitFor((w) => document.querySelector('dialog.questions-dialog .qe-status')?.textContent === w,
      { message: `editor: ${want}`, timeout: LONG }, want));
    await page.click('.edit-questions');
    await patient(() => page.waitFor(() => document.querySelector('dialog.questions-dialog')?.open, { message: 'editor open' }));
    // Build 55-52 (contract 1.8.1, c:355 "language_id" required): with two languages (the mock serves the sample's
    // English and French, c:592-598) nothing is chosen in advance, so the journey picks English, as a user would;
    // "Any time" stays (no dayphase_id).
    await patient(() => page.waitFor(() => {
      const s = document.querySelector('#qe-lang');
      return s && !s.disabled && [...s.options].some((o) => o.textContent === 'English');
    }, { message: 'languages loaded', timeout: LONG }));
    await page.evaluate(() => {
      const s = document.querySelector('#qe-lang');
      s.value = [...s.options].find((o) => o.textContent === 'English').value;
      s.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.type('#qe-add-input', 'Does the rooftop bar have heaters?');
    await page.press('Enter');
    await qeStatus('Question added. AI assistants will be asked it tonight.');
    // Owner's decisions of 29 Oct 2026: the new question is active, so it sits with the active ones (before the
    // inactive "Old question"); found by its text.
    const newRow = await page.evaluate(() => [...document.querySelectorAll('dialog.questions-dialog li.qe-row')]
      .find((li) => li.querySelector('.qe-text')?.textContent === 'Does the rooftop bar have heaters?')?.dataset.q);
    assert.ok(newRow, 'the added question is listed');
    await page.click(`dialog.questions-dialog li.qe-row[data-q="${newRow}"] .qe-edit`);
    await page.evaluate(() => { const i = document.querySelector('.qe-edit input'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await page.type('.qe-edit input', 'Does the rooftop bar have heaters in winter?');
    await page.press('Enter');
    await qeStatus('Question saved.');
    await page.click(`dialog.questions-dialog li.qe-row[data-q="${newRow}"] .qe-delete`);
    await page.click('.qe-confirm-delete');
    await qeStatus('Question deleted.');
    await page.press('Escape');
    await patient(() => page.waitFor(() => !document.querySelector('dialog.questions-dialog'), { message: 'editor closed' }));
    // Build 55-44, step 2 (contract 1.7.0; judgement calls 55-44): "Facts about your business" in the Insights menu — a
    // verdict "Correct" (flat {"status"}), a "Wrong" with a comment (flat {"status", "comment"}; both held and sent by
    // Send since 55-55..55-61), a fact added (POST
    // {"fact": {…}}), edited (PATCH {"fact": {…}}) and deleted (DELETE). GET /facts and /fact_checkings came with the page.
    if (FACTS) {
      step('analytics: facts about your business');
      const facts = 'section.facts-card';
      const factStatus = (re) => patient(() => page.waitFor((c, r) => new RegExp(r).test(document.querySelector(`${c} .facts-status`)?.textContent ?? ''),
        { message: `facts: ${re}`, timeout: LONG }, facts, re));
      await patient(() => page.waitFor((c) => document.querySelector(c), { message: 'the facts item', timeout: LONG }, facts));
      await page.click(`${facts} button.suggest-toggle`);
      const fk = (sel) => page.evaluate((c, x) => document.querySelector(`${c} ${x}`).dataset.fk, facts, sel);
      const shown = (k) => patient(() => page.waitFor((c, x) => document.querySelector(`${c} [data-fk="${x}"]`), { message: k, timeout: LONG }, facts, k));
      // 55-63: the facts (edit, delete, the answers) are folded into "All your facts" (a <details>, closed at first).
      if (!(await page.evaluate((c) => document.querySelector(`${c} details.facts-all`).open, facts))) await page.click(`${facts} details.facts-all > summary`);
      // 55-49: a fact folds (its head opens it) and the form stands behind "Add a fact".
      for (const id of [3, 2]) {
        if (await page.evaluate((c, i) => document.querySelector(`${c} [data-fk="fact-${i}"]`).getAttribute('aria-expanded'), facts, id) !== 'true') await page.click(`${facts} [data-fk="fact-${id}"]`);
      }
      // 55-55..55-61 (owner's design): a first mark is held on the page ("Not sent yet", its Change = l-undo-<id>) and
      // sent by Send, pressed with the owner's box ticked: one PATCH /fact_checkings/:id per mark, the flat body.
      const correct = (await fk('li.facts-item[data-fact="3"] .facts-correct')).slice('correct-'.length);
      await page.click(`${facts} [data-fk="correct-${correct}"]`);
      await shown(`l-undo-${correct}`);
      const wrong = (await fk('li.facts-item[data-fact="2"] .facts-wrong')).slice('wrong-'.length);
      await page.click(`${facts} [data-fk="wrong-${wrong}"]`);
      await page.type(`${facts} [data-fk="comment-${wrong}"]`, 'We have no desserts.');
      await page.click(`${facts} [data-fk="send-${wrong}"]`);
      await shown(`l-undo-${wrong}`);
      await page.click(`${facts} label[for="facts-card-vouch"]`);
      await patient(() => page.waitFor((c) => document.querySelector(`${c} [data-fk="wk-send"]`).getAttribute('aria-disabled') !== 'true', { message: 'Send ready', timeout: LONG }, facts));
      await page.click(`${facts} [data-fk="wk-send"]`);
      await shown(`change-${correct}`);
      await shown(`change-${wrong}`);
      const verdicts = page.requests.filter((r) => r.method === 'PATCH' && /\/api\/v2\/fact_checkings\/\d+$/.test(new URL(r.url).pathname))
        .map((r) => [new URL(r.url).pathname, JSON.parse(r.postData)]);
      assert.deepEqual(verdicts, [[`/api/v2/fact_checkings/${correct}`, { status: 'approved' }], [`/api/v2/fact_checkings/${wrong}`, { status: 'rejected', comment: 'We have no desserts.' }]],
        'Send: the flat bodies of c:379-381');
      await page.click(`${facts} .facts-add-open`);
      await page.type('#facts-card-add-title', 'Late checkout until 2pm');
      await page.click(`${facts} .facts-add-button`);
      await factStatus('^Added');
      const added = await page.evaluate((c) => Math.max(...[...document.querySelectorAll(`${c} li.facts-item`)].map((li) => Number(li.dataset.fact))), facts);
      await page.click(`${facts} [data-fk="edit-${added}"]`);
      await page.type(`${facts} [data-fk="edit-details-${added}"]`, 'Ask at the desk.');
      await page.click(`${facts} [data-fk="save-${added}"]`);
      await factStatus('^Saved');
      await page.click(`${facts} [data-fk="delete-${added}"]`);
      await page.click(`${facts} [data-fk="delete-yes-${added}"]`);
      await factStatus('^Deleted');
      await page.click(`${facts} button.suggest-toggle`);
      // The page slides back left as the panel closes (a 0.16 s margin transition): the next clicks wait for it to stop.
      await patient(() => page.waitFor(() => {
        const x = Math.round(document.querySelector('main').getBoundingClientRect().left);
        const same = window.__mainLeft === x;
        window.__mainLeft = x;
        return same && !document.querySelector('.side-block.is-open');
      }, { message: 'the page still', interval: 120 }));
    }
    await page.clickText('Claude · claude-opus-5-5', { within: 'button.switch' });
    await page.clickText('ChatGPT · gpt-4o', { within: 'button.switch' });
    a = await chart(page, { offering: 2, llm: 2 });

    step('analytics: popups');
    for (const cls of ['named', 'not']) {
      const i = a.points.findIndex((p) => p.cls === cls);
      assert.ok(i >= 0, `the seed has a ${cls} point`);
      await clickPoint(page, i);
      await dialog(page);
      // ТЗ v5 E: copy both columns (a stubbed clipboard) and search the full answer; Esc clears the search first.
      if (cls === 'named') {
        await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.resolve() } }));
        await page.click('dialog .copy-summary');
        await page.click('dialog .copy-answer');
        await page.type('dialog .find-input', 'the');
        await page.press('Enter');
        await page.press('Enter', { shift: true });
        await page.press('Escape');
      }
      await page.press('Escape');
      await patient(() => dialogGone(page));
    }
    assertNoJsErrors(page);
  });

  test('journey C (auth edges): no token, expired token, token the API rejects, an API redirect, 401 mid-session -> sign-in screen only', {
    timeout: 240000,
  }, async (t) => {
    const { mock, page, tag, step } = await journey(t, 'C');
    const proxy = await startRedirectProxy(mock.base);
    t.after(() => proxy.close());
    tag.origins.add(proxy.base);
    const links = () => page.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')));
    const SIGN_IN = contract.auth.signIn.href; // lines 27-28

    step('no token');
    tag.token = null;
    await page.goto(`${mock.base}${contract.auth.entry.path}`);
    await page.waitForText('You are not signed in', { timeout: LONG });
    assert.deepEqual(await links(), [SIGN_IN], 'just the /users/sign_in link');

    step('expired token');
    tag.token = null; // the frontend must not send an expired token at all
    await page.goto(`${mock.base}${contract.auth.entry.path}?token=${expiredJwt(1)}`);
    await page.waitForText('You are not signed in', { timeout: LONG });
    assert.deepEqual(await links(), [SIGN_IN]);

    step('token the API rejects (401 on the check request)');
    const rejected = makeJwt(2, { secret: 'not-the-server-secret' });
    tag.token = rejected;
    await page.goto(`${mock.base}${contract.auth.entry.path}?token=${rejected}`);
    await page.waitForText('You are not signed in', { timeout: LONG });
    assert.equal(await airCookie(page), null, 'cookie cleared after 401');

    step('API answers with a redirect to /users/sign_in');
    const good = makeJwt(2);
    tag.token = good;
    await page.goto(`${proxy.base}${contract.auth.entry.path}?token=${good}`);
    await page.waitForText('The Ned', { timeout: LONG });
    businesses.C = [12];
    const before = proxy.received.length;
    proxy.redirectApiTo(SIGN_IN);
    await page.clickText('Back to start'); // the one business opened its analytics (Р3); the start list asks again
    await page.waitForText('Your session has expired', { timeout: LONG });
    proxy.redirectApiTo(null);
    assert.equal(await airCookie(page), null, 'a redirect counts as a rejected token');
    const arrived = proxy.received.slice(before);
    assert.ok(arrived.some((r) => r.startsWith('GET /api/v2/')), `the API calls reached the redirecting server: ${arrived}`);
    // 55-70: the sign-in card's serif headline may fetch its font from /admin/fonts/ (an allowed prefix, c:15) the first
    // time it is drawn; static files of the frontend's own folder are not API calls and not a sign-in hop.
    assert.deepEqual(arrived.filter((r) => !r.startsWith('GET /api/v2/') && !/^GET \/admin\/fonts\/[\w.-]+\.woff2$/.test(r)), [], "server side: nothing but the API calls (and the page's own fonts) arrived, no /users/sign_in");
    // Chrome still announces each aborted hop (requestWillBeSent + loadingFailed canceled): it must be one of those.
    const hops = log.filter((e) => e.journey === 'C' && e.url.startsWith('http') && new URL(e.url).pathname === SIGN_IN);
    assert.deepEqual(hops.filter((e) => checkRequest(e).kind !== 'unsent').map(describeRequest), [],
      'browser side: every /users/sign_in hop was aborted before sending (fetch redirect: manual)');

    step('401 in the middle of a session');
    await page.goto(`${mock.base}${contract.auth.entry.path}?token=${good}`);
    await page.waitForText('The Ned', { timeout: LONG });
    await chart(page, { place: 12 });
    const CHART = /\/api\/v2\/analytics_data\.json\?/;
    await page.route(CHART, () => ({ status: 401, body: { error: 'Please sign in again' } }));
    await page.clickText('Rooftop bar', { within: 'button.switch' });
    await page.waitForText('Your session has expired', { timeout: LONG });
    page.unroute(CHART);
    assert.equal(await airCookie(page), null);
    assert.deepEqual(await links(), [SIGN_IN]);
    assertNoJsErrors(page);
  });

  // ---------------------------------------------------------------- the contract, request by request

  test('rule: every request goes to /admin/ or /api/v2/ on the app origin; the native sign-out form is the only exception (lines 13-15, 30-34)', async () => {
    assert.ok(log.length > 0, 'requests were recorded');
    assert.deepEqual(await violations('prefix'), []);
  });

  test('rule: every /api/v2 request is a route of the contract: method + path, optional .json (lines 221-292)', async () => {
    assert.ok((await checked()).some(({ r }) => r.kind === 'api'), 'API requests were recorded');
    assert.deepEqual(await violations('route'), []);
  });

  test('rule: GET analytics_data carries place_id, question_id and llm_id (lines 331-334, 1179), GET suggested_offerings place_id (c:902; required: backend\'s answer to question 85, 11 Nov 2026), once each, as integers', async () => {
    const all = await checked();
    const charts = all.filter(({ r }) => r.route?.action === 'analytics#index');
    assert.ok(charts.length >= 5, `chart requests were recorded (${charts.length})`);
    const asks = all.filter(({ r }) => r.route?.action === 'suggested_offerings#index');
    assert.ok(asks.length >= 6, `suggestion requests were recorded (${asks.length})`);
    assert.deepEqual(await violations('query'), []);
  });

  // Backend's answer to question 85 (11 Nov 2026): ?place_id is required, strictly. The page asks only for a business
  // it has read back from the API (an id typed into the address is never sent): in the same document (the page keeps
  // nothing across loads), a 2xx reply of GET /places (the list the analytics page picks from) or of GET /places/<that
  // id> (the offers screen) came before the request was sent. And only for the businesses the journey opened.
  test('rule (backend\'s answer to question 85, 11 Nov 2026): GET suggested_offerings asks only for a business the page has read back first (GET /places or GET /places/<id> answered 2xx before it, in the same document), and only for the businesses each journey opened', async () => {
    const all = await checked();
    const asks = all.filter(({ r }) => r.route?.action === 'suggested_offerings#index');
    assert.ok(asks.length >= 6, `suggestion requests were recorded (${asks.length})`);
    const unread = [];
    const asked = {};
    for (const { e } of asks) {
      const id = new URL(e.url).searchParams.get('place_id');
      (asked[e.journey] ||= new Set()).add(Number(id));
      const earlier = all.filter(({ e: x }) => x.journey === e.journey && x.sentAt < e.sentAt);
      const doc = earlier.findLast(({ e: x }) => x.type === 'Document')?.e.sentAt ?? 0;
      const read = earlier.some(({ e: x, r }) => x.sentAt > doc && x.method === 'GET' && x.respondedAt != null && x.respondedAt < e.sentAt
        && x.status >= 200 && x.status < 300
        && (r.route?.action === 'places#index' || (r.route?.action === 'places#show' && r.params.id === id)));
      if (!read) unread.push(describeRequest(e));
    }
    assert.deepEqual(unread, []);
    const sorted = (ids) => [...ids].sort((a, b) => a - b);
    assert.deepEqual(Object.fromEntries(Object.entries(asked).map(([j, ids]) => [j, sorted(ids)])),
      Object.fromEntries(Object.keys(asked).map((j) => [j, sorted(businesses[j] || [])])));
    assert.deepEqual(Object.keys(asked).sort(), ['A', 'B', 'C']);
  });

  // Build 55-39 ("From your website", decision 83; behind the release gate WEB_OFFERINGS of texts.js): with the gate true,
  // GET /web_offerings?place_id= asks, with the page, for a business with a website that the page has read back
  // first (as the suggestions' rule above), once per business for each load of the analytics page (its GET /places; the
  // journeys press no Check again and wait no 5 minutes), never for a business without a website (journey A's first);
  // with the gate false, never.
  test('rule (build 55-39, behind WEB_OFFERINGS): GET web_offerings asks only for a business with a website that the page has read back first, once per business for each load of the analytics page; none for a business without a website; none at all with the gate false', async () => {
    const all = await checked();
    const asks = all.filter(({ r }) => r.route?.action === 'web_offerings#index');
    if (!WEB_OFFERINGS) return assert.deepEqual(asks.map(({ e }) => describeRequest(e)), [], 'the gate is false: never asked');
    assert.ok(asks.length >= 3, `web offerings requests were recorded (${asks.length})`);
    const unread = [];
    const twice = [];
    const asked = {};
    const seen = new Set();
    for (const { e } of asks) {
      const id = new URL(e.url).searchParams.get('place_id');
      (asked[e.journey] ||= new Set()).add(Number(id));
      const earlier = all.filter(({ e: x }) => x.journey === e.journey && x.sentAt < e.sentAt);
      const doc = earlier.findLast(({ e: x }) => x.type === 'Document')?.e.sentAt ?? 0;
      const read = earlier.some(({ e: x, r }) => x.sentAt > doc && x.method === 'GET' && x.respondedAt != null && x.respondedAt < e.sentAt
        && x.status >= 200 && x.status < 300 && r.route?.action === 'places#index');
      if (!read) unread.push(describeRequest(e));
      const load = earlier.findLast(({ e: x, r }) => x.method === 'GET' && r.route?.action === 'places#index')?.e.sentAt ?? doc;
      const key = `${e.journey} ${Math.max(doc, load)} ${id}`;
      if (seen.has(key)) twice.push(describeRequest(e));
      seen.add(key);
    }
    assert.deepEqual(unread, []);
    assert.deepEqual(twice, []);
    assert.deepEqual(Object.fromEntries(Object.entries(asked).map(([j, ids]) => [j, [...ids].sort((a, b) => a - b)])),
      { A: [businesses.A[1]], B: [12], C: [12] }, 'journey A\'s first business has no website; its second has one (decision 82)');
    assert.deepEqual(await violations('query'), []);
  });

  test('rule: ids in request paths are integers (places/:id, offerings/:id, questions/:id, analytics_data/:id)', async () => {
    const withId = (await checked()).filter(({ r }) => r.params && Object.hasOwn(r.params, 'id'));
    assert.ok(withId.length >= 4, `requests with :id were recorded (${withId.length})`);
    assert.deepEqual(await violations('id'), []);
  });

  test('rule: bodies are {"offering": {title, place_id}}, {"place": {title, category_id, notes[, website_url]}} (an update: {"place": {website_url}}, backend 97) and {"question": {text, offering_id[, active]}} as JSON; GET/DELETE send none (lines 279-292)', async () => {
    const writes = (await checked()).filter(({ r }) => r.route?.body);
    assert.ok(writes.length >= 8, `create/update requests were recorded (${writes.length})`);
    assert.deepEqual(await violations('body'), []);
  });

  // Owner's decision 82 (11 Nov 2026): POST /places sends website_url only when one is typed; PATCH /places/:id sends
  // only the website_url (c:349; owner's decision of 11 Nov 2026, evening, on the backend's answer 97: never the title,
  // the category or notes), for a business the page has read (its id from the user's own lists); the PATCH has no reply
  // sample (c:266), so GET /places/<that id> follows it. Here: in the same document, a 2xx GET /places/<id> answered
  // before the PATCH was sent, and the next request after its reply is that GET.
  test('rule (owner\'s decision 82, 11 Nov 2026; evening, backend 97): POST /places carries website_url only when typed; PATCH /places/:id sends exactly {website_url} for a business read back first, then reads it again', async () => {
    const all = await checked();
    const bodies = (action) => all.filter(({ r }) => r.route?.action === action).map(({ e }) => JSON.parse(e.postData).place);
    assert.deepEqual(bodies('places#create').map((b) => Object.keys(b)), [['title', 'category_id', 'notes'], ['title', 'category_id', 'notes', 'website_url']]);
    assert.equal(bodies('places#create')[1].website_url, 'https://second-cafe.example');
    const updates = all.filter(({ r }) => r.route?.action === 'places#update');
    assert.equal(updates.length, 1, 'journey A changes one website');
    for (const { e, r } of updates) {
      assert.equal(e.method, 'PATCH', 'PATCH, never PUT');
      const body = JSON.parse(e.postData).place;
      assert.deepEqual(Object.keys(body), ['website_url'], 'only website_url: never the title, the category or notes');
      assert.equal(body.website_url, 'https://second-cafe.example/menu');
      const same = all.filter(({ e: x }) => x.journey === e.journey);
      const doc = same.filter(({ e: x }) => x.sentAt < e.sentAt).findLast(({ e: x }) => x.type === 'Document')?.e.sentAt ?? 0;
      const read = same.some(({ e: x, r: rx }) => x.sentAt > doc && x.sentAt < e.sentAt && x.respondedAt != null && x.respondedAt < e.sentAt
        && x.status >= 200 && x.status < 300 && rx.route?.action === 'places#show' && rx.params.id === r.params.id);
      assert.ok(read, `${describeRequest(e)}: the business was read back first`);
      const next = same.find(({ e: x, r: rx }) => x.sentAt > e.respondedAt && rx.kind === 'api');
      assert.equal(next && `${next.e.method} ${next.r.route?.action} ${next.r.params?.id}`, `GET places#show ${r.params.id}`, 'then the place is read again');
    }
  });

  // Owner's decision 81 revised (11 Nov 2026, evening; c:281, c:362-363): POST /responses/why_because sends exactly
  // {"question_id": <id>}, flat (the backend's answer 87: as the other POSTs' params, "плоское без вложенности"),
  // as JSON, only for a question the page has read (another company's id is refused: answer 87): in the same document a
  // 2xx GET /questions answered before it was sent. Journey A presses "Ask AI why" and "Ask again" for one question.
  test('rule (owner\'s decision 81 revised; backend 87): POST /responses/why_because sends exactly {"question_id": <integer>} (flat JSON, no query), after GET /questions answered 2xx in the same document; journey A asks twice for one question', async () => {
    const all = await checked();
    const whys = all.filter(({ r }) => r.route?.action === 'responses#why_because');
    assert.equal(whys.length, 2, 'Ask AI why, then Ask again');
    for (const { e, r } of whys) {
      const body = JSON.parse(e.postData);
      assert.deepEqual(Object.keys(body), ['question_id'], describeRequest(e));
      assert.ok(Number.isSafeInteger(body.question_id) && body.question_id > 0, describeRequest(e));
      assert.equal(e.headers['Content-Type'], 'application/json');
      assert.equal(new URL(e.url).search, '');
      assert.deepEqual([r.problems, r.undocumented, r.sampleOnly], [[], [], []], describeRequest(e));
      const same = all.filter(({ e: x }) => x.journey === e.journey);
      const doc = same.filter(({ e: x }) => x.sentAt < e.sentAt).findLast(({ e: x }) => x.type === 'Document')?.e.sentAt ?? 0;
      const read = same.some(({ e: x, r: rx }) => x.sentAt > doc && x.respondedAt != null && x.respondedAt < e.sentAt
        && x.status >= 200 && x.status < 300 && rx.route?.action === 'questions#index');
      assert.ok(read, `${describeRequest(e)}: the questions were read first`);
    }
    assert.equal(new Set(whys.map(({ e }) => e.postData)).size, 1, 'both for the question chosen');
  });

  // Owner's decision 79 (12 Nov 2026; c:287-288, c:375-377, c:1036-1058; backend 85, 87, 95): GET /summaries carries
  // ?question_id=<id> alone (as c:377 and c:1036 show it; sent, always: owner's decision 75 with the backend's answer
  // 85), POST /summaries sends exactly {"question_id": <id>} (flat, answer 87) with no query; each only for a question
  // the page has read (another company's id is refused, answer 87): in the same document a 2xx GET /questions answered
  // before it was sent. The background checks come every 2 minutes (decision 79): no two GETs for one question in one
  // document less than 2 minutes apart unless the later one was pressed (the item, Try again, Check again; a step
  // whose name says "(press)").
  test('rule (owner\'s decision 79; backend 85, 87, 95): GET /summaries?question_id=<integer> and POST /summaries {"question_id": <integer>} (flat JSON, no query), each after GET /questions answered 2xx in the same document, for the same question; no two GETs for one question less than 2 minutes apart unless pressed; journey A reads once and makes one', async () => {
    const all = await checked();
    const gets = all.filter(({ r }) => r.route?.action === 'summaries#index');
    const posts = all.filter(({ r }) => r.route?.action === 'summaries#create');
    assert.equal(gets.length, 1, 'the item\'s press');
    assert.equal(posts.length, 1, 'Make a summary, pressed three times: one POST');
    const docOf = (e) => all.filter(({ e: x }) => x.journey === e.journey && x.sentAt < e.sentAt).findLast(({ e: x }) => x.type === 'Document')?.e.sentAt ?? 0;
    const readFirst = (e) => all.some(({ e: x, r: rx }) => x.journey === e.journey && x.sentAt > docOf(e) && x.respondedAt != null && x.respondedAt < e.sentAt
      && x.status >= 200 && x.status < 300 && rx.route?.action === 'questions#index');
    for (const { e, r } of gets) {
      const u = new URL(e.url);
      assert.deepEqual([...u.searchParams.keys()], ['question_id'], describeRequest(e));
      assert.match(u.searchParams.get('question_id'), /^[1-9]\d*$/, describeRequest(e));
      assert.equal(e.postData ?? null, null);
      assert.deepEqual([r.problems, r.undocumented, r.sampleOnly, r.missingShown], [[], [], [], []], describeRequest(e));
      assert.ok(readFirst(e), `${describeRequest(e)}: the questions were read first`);
    }
    for (const { e, r } of posts) {
      const body = JSON.parse(e.postData);
      assert.deepEqual(Object.keys(body), ['question_id'], describeRequest(e));
      assert.ok(Number.isSafeInteger(body.question_id) && body.question_id > 0, describeRequest(e));
      assert.equal(e.headers['Content-Type'], 'application/json');
      assert.equal(new URL(e.url).search, '');
      assert.deepEqual([r.problems, r.undocumented, r.sampleOnly], [[], [], []], describeRequest(e));
      assert.ok(readFirst(e), `${describeRequest(e)}: the questions were read first`);
    }
    assert.equal(JSON.parse(posts[0].e.postData).question_id, Number(new URL(gets[0].e.url).searchParams.get('question_id')), 'made for the question it read');
    // The bound on the background checks (2 minutes; 5 s of slack for the timer and the log).
    const byQuestion = new Map();
    for (const { e } of gets) {
      const key = `${e.journey} ${docOf(e)} ${new URL(e.url).searchParams.get('question_id')}`;
      byQuestion.set(key, [...(byQuestion.get(key) || []), e]);
    }
    for (const list of byQuestion.values()) {
      for (let i = 1; i < list.length; i += 1) {
        const gap = list[i].sentMs - list[i - 1].sentMs;
        assert.ok(gap >= 115000 || /\(press\)/.test(list[i].step), `${describeRequest(list[i])}: ${gap} ms after the one before, not pressed`);
      }
    }
  });

  // Owner's decision 80 (11 Nov 2026; c:279-280, c:358-360, c:720; backend 85, 87, 92): GET /responses carries
  // ?question_id=<id> alone (as c:720 shows it; sent, always: owner's decision 75 with the backend's answer 85), after
  // GET /questions answered 2xx in the same document; since build 55-39 P1 (design spec of 13 Nov 2026, owner's
  // question 0) read when the popup first opens for the question: once per question per document (no check or late
  // check runs in the journeys). POST /responses/:id/continue_chat sends exactly {"message": <a
  // non-blank string>} (flat, answer 87) as JSON with no query, to an id the page has read (another company's id is
  // refused, answer 87): the first of a document to an answer whose GET /analytics_data/<id>.json answered 2xx before it
  // (the popup's answer), a later one to that or to the reply of an earlier continue_chat (answered 2xx before it; the
  // journey step checks which by the ids drawn).
  test('rule (owner\'s decision 80; backend 85, 87, 92): GET /responses?question_id=<integer> after GET /questions; POST /responses/:id/continue_chat {"message": <non-blank string>} (flat JSON, no query) to an answer the page opened or after an earlier follow-up; journey A asks two follow-ups on one answer', async () => {
    const all = await checked();
    // Build 55-41, step 2: the offer windows read the second form, ?offering_id= (its own rule below); this one is the
    // question form's.
    const reads = all.filter(({ r }) => r.route?.action === 'responses#index');
    const gets = reads.filter(({ e }) => !new URL(e.url).searchParams.has('offering_id'));
    const posts = all.filter(({ r }) => r.route?.action === 'responses#continue_chat');
    assert.equal(posts.length, 2, 'two follow-ups');
    const same = (e) => all.filter(({ e: x }) => x.journey === e.journey);
    const docOf = (e) => same(e).filter(({ e: x }) => x.sentAt < e.sentAt).findLast(({ e: x }) => x.type === 'Document')?.e.sentAt ?? 0;
    // Once per question per document: journey A's popup once and (build 55-39 P3) its why dialog once, for another
    // question; journey B opens popups too (each read once per question and document).
    const keys = gets.map(({ e }) => `${e.journey} ${docOf(e)} ${new URL(e.url).searchParams.get('question_id')}`);
    assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], 'no question read twice in one document');
    assert.equal(gets.filter(({ e }) => e.journey === 'A').length, 2, 'journey A: the popup\'s question and the why dialog\'s, each once, on opening');
    assert.ok(gets.some(({ e }) => e.journey === 'B'), 'journey B\'s popups read it too');
    const answeredBefore = (e, test) => same(e).some(({ e: x, r: rx }) => x.sentAt > docOf(e) && x.respondedAt != null && x.respondedAt < e.sentAt
      && x.status >= 200 && x.status < 300 && test(x, rx));
    for (const { e, r } of gets) {
      const u = new URL(e.url);
      assert.deepEqual([...u.searchParams.keys()], ['question_id'], describeRequest(e));
      assert.match(u.searchParams.get('question_id'), /^[1-9]\d*$/, describeRequest(e));
      assert.equal(e.postData ?? null, null);
      assert.deepEqual([r.problems, r.undocumented, r.sampleOnly, r.missingShown], [[], [], [], []], describeRequest(e));
      assert.ok(answeredBefore(e, (x, rx) => rx.route?.action === 'questions#index'), `${describeRequest(e)}: the questions were read first`);
    }
    posts.forEach(({ e, r }, i) => {
      const body = JSON.parse(e.postData);
      assert.deepEqual(Object.keys(body), ['message'], describeRequest(e));
      assert.ok(typeof body.message === 'string' && body.message.trim() !== '', describeRequest(e));
      assert.equal(e.headers['Content-Type'], 'application/json');
      assert.equal(new URL(e.url).search, '');
      assert.deepEqual([r.problems, r.undocumented, r.sampleOnly], [[], [], []], describeRequest(e));
      const opened = answeredBefore(e, (x, rx) => rx.route?.action === 'analytics#show' && rx.params.id === r.params.id);
      const continued = answeredBefore(e, (x, rx) => rx.route?.action === 'responses#continue_chat');
      assert.ok(i === 0 ? opened : opened || continued, `${describeRequest(e)}: an id the page has read`);
    });
  });

  // Build 55-41, step 2 (contract 1.6.0: c:282-283, c:366-373, c:721-722; judgement calls 55-41): GET
  // /responses?offering_id=<id> alone (never with question_id, c:722), once per offer per document (journey A
  // opens both offer windows of one offer: one read), after GET /offerings answered 2xx in the same document (the id is
  // one of the user's own offers); POST /responses/existing_offering sends exactly {"offering_id"} and POST
  // /responses/weighted_offering exactly {"offering_id", "llm_id"} (flat JSON, backend 87, no query), for that
  // offer, the assistant one of GET /llms answered 2xx before it.
  test('rule (build 55-41, step 2): GET /responses?offering_id=<integer> alone, once per offer per document, after GET /offerings; POST /responses/existing_offering {"offering_id"} and /weighted_offering {"offering_id", "llm_id"} (flat JSON, no query) for an offer and an assistant the page has read', async () => {
    const all = await checked();
    const same = (e) => all.filter(({ e: x }) => x.journey === e.journey);
    const docOf = (e) => same(e).filter(({ e: x }) => x.sentAt < e.sentAt).findLast(({ e: x }) => x.type === 'Document')?.e.sentAt ?? 0;
    const answeredBefore = (e, test) => same(e).some(({ e: x, r: rx }) => x.sentAt > docOf(e) && x.respondedAt != null && x.respondedAt < e.sentAt
      && x.status >= 200 && x.status < 300 && test(x, rx));
    const reads = all.filter(({ r, e }) => r.route?.action === 'responses#index' && new URL(e.url).searchParams.has('offering_id'));
    const asks = all.filter(({ r }) => ['responses#existing_offering', 'responses#weighted_offering'].includes(r.route?.action));
    assert.deepEqual(reads.map(({ e }) => e.journey), ['A'], 'journey A: one read for its two windows');
    assert.deepEqual(asks.map(({ r }) => r.route.action), ['responses#existing_offering', 'responses#weighted_offering'], 'journey A asks each once');
    const keys = reads.map(({ e }) => `${e.journey} ${docOf(e)} ${new URL(e.url).searchParams.get('offering_id')}`);
    assert.deepEqual(keys.filter((k, i) => keys.indexOf(k) !== i), [], 'no offer read twice in one document');
    for (const { e, r } of reads) {
      const u = new URL(e.url);
      assert.deepEqual([...u.searchParams.keys()], ['offering_id'], describeRequest(e));
      assert.match(u.searchParams.get('offering_id'), /^[1-9]\d*$/, describeRequest(e));
      assert.deepEqual([r.problems, r.undocumented, r.sampleOnly], [[], [], []], describeRequest(e));
      assert.ok(answeredBefore(e, (x, rx) => rx.route?.action === 'offerings#index'), `${describeRequest(e)}: the offers were read first`);
    }
    const offerRead = Number(new URL(reads[0].e.url).searchParams.get('offering_id'));
    for (const { e, r } of asks) {
      const body = JSON.parse(e.postData);
      const weighted = r.route.action === 'responses#weighted_offering';
      assert.deepEqual(Object.keys(body), weighted ? ['offering_id', 'llm_id'] : ['offering_id'], describeRequest(e));
      assert.equal(body.offering_id, offerRead, 'the offer its window names');
      if (weighted) assert.ok(Number.isSafeInteger(body.llm_id) && answeredBefore(e, (x, rx) => rx.route?.action === 'llms#index'), `${describeRequest(e)}: an assistant of GET /llms`);
      assert.equal(e.headers['Content-Type'], 'application/json');
      assert.equal(new URL(e.url).search, '');
      assert.deepEqual([r.problems, r.undocumented, r.sampleOnly], [[], [], []], describeRequest(e));
    }
  });

  // 1.8.1 (c:355-356; owner's decision of 4 Dec 2026, build 55-52): a create adds language_id (required by the text: the
  // language chosen in the Add form, an id GET /languages answered in the same document) and dayphase_id only when a
  // time of day is chosen; journey B keeps the form's defaults (the first language, "Any time"), so its POST is exactly
  // {text, offering_id, active: true, language_id}. An update sends neither (the backend's answer 141, 5 Dec 2026).
  test('rule (owner, 29 Oct 2026; 1.8.1, owner, 4 Dec 2026): POST /questions sends exactly {text, offering_id, active: true, language_id} (+ dayphase_id only when a time of day is chosen), language_id one GET /languages read before; PATCH exactly {text, offering_id}', async () => {
    const all = await checked();
    const bodies = (action) => all.filter(({ r }) => r.route?.action === action).map(({ e }) => JSON.parse(e.postData));
    const posts = bodies('questions#create');
    const patches = bodies('questions#update');
    assert.ok(posts.length >= 1 && patches.length >= 1, `journey B adds and edits a question (${posts.length} POST, ${patches.length} PATCH)`);
    for (const b of posts) assert.deepEqual(Object.keys(b.question), ['text', 'offering_id', 'active', 'language_id'], JSON.stringify(b));
    for (const b of posts) assert.equal(b.question.active, true);
    // The language: an id of the GET /languages reply the page had before it posted (the Add form's first one).
    for (const { e, r } of all.filter(({ r }) => r.route?.action === 'questions#create')) {
      const read = all.find(({ e: x, r: rx }) => x.journey === e.journey && rx.route?.action === 'languages#index' && x.respondedAt != null && x.respondedAt < e.sentAt
        && x.status >= 200 && x.status < 300);
      assert.ok(read, `${describeRequest(e)}: after GET /languages answered`);
      assert.equal(JSON.parse(e.postData).question.language_id, 1, 'English, the first row of the mock\'s list (the sample\'s, c:592-598)');
      assert.equal(r.problems.length, 0);
    }
    for (const b of patches) assert.deepEqual(Object.keys(b.question), ['text', 'offering_id'], JSON.stringify(b));
    assert.deepEqual(posts.map((b) => b.question.text), ['Does the rooftop bar have heaters?']);
    assert.deepEqual(patches.map((b) => b.question.text), ['Does the rooftop bar have heaters in winter?']);
  });

  test('rule: Authorization: Bearer <JWT of the sign-in link> on every /api/v2 request (lines 24-25)', async () => {
    assert.deepEqual(await violations('auth'), []);
  });

  test('rule: the sign-out form is submitted natively with _method=delete (lines 30-34)', async () => {
    const posts = (await checked()).filter(({ r }) => r.kind === 'signout');
    assert.equal(posts.length, 1, 'journey A signs out once');
    assert.deepEqual(await violations('signout'), []);
  });

  test('coverage: the journeys used every route the frontend needs (and say which contract routes it never calls)', async (t) => {
    const all = await checked();
    const used = new Map();
    for (const { r } of all) if (r.route) used.set(routeKey(r.route), (used.get(routeKey(r.route)) || 0) + 1);
    const needed = ['GET categories#index', 'GET places#index', 'POST places#create', 'GET places#show', 'PATCH places#update', 'GET offerings#index', 'POST offerings#create',
      'PATCH offerings#update', 'DELETE offerings#destroy', 'GET questions#index', 'GET llms#index', 'GET analytics#index', 'GET analytics#show',
      // tz-1.3.0 §B: the questions editor; §A: the suggestions (offers screen, "Who else gets named").
      'POST questions#create', 'PATCH questions#update', 'DELETE questions#destroy', 'GET suggested_offerings#index',
      // Owner's decision 81 revised (11 Nov 2026, evening): "Why am I not in AI answers?" (build 55-36 P9).
      'POST responses#why_because',
      // Owner's decision 79 (12 Nov 2026): "Summary of AI answers" (build 55-37 P7).
      'GET summaries#index', 'POST summaries#create',
      // Owner's decision 80 (11 Nov 2026): follow-up questions in the answer popup (build 55-37 P8).
      'GET responses#index', 'POST responses#continue_chat',
      // Decision 83: "From your website" (build 55-39), only behind its release gate.
      ...(WEB_OFFERINGS ? ['GET web_offerings#index'] : []),
      // Build 55-41, step 2 (contract 1.6.0, c:282-283; judgement calls 55-41): the two offer windows.
      'POST responses#existing_offering', 'POST responses#weighted_offering',
      // Build 55-41, step 3 (c:259; judgement call 55-41): the business's map points on the offers screen.
      'GET points#index',
      // Build 55-44, step 2 (contract 1.7.0; judgement calls 55-44): "Facts about your business", behind its gate FACTS.
      ...(FACTS ? ['GET facts#index', 'GET fact_checkings#index', 'POST facts#create', 'PATCH facts#update', 'DELETE facts#destroy', 'PATCH fact_checkings#update'] : []),
      // Build 55-52 (contract 1.8.1, c:226, c:244): the questions editor's Add form reads the two lists.
      'GET languages#index', 'GET dayphases#index'];
    assert.deepEqual(needed.filter((k) => !used.has(k)), [], `used: ${[...used.keys()].join(', ')}`);
    // Routes the frontend never calls (docs/contract-functions-1.3.1.md F21, F47): templates, show, PUT, and DELETE of a
    // place. PATCH places#update is used since owner's decision 82 (11 Nov 2026: the website on the offers screen).
    const never = ['GET offerings#new', 'GET offerings#edit', 'GET offerings#show', 'PUT offerings#update', 'GET places#new', 'GET places#edit',
      'PUT places#update', 'DELETE places#destroy', 'GET questions#new', 'GET questions#edit', 'GET questions#show', 'PUT questions#update'];
    assert.deepEqual(never.filter((k) => used.has(k)), []);
    // 1.5.0 (c:279-292): the seven new routes. POST responses#why_because is used since build 55-36 P9 (owner's
    // decision 81 revised, 11 Nov 2026, evening; above), GET and POST summaries since build 55-37 P7 (owner's decision
    // 79, 12 Nov 2026), GET responses and POST continue_chat since build 55-37 P8 (owner's decision 80); GET
    // /web_offerings since build 55-39 (decision 83) while its release gate WEB_OFFERINGS is true. GET /tags stays unused for good:
    // decision 84 revised (11 Nov 2026, evening; build 55-36 P14) filters step 2 by the tags that come with GET
    // /questions (c:794-802), and nothing is sent for it.
    const added = ['GET responses#index', 'POST responses#continue_chat', 'POST responses#why_because', 'GET summaries#index', 'POST summaries#create',
      'GET tags#index', 'GET web_offerings#index'];
    assert.deepEqual(added.filter((k) => !contract.routes.some((r) => routeKey(r) === k)), [], 'all seven are contract routes');
    const since16 = ['GET districts#index', 'GET point_categories#index', 'GET points#index', 'POST responses#existing_offering', 'POST responses#weighted_offering'];
    assert.deepEqual(contract.routes.filter((r) => r.line >= 279 && r.action !== 'suggested_offerings#index' && !since16.includes(routeKey(r))).map(routeKey), added, 'and they are all of the new ones');
    // 1.6.0 (c:228, c:257, c:259, c:282-283): five more routes; build 55-41 step 1 (groundwork) called none of them, step
    // 2 calls the two offer buttons (the offer windows), step 3 GET /points (the offers screen's map points). GET
    // /districts and GET /point_categories stay uncalled: each point embeds its district and category (c:671-701) and
    // the page has nothing to choose from them (open backend question).
    assert.deepEqual(contract.routes.filter((r) => [228, 257, 259, 282, 283].includes(r.line)).map(routeKey), since16);
    assert.deepEqual(since16.filter((k) => used.has(k)), ['GET points#index', 'POST responses#existing_offering', 'POST responses#weighted_offering'], 'build 55-41 steps 2-3: the offer buttons and the points');
    // 1.7.0 (c:230-242): twelve more routes, the fact checks; build 55-44's groundwork called none of them, step 2 (the
    // facts item, behind FACTS) calls the two lists, POST / PATCH / DELETE of a fact and PATCH of a checking; the four
    // Rails-only ones (new, edit, the two shows) and both PUTs stay uncalled for good (judgement call 55-44).
    const since17 = ['GET fact_checkings#index', 'GET fact_checkings#show', 'PATCH fact_checkings#update', 'PUT fact_checkings#update', 'GET facts#index',
      'POST facts#create', 'GET facts#new', 'GET facts#edit', 'GET facts#show', 'PATCH facts#update', 'PUT facts#update', 'DELETE facts#destroy'];
    assert.deepEqual(contract.routes.filter((r) => r.line >= 230 && r.line <= 242).map(routeKey), since17);
    assert.deepEqual(since17.filter((k) => used.has(k)), FACTS ? ['GET fact_checkings#index', 'PATCH fact_checkings#update', 'GET facts#index', 'POST facts#create',
      'PATCH facts#update', 'DELETE facts#destroy'] : [], 'build 55-44 step 2: the facts item');
    // 1.8.1 (c:226, c:244): two more routes, both called by the questions editor since build 55-52 (above).
    const since18 = ['GET dayphases#index', 'GET languages#index'];
    assert.deepEqual(contract.routes.filter((r) => [226, 244].includes(r.line)).map(routeKey), since18);
    assert.deepEqual(since18.filter((k) => used.has(k)), since18, 'build 55-52: the Add form');
    assert.equal(contract.routes.length, 55, 'every route of the table is one of the lists above or of 1.3.1');
    const notYet = added.filter((k) => !['POST responses#why_because', 'GET summaries#index', 'POST summaries#create', 'GET responses#index', 'POST responses#continue_chat',
      ...(WEB_OFFERINGS ? ['GET web_offerings#index'] : [])].includes(k));
    assert.deepEqual(notYet, WEB_OFFERINGS ? ['GET tags#index'] : ['GET tags#index', 'GET web_offerings#index']);
    assert.deepEqual(notYet.filter((k) => used.has(k)), []);
    const kinds = {};
    for (const { r } of all) kinds[r.kind] = (kinds[r.kind] || 0) + 1;
    assert.ok(kinds.front > 0 && kinds.api > 0 && kinds.signout === 1, JSON.stringify(kinds));
    t.diagnostic(`recorded ${all.length} requests: ${JSON.stringify(kinds)}`);
    t.diagnostic(`routes used: ${[...used].map(([k, n]) => `${k} x${n}`).join(', ')}`);
    t.diagnostic(`contract routes the frontend never calls: ${contract.routes.map(routeKey).filter((k) => !used.has(k)).join(', ')}`);
  });

  test('rule: no query param the contract does not show for that route (the params section documents only analytics_data\'s; the ones shown only with a sample are the next rule\'s)', async () => {
    const extra = new Map();
    for (const { e, r } of await checked()) {
      if (!r.undocumented.length) continue;
      const u = new URL(e.url);
      const key = `${e.method} ${u.pathname.replace(/\/\d+(?=$|\.|\/)/g, '/:id')} ?${r.undocumented.join('&')}`;
      extra.set(key, (extra.get(key) || 0) + 1);
    }
    assert.deepEqual([...extra].map(([k, n]) => `${k} (x${n})`), []);
  });

  // Owner question 75: may the page send the params the text shows only in a sample URL or prose? Answered on 11 Nov
  // 2026 (with the backend's answer 85): each is sent once its route is called, and then moves to "confirmedQuery"
  // (summaries' with build 55-37 P7, responses' with P8, web_offerings' with build 55-39): none is left, so nothing is
  // reported here any more. GET suggested_offerings' ?place_id (c:902) was the known gap here until
  // the backend's answer to question 85 (11 Nov 2026) made it required: it is the query rule's now. 2.0.0: GET /facts'
  // ?place_id, shown only by the pagination example (c:320), is marked "illustration" in the fixture and is not
  // "missingShown" (the checker's self-test above pins that it is the one such field); every other one still is.
  test('rule (owner question 75 open): no query param that the contract shows only with a sample is sent, and none is left out (GET suggested_offerings\' ?place_id is required since 11 Nov 2026: not on this list any more)', async () => {
    const sent = new Map();
    const left = new Map();
    for (const { r } of await checked()) {
      const count = (map, names) => {
        const key = `${routeKey(r.route)} ?${names.join('&')}`;
        map.set(key, (map.get(key) || 0) + 1);
      };
      if (r.sampleOnly.length) count(sent, r.sampleOnly);
      if (r.missingShown.length) count(left, r.missingShown);
    }
    assert.deepEqual([...sent].map(([k, n]) => `${k} (x${n})`), []);
    assert.deepEqual([...left].map(([k, n]) => `${k} (x${n})`), []);
  });

  test('probe (backend\'s answer to question 85, 11 Nov 2026): a business id typed into the address, another company\'s or an unknown one, never reaches GET /suggested_offerings', { timeout: 120000 }, async (t) => {
    const { mock, page } = await fresh(t);
    const probe = [];
    const token = makeJwt(2);
    const foreign = await mock.seedPlace(makeJwt(1), uniq('Another company hotel')); // company 1's, not The Ned's company
    const tag = { journey: 'probe', step: 'sign in', token, origins: new Set([mock.base]) };
    t.after(recordRequests(page, probe, tag));
    const suggested = () => probe.filter((e) => checkRequest(e).route?.action === 'suggested_offerings#index');
    await page.goto(`${mock.base}${contract.auth.entry.path}?token=${token}`);
    await chart(page, { place: 12 }); // the card asks before the chart (show() draws it, then loads the chart)
    assert.deepEqual(suggested().map((e) => new URL(e.url).search), ['?place_id=12'], 'The Ned, the business on screen');
    const mark = probe.length;
    for (const path of [`/admin/hotels/${foreign.id}/offers`, `/admin/analytics?place=${foreign.id}`, '/admin/hotels/999999/offers', '/admin/analytics?place=999999']) {
      tag.step = path;
      await page.goto(`${mock.base}${path}`);
      await page.waitForText('Business not found', { timeout: LONG });
    }
    assert.deepEqual(probe.slice(mark).filter((e) => checkRequest(e).route?.action === 'suggested_offerings#index').map(describeRequest), []);
    assert.deepEqual(probe.flatMap((e) => checkRequest(e).problems.map((p) => `${describeRequest(e)} -> ${p.msg}`)), []);
    assertNoJsErrors(page);
  });

  test('probe: a 22-digit hotel id typed into the address must not reach the API as "1e+21"', { timeout: 120000 }, async (t) => {
    const { mock, page } = await fresh(t);
    const probe = [];
    const token = makeJwt(2);
    t.after(recordRequests(page, probe, { journey: 'probe', step: 'offers deep link', token, origins: new Set([mock.base]) }));
    await page.goto(`${mock.base}${contract.auth.entry.path}?token=${token}`);
    await page.waitForText('The Ned', { timeout: LONG });
    await page.goto(`${mock.base}/admin/hotels/1${'0'.repeat(21)}/offers`);
    await page.waitForText('Business not found', { timeout: LONG });
    const bad = probe.flatMap((e) => checkRequest(e).problems.filter((p) => p.rule === 'id').map((p) => `${describeRequest(e)} -> ${p.msg}`));
    assert.deepEqual(bad, []);
  });
});
