// Golden samples, contract 2.0.0 (the 1.3.1 samples, with website_url in places and own / tags in questions, plus four
// new ones since 1.5.0: responses, summaries, tags, web_offerings; 1.5.1: question_id, llm_id and category in
// every responses row, and the note that lists the categories under that sample; 1.6.0: three new samples, districts,
// point_categories and points, offering_id in the responses rows and in the summaries' nested response, the
// category note with existing_offering and weighted_offering, a geo question in GET /questions and the full question
// object in GET /analytics_data/:id; 1.7.0 (build 55-44): two new samples, fact_checkings and facts, the "facts:" params
// block and the block headed "POST /api/v2/fact_checkings/:id" whose route the table has only as PATCH / PUT; 1.8.1:
// two new samples, dayphases and languages, the question params :language_id and :dayphase_id, language / dayphase /
// wdays in every question, an image in every point category; 2.0.0 (build 55-69): /api/v2/, /admin/, no "air_", and
// the pagination section (c:295-320) with its example GET /facts?place_id=42&page=2&per_page=20).
// "c:N" is a line of the 2.0.0 text. The analytics page gets the contract's sample responses for
// /places, /offerings, /questions, /llms, /suggested_offerings, /analytics_data.json and /analytics_data/1.json (with
// its "findings"), and the new place form gets /categories, served verbatim from the contract text with page.route;
// both must show exactly what those samples imply. First, a check that contract-2.0.0.json is the contract text in
// machine-readable form: every quote verbatim, the route table, the params (blocks headed by a route included), the
// query params shown only in sample URLs (three of them confirmed since: suggested_offerings' ?place_id, required by
// the backend's answer to question 85 of 11 Nov 2026, summaries' ?question_id, sent since build 55-37 P7, and
// responses' ?question_id, sent since build 55-37 P8, both by owner's decision 75 and that answer), the prose
// replies, the samples, and the samples that contradict each other.
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { e2eSuite, assertNoJsErrors, makeJwt } from '../e2e/fixture.js';
import { waitChart, clickPoint, readDialog, pickCategory } from '../e2e/ui.js';
import { WEB_OFFERINGS, FACTS } from '../../ai-connect/texts.js';
import {
  contract, contractLines, CONTRACT_TEXT, quotes, textAt, sampleText, jsonBlocks, shapeProblems, nestedRecords, matchRoute, checkRequest,
  querySpec, confirmedSpec, sampleOnlySpec, paginationSpec, routeKey, header, patient, LONG,
} from './check.js';

const S = contract.samples;
const sample = (key) => S[key].body;
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
const lines = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const SAMPLE_ONLY = Object.fromEntries(Object.entries(contract.sampleOnly).filter(([k]) => k !== '$comment'));
const CONFIRMED = Object.fromEntries(Object.entries(contract.confirmedQuery).filter(([k]) => k !== '$comment'));
// The backend's answer to question 85, relayed by the owner on 11 Nov 2026, verbatim.
const ANSWER_85 = 'Параметр ранее не был указан, но теперь появился и он строгий. Без него 500 или 404. Вобщем его всегда надо передавать. Строго.';

describe('contract-2.0.0.json is the contract text in machine-readable form', () => {
  test('version: line 1 names exactly this file (since 1.7.0; the version comes from the file name), and is a verbatim quote; 2.0.0: the changes of lines 3-9 quoted', () => {
    const file = contract.source.split('/').pop();
    assert.equal(file, `${contract.contract}.txt`);
    assert.equal(contract.version.value, contract.contract.match(/-contract-(\d+\.\d+\.\d+)-/)[1]);
    assert.equal(contract.version.value, '2.0.0');
    assert.equal(file, 'ai-connect-api-v2-contract-2.0.0-202612111640.txt');
    assert.equal(Object.hasOwn(contract.version, 'typoPrefix'), false, 'no typo to tolerate');
    assert.equal(contractLines[0], `Версия контракта: ${file}`, 'as written; no tolerance');
    assert.deepEqual({ quote: contract.version.quote, line: contract.version.line }, { quote: contractLines[0], line: 1 });
    assert.equal(Object.hasOwn(contract.version, 'headerSays'), false, 'the 1.3.1 typo (another file named on line 1) is not back');
    // 2.0.0 (c:3-9): the breaking changes, as the text lists them: the base path, no "air" prefix, uploads.
    assert.deepEqual(contract.changes.line, [3, 9]);
    assert.ok(textAt(4).endsWith('базовый путь: /api/v2/...'));
    assert.ok(textAt(5).includes('(air_place_id -> place_id,') && textAt(5).includes('(/uploads/air/... -> /uploads/...)'));
    assert.ok(textAt(8).startsWith('- пагинация (page, per_page, заголовки X-*) сохранена без изменений'));
    // Not one "air_" name or "/api/air/" path is left in the text (only the change list names the old ones).
    assert.deepEqual(contractLines.map((l, i) => [i + 1, l]).filter(([n, l]) => n > 9 && /\bair_|\/api\/air\/|\/uploads\/air\/|\/ai-connect\//.test(l)), []);
  });

  test('every "quote" is the verbatim text at its "line"', () => {
    const all = quotes();
    assert.ok(all.length >= 120, `${all.length} quotes`);
    const wrong = all.filter(({ quote, line }) => JSON.stringify(textAt(line)) !== JSON.stringify(quote)).map(({ where, line }) => `${where} (line ${line})`);
    assert.deepEqual(wrong, []);
  });

  test('routes: exactly the route table, in its order, method / path / action / defaults as written, a trailing "#…" comment apart (lines 221-292)', () => {
    const table = contractLines.map((s, i) => [s, i + 1]).filter(([s]) => /^(GET|POST|PATCH|PUT|DELETE)\s+\/api\/\S+\s+\S+#\S+\s+\{/.test(s));
    assert.equal(table.length, 55, '1.6.0 had 41; 1.7.0 adds 12 (c:230-242); 1.8.1 two (c:226, c:244)');
    // 1.5.0: responses (c:279-281), summaries (c:287-288), tags (c:290) and web_offerings (c:292) are new;
    // suggested_offerings#index (c:285) is the 1.3.0 route, now between them. 1.6.0: existing_offering and
    // weighted_offering (c:282-283) after why_because.
    assert.deepEqual(contract.routes.filter((r) => r.line >= 279).map(routeKey), [
      'GET responses#index', 'POST responses#continue_chat', 'POST responses#why_because', 'POST responses#existing_offering',
      'POST responses#weighted_offering', 'GET suggested_offerings#index', 'GET summaries#index', 'POST summaries#create', 'GET tags#index',
      'GET web_offerings#index',
    ]);
    // 1.7.0 (c:230-242): fact_checkings index / show / update (PATCH and PUT, no POST) and the full facts resource,
    // between districts and llms, as the table lists them.
    assert.deepEqual(contract.routes.filter((r) => r.line >= 230 && r.line <= 242).map((r) => [r.line, routeKey(r), r.body, r.response]), [
      [230, 'GET fact_checkings#index', null, 'fact_checkings#index'], [231, 'GET fact_checkings#show', null, null],
      [232, 'PATCH fact_checkings#update', 'fact_checkings#update', null], [233, 'PUT fact_checkings#update', 'fact_checkings#update', null],
      [235, 'GET facts#index', null, 'facts#index'], [236, 'POST facts#create', 'facts', null], [237, 'GET facts#new', null, null],
      [238, 'GET facts#edit', null, null], [239, 'GET facts#show', null, null], [240, 'PATCH facts#update', 'facts', null],
      [241, 'PUT facts#update', 'facts', null], [242, 'DELETE facts#destroy', null, null],
    ]);
    // 1.8.1 (c:226, c:244): GET /dayphases after categories, GET /languages after facts, index only, each with its sample.
    assert.deepEqual(['dayphases#index', 'languages#index'].map((a) => contract.routes.find((r) => r.action === a)).map((r) => [r.method, r.path, r.line, r.query, r.body, r.response]),
      [['GET', '/api/v2/dayphases(.:format)', 226, null, null, 'dayphases#index'], ['GET', '/api/v2/languages(.:format)', 244, null, null, 'languages#index']]);
    assert.deepEqual(['dayphases', 'languages'].map((x) => [matchRoute('GET', `/api/v2/${x}.json`).route?.action, matchRoute('POST', `/api/v2/${x}`).samePath]),
      [['dayphases#index', ['GET']], ['languages#index', ['GET']]]);
    assert.equal(contract.routes.some((r) => r.method === 'POST' && r.path.startsWith('/api/v2/fact_checkings')), false, 'no POST route for fact checkings');
    // Rails order: /facts/new before /facts/:id, so GET /facts/new is facts#new, not facts#show with id "new".
    assert.equal(matchRoute('GET', '/api/v2/facts/new').route.action, 'facts#new');
    assert.equal(matchRoute('GET', '/api/v2/facts/7').route.action, 'facts#show');
    assert.deepEqual(matchRoute('POST', '/api/v2/fact_checkings/7').samePath, ['GET', 'PATCH', 'PUT']);
    // 1.6.0: GET districts (c:228), point_categories (c:257) and points (c:259).
    assert.deepEqual(['districts#index', 'point_categories#index', 'points#index'].map((a) => contract.routes.find((r) => r.action === a)).map((r) => [r.method, r.line, r.response]),
      [['GET', 228, 'districts#index'], ['GET', 257, 'point_categories#index'], ['GET', 259, 'points#index']]);
    assert.deepEqual(contract.routes.map((r) => r.line), table.map(([, n]) => n));
    for (const r of contract.routes) {
      // 1.6.0 (c:282-283): a Ruby comment after the defaults names the page's button; kept in "comment".
      const hash = r.quote.indexOf('    #');
      const [method, path, action, ...defaults] = (hash < 0 ? r.quote : r.quote.slice(0, hash)).trim().split(/\s+/);
      assert.deepEqual({ method: r.method, path: r.path, action: r.action, defaults: r.defaults, comment: r.comment },
        { method, path, action, defaults: defaults.join(' '), comment: hash < 0 ? undefined : r.quote.slice(hash).trim() }, r.quote);
    }
    assert.deepEqual(contract.routes.filter((r) => r.comment).map((r) => [r.action, r.comment]), [
      ['responses#existing_offering', '#кнопка "как в накопленных ответах воспринимается оффер"'],
      ['responses#weighted_offering', '#кнопка "как ИИ воспринимает оффер по своим весам"'],
    ]);
  });

  test('params: the blocks under "Параметры для ресурсов/эндпоинтов", headed by a resource or (1.5.0) by a route; required exactly where the text says so (lines 330-381)', () => {
    const from = contractLines.indexOf('Параметры для ресурсов/эндпоинтов:');
    const to = contractLines.indexOf('Образцы ответов:');
    assert.ok(from > 0 && to > from);
    const text = {};
    const head = {}; // block -> its header line
    const prose = {}; // block -> its prose lines (1.5.0: the reply of a route-headed block)
    const stray = [];
    let current = null;
    contractLines.slice(from + 1, to).forEach((s, i) => {
      const n = from + 2 + i;
      if (!s.trim()) {
        current = null; // a blank line ends a block
        return;
      }
      const resource = s.match(/^(\w+):\s*$/);
      // 1.5.0 (c:358, c:362, c:375; 1.6.0 also c:366, c:370): "METHOD /api/v2/..." heads a block of that route's own params; read as a
      // resource block, its fields would join the block above (question).
      const routeHead = s.match(/^(GET|POST|PATCH|PUT|DELETE) (\/api\/v2\/\S+)\s*$/);
      if (resource || routeHead) {
        // 1.7.0 (c:379): "PATCH /api/v2/fact_checkings/:id" heads a block (POST in 1.7.0) and the table has PATCH
        // and PUT (c:232-233): the block is the fixture's "fact_checkings#update", its header keeping the method as written
        // (checked below); every other route head names a route of the table, method and path.
        const samePath = (r) => r.path.replace('(.:format)', '') === routeHead[2];
        const key = resource ? resource[1]
          : contract.routes.find((r) => r.method === routeHead[1] && samePath(r))?.action
            ?? (Object.entries(contract.params).find(([, spec]) => spec.header?.line === n && spec.header?.method === routeHead[1])?.[0]);
        assert.ok(key, `line ${n}: "${s}" heads a resource or a route of the table`);
        current = key;
        text[key] = {};
        head[key] = n;
        return;
      }
      const field = s.match(/^\s+:(\w+),?\s*(.*)$/);
      if (field && current) text[current][field[1]] = field[2];
      else if (current) (prose[current] ||= []).push(n);
      else stray.push(n);
    });
    assert.deepEqual(stray, [], 'every line of the section belongs to a block');
    const json = Object.fromEntries(Object.entries(contract.params).filter(([k]) => k !== '$comment'));
    assert.deepEqual(Object.keys(json), Object.keys(text));
    for (const [block, spec] of Object.entries(json)) {
      assert.deepEqual(Object.keys(spec.fields), Object.keys(text[block]), block);
      assert.equal(spec.header?.line ?? spec.line, head[block], `${block}: its header line`);
      for (const [name, f] of Object.entries(spec.fields)) {
        const note = text[block][name];
        const always = f.const !== undefined && note.includes(`всегда передаем значение "${f.const}"`);
        assert.equal(f.required, note.includes('*обязательно') || always, `${block}.${name}: "${note}"`);
        if (f.const !== undefined) assert.ok(always, `${block}.${name}: the constant comes from the text`);
      }
    }
    // 1.5.0: place gains the optional :website_url (c:349); question is text + offering_id (required) and active
    // (optional, c:351-354); 1.8.1 adds :language_id, required, and :dayphase_id, optional (c:355-356), each typed by
    // its column (questions.language_id null: false, dayphase_id nullable: c:152-153).
    assert.deepEqual(Object.keys(text.place), ['title', 'category_id', 'notes', 'website_url']);
    assert.equal(text.place.website_url, '');
    assert.deepEqual({ column: contract.params.place.fields.website_url.column, typeFrom: contract.params.place.fields.website_url.typeFrom.line }, { column: null, typeFrom: 715 });
    assert.ok(textAt(715).includes('"website_url": '));
    assert.deepEqual(Object.keys(text.question), ['text', 'offering_id', 'active', 'language_id', 'dayphase_id']);
    assert.equal(text.question.active, '');
    assert.deepEqual([text.question.language_id, text.question.dayphase_id], ['*обязательно', '']);
    assert.deepEqual(['language_id', 'dayphase_id'].map((k) => pick(contract.params.question.fields[k], ['required', 'type', 'line', 'column'])), [
      { required: true, type: 'integer', line: 355, column: { quote: '    t.bigint "language_id", null: false', line: 152 } },
      { required: false, type: 'integer', line: 356, column: { quote: '    t.bigint "dayphase_id"', line: 153 } },
    ]);
    assert.equal(contract.params.question.root, 'question');
    assert.deepEqual({ required: contract.params.question.fields.active.required, type: contract.params.question.fields.active.type },
      { required: false, type: 'boolean' });
    // 1.6.0: questions gains point_id (c:151), the question params do not (c:351-354): no geo question is
    // created or moved by the page.
    assert.ok(textAt(151).includes('"point_id"'));
    assert.equal(Object.hasOwn(contract.params.question.fields, 'point_id'), false);
    // The five route-headed blocks: their own params, then one prose line that gives the reply.
    assert.deepEqual(text['responses#continue_chat'], { message: '*обязательно' });
    assert.deepEqual(text['responses#why_because'], { question_id: '*обязательно' });
    assert.deepEqual(text['responses#existing_offering'], { offering_id: '*обязательно' });
    assert.deepEqual(text['responses#weighted_offering'], { offering_id: '*обязательно', llm_id: '*обязательно' });
    assert.deepEqual(text['summaries#create'], { question_id: '*обязательно' });
    assert.deepEqual(prose, {
      'responses#continue_chat': [360], 'responses#why_because': [364], 'responses#existing_offering': [368], 'responses#weighted_offering': [373],
      'summaries#create': [377],
    });
    for (const block of Object.keys(prose)) {
      const route = contract.routes.find((r) => r.action === block);
      const spec = contract.params[block];
      assert.equal(route.body, block, `${block}: the route takes this block as its body`);
      // Flat or wrapped is not in the text: flat, by the backend's answer to question 87 (11 Nov 2026), named in `flat`.
      assert.equal(spec.root, null, block);
      assert.match(spec.flat, /question 87 \(11 Nov 2026\).*плоское без вложенности/, block);
      assert.equal(route.reply, block);
      assert.equal(contract.replies[block].line, prose[block][0]);
    }
    assert.equal(contract.params['responses#continue_chat'].fields.message.column, null, 'message has no column');
    // 1.7.0, "facts:" (c:336-339): title and place_id required, description optional; 1.7.1: each has its
    // column (facts, c:65-71), and the GET /facts sample shows it; wrapped in "fact" (backend answer 124).
    assert.deepEqual(text.facts, { title: '*обязательно', description: '', place_id: '*обязательно' });
    const facts = contract.params.facts;
    assert.deepEqual([facts.root, facts.line, facts.in], ['fact', 336, 'body']);
    assert.match(facts.rootComment, /^The text heads the block "facts:" \(line 336\), plural.*Judgement call 55-44/);
    assert.deepEqual(Object.entries(facts.fields).map(([k, f]) => [k, f.required, f.type, f.column.line, f.typeFrom.line]),
      [['title', true, 'string', 67, 575], ['description', false, ['string', 'null'], 68, 574], ['place_id', true, 'integer', 66, 572]]);
    assert.equal(facts.fields.title.nonBlank, true);
    for (const f of Object.values(facts.fields)) assert.ok(f.typeFrom.line > S['facts#index'].line[0] && f.typeFrom.line < S['facts#index'].line[1], 'typed by the facts sample');
    // 1.7.1, the block headed "PATCH /api/v2/fact_checkings/:id" (c:379-381; 1.7.0 said POST): status required, one of the two values the
    // line names, comment optional; no reply line. The body of PATCH / PUT (c:232-233),
    // flat (judgement call 55-44, after the backend's answer 87 about the other route-headed blocks).
    assert.deepEqual(text['fact_checkings#update'], { status: "*обязательно, передается 'approved' или 'rejected', в зависимости от нажатой кнопки", comment: '' });
    const fc = contract.params['fact_checkings#update'];
    assert.deepEqual(fc.header, { quote: 'PATCH /api/v2/fact_checkings/:id', line: 379, method: 'PATCH', routes: ['PATCH', 'PUT'] });
    assert.deepEqual(contract.routes.filter((r) => r.body === 'fact_checkings#update').map((r) => r.method), fc.header.routes);
    assert.equal(fc.root, null);
    assert.match(fc.flat, /judgement call 55-44.*question 87 \(11 Nov 2026\).*плоское без вложенности/);
    assert.match(fc.headerComment, /headed PATCH.*backend answer 123/);
    assert.deepEqual(fc.fields.status.values, ['approved', 'rejected']);
    assert.ok(textAt(380).includes("'approved' или 'rejected'"));
    assert.deepEqual([fc.fields.status.required, fc.fields.comment.required, fc.fields.comment.type], [true, false, 'string']);
    assert.equal(Object.hasOwn(prose, 'fact_checkings#update'), false, 'no reply line');
    assert.equal(Object.hasOwn(contract.replies, 'fact_checkings#update'), false);
  });

  test('query params shown in the text: every "/api/v2/<path>?<name>=" (mid-line with a placeholder, ".json?" too) is a params-section query param, a pagination param (2.0.0: page and per_page on the eight routes c:297-304 list), a confirmed one ("confirmedQuery": suggested_offerings\' place_id, backend\'s answer to question 85 of 11 Nov 2026; summaries\' question_id, owner\'s decision 75 with that answer, build 55-37 P7; responses\' question_id, the same, build 55-37 P8, and since 1.6.0 its offering_id, documented by the text itself, one of the two required; web_offerings\' place_id, the same, build 55-39 "From your website") or listed in "sampleOnly" (2.0.0: GET /facts\' place_id, shown only by the pagination example, c:320), with exactly its lines', () => {
    const shown = {}; // action -> name -> [{line, value}]
    contractLines.forEach((s, i) => {
      for (const m of s.matchAll(/(\/api\/v2\/[\w/.]+)\?(\S+)/g)) {
        const { route } = matchRoute('GET', m[1]);
        assert.ok(route, `line ${i + 1}: ${m[1]} is a GET route`);
        for (const [name, value] of new URLSearchParams(m[2])) ((shown[route.action] ||= {})[name] ||= []).push({ line: i + 1, value });
      }
    });
    // The two forms that a line-start or path-only pattern would miss: c:377 mid-line, after a double space, with the
    // placeholder "<5>"; c:1179 with ".json?".
    assert.deepEqual(shown['summaries#index'], { question_id: [{ line: 377, value: '<5>' }, { line: 1036, value: '5' }] });
    assert.ok(textAt(377).includes('опрашивать  /api/v2/summaries?question_id=<5> и'));
    assert.deepEqual(Object.keys(shown['analytics#index']), ['place_id', 'question_id', 'llm_id']);
    assert.ok(textAt(1179).includes('/api/v2/analytics_data.json?'));
    // 1.6.0: GET /responses is shown in two forms on two label lines (c:720 "(стандарт)", c:721 "или …").
    assert.deepEqual(shown['responses#index'], { question_id: [{ line: 720, value: '5' }], offering_id: [{ line: 721, value: '42' }] });
    for (const occurrences of Object.values(shown).flatMap((x) => Object.values(x))) {
      for (const { line, value } of occurrences) assert.match(value, /^(\d+|<\d+>)$/, `line ${line}: an integer or its placeholder`);
    }
    // Documented by the params section: only analytics_data's three, all shown on line 1179.
    const documented = Object.fromEntries(contract.routes.filter((r) => querySpec(r)).map((r) => [r.action, Object.keys(querySpec(r).fields)]));
    assert.deepEqual(documented, { 'analytics#index': ['place_id', 'question_id', 'llm_id'] });
    // 2.0.0 (c:295-320): page and per_page, optional, on the eight listed routes; the example (c:320) shows them on GET
    // /facts, with place_id. A route the section lists takes them; none other does.
    const paged = Object.fromEntries(contract.routes.filter((r) => paginationSpec(r)).map((r) => [r.action, Object.keys(paginationSpec(r).fields)]));
    assert.deepEqual(Object.keys(paged), ['analytics#index', 'fact_checkings#index', 'facts#index', 'offerings#index', 'questions#index', 'responses#index',
      'suggested_offerings#index', 'web_offerings#index'], 'route-table order');
    assert.deepEqual(contract.pagination.routes.map((r) => [r.action, r.line]), [['responses#index', 297], ['analytics#index', 298], ['questions#index', 299],
      ['fact_checkings#index', 300], ['facts#index', 301], ['offerings#index', 302], ['suggested_offerings#index', 303], ['web_offerings#index', 304]], 'the text\'s order');
    assert.ok(Object.values(paged).every((names) => JSON.stringify(names) === '["page","per_page"]'));
    assert.deepEqual(Object.values(contract.pagination.fields).map((f) => [f.required, f.type, f.line]), [[false, 'integer', 306], [false, 'integer', 307]]);
    assert.deepEqual(shown['facts#index'], { place_id: [{ line: 320, value: '42' }], page: [{ line: 320, value: '2' }], per_page: [{ line: 320, value: '20' }] });
    assert.equal(textAt(320), contract.pagination.example.quote);
    // The rest of the text's query params, each with every line that shows it.
    const derived = {};
    for (const [action, names] of Object.entries(shown)) {
      for (const [name, occurrences] of Object.entries(names)) {
        if (!documented[action]?.includes(name) && !paged[action]?.includes(name)) (derived[action] ||= {})[name] = occurrences.map((o) => o.line);
      }
    }
    assert.deepEqual(derived, {
      'facts#index': { place_id: [320] },
      'responses#index': { question_id: [720], offering_id: [721] },
      'suggested_offerings#index': { place_id: [902] },
      'summaries#index': { question_id: [377, 1036] },
      'web_offerings#index': { place_id: [1078] },
    });
    // Split between the confirmed ones (11 Nov 2026, the backend's answer to question 85: suggested_offerings'
    // place_id; owner's decision 75 with that answer: summaries' question_id, lines 377 and 1036, build 55-37 P7,
    // responses' question_id, line 720, build 55-37 P8, and web_offerings' place_id, line 1078, build 55-39; 1.6.0:
    // responses' offering_id, line 721, documented by line 722) and
    // the sample-only ones (2.0.0: GET /facts' place_id, shown by the pagination example, line 320; none was left since
    // web_offerings' was confirmed): together exactly the derived set, none in both, and none in the params section.
    const listed = (section) => Object.fromEntries(Object.entries(section).map(([action, spec]) => [action,
      Object.fromEntries(Object.entries(spec.fields).map(([name, f]) => [name, f.shownBy.map((x) => x.line)]))]));
    const confirmed = listed(CONFIRMED);
    const sampleOnly = listed(SAMPLE_ONLY);
    assert.deepEqual(confirmed, {
      'suggested_offerings#index': { place_id: [902] }, 'summaries#index': { question_id: [377, 1036] },
      'responses#index': { question_id: [720], offering_id: [721] }, 'web_offerings#index': { place_id: [1078] },
    });
    assert.deepEqual(sampleOnly, { 'facts#index': { place_id: [320] } });
    assert.deepEqual(SAMPLE_ONLY['facts#index'].fields.place_id.column, { quote: '    t.bigint "place_id", null: false', line: 66 }, 'facts.place_id');
    // Lead's decision (build to 2.0.0): c:320 illustrates pagination, it is not a sample address of GET /facts; the
    // question stays open with the backend, and the page keeps GET /facts without params (judgement call 55-44).
    assert.equal(SAMPLE_ONLY['facts#index'].fields.place_id.illustration, true, 'facts.place_id: an illustration');
    assert.equal(SAMPLE_ONLY['facts#index'].fields.place_id.$comment,
      'open question to the backend: does GET /facts take ?place_id? Until answered the page keeps GET /facts without params (55-44)');
    const both = [];
    const union = structuredClone(sampleOnly);
    for (const [action, names] of Object.entries(confirmed)) {
      for (const [name, at] of Object.entries(names)) {
        if (union[action]?.[name] || documented[action]?.includes(name)) both.push(`${action}.${name}`);
        (union[action] ||= {})[name] = at;
      }
    }
    assert.deepEqual(both, [], 'a param is in one place only');
    const sorted = (o) => Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]]));
    assert.deepEqual(sorted(union), sorted(derived));
    for (const [action, spec] of Object.entries(SAMPLE_ONLY)) {
      const route = contract.routes.find((r) => r.action === action);
      // Not documented (owner question 75): no route takes them as its "query", none is "required".
      assert.equal(route.query, null, action);
      assert.equal(confirmedSpec(route), null, action);
      for (const [name, f] of Object.entries(spec.fields)) {
        assert.equal(Object.hasOwn(f, 'required'), false, `${action}.${name}`);
        assert.equal(Object.hasOwn(f, 'confirmedBy'), false, `${action}.${name}`);
        assert.equal(f.type, 'integer', `${action}.${name}`);
        // "illustration" (2.0.0) only for a field that no sample label or prose shows: the pagination example alone.
        if (Object.hasOwn(f, 'illustration')) {
          assert.equal(f.illustration, true, `${action}.${name}`);
          assert.ok(f.shownBy.length > 0 && f.shownBy.every((by) => by.kind === 'paginationExample'), `${action}.${name}: shown by the pagination example only`);
        }
        for (const by of f.shownBy) {
          if (by.kind === 'sampleLabel') assert.ok([S[route.response].label.line].flat().includes(by.line), `${action}.${name}: the label of its sample`);
          else if (by.kind === 'paginationExample') assert.deepEqual({ quote: by.quote, line: by.line }, pick(contract.pagination.example, ['quote', 'line']), `${action}.${name}`);
          else assert.deepEqual([by.kind, by.line], ['prose', contract.replies['summaries#create'].line]);
        }
      }
    }
    // Build 55-37 P7 (owner's decision 79, 12 Nov 2026): summaries' ?question_id is sent, always (owner's decision
    // 75 answered as recommended by the backend's answer to question 85): required, an integer, shown in prose (c:377,
    // the POST's reply line) and by its sample's label (c:1036), not in the params section; the answer quoted.
    const sums = contract.routes.find((r) => r.action === 'summaries#index');
    assert.equal(sums.query, null);
    assert.equal(querySpec(sums), null);
    assert.equal(confirmedSpec(sums), CONFIRMED['summaries#index']);
    const sf = confirmedSpec(sums).fields.question_id;
    assert.deepEqual(pick(sf, ['required', 'type', 'confirmedBy']),
      { required: true, type: 'integer', confirmedBy: { question: 85, date: '2026-11-11', who: 'backend (relayed by the owner)' } });
    assert.deepEqual(sf.shownBy.map((by) => [by.kind, by.line]), [['prose', 377], ['sampleLabel', 1036]]);
    assert.equal(sf.shownBy[0].line, contract.replies['summaries#create'].line);
    assert.equal(S[sums.response].label.line, 1036, 'the label of its sample');
    assert.deepEqual(sf.column, { quote: '    t.bigint "question_id", null: false', line: 192 }, '1.6.0: indented by 4 spaces now');
    assert.ok([confirmedSpec(sums).$comment].flat().some((c) => c.includes(`verbatim: "${ANSWER_85}"`) && c.includes("owner's decision 75")), 'the answer and the decision, quoted');
    // Build 55-37 P8 (owner's decision 80, 11 Nov 2026): responses' ?question_id is sent, always, the same way,
    // shown by its sample's label (c:720), not in the params section; the answer quoted. 1.6.0 (c:720-722): a second
    // form, ?offering_id (c:721), and the rule that one of the two is required (c:722, "oneOf"); neither is required
    // alone, offering_id is documented by the text itself ("documentedBy"), typed by responses.offering_id.
    const resp = contract.routes.find((r) => r.action === 'responses#index');
    assert.equal(resp.query, null);
    assert.equal(querySpec(resp), null);
    assert.equal(sampleOnlySpec(resp), null);
    assert.equal(confirmedSpec(resp), CONFIRMED['responses#index']);
    const rf = confirmedSpec(resp).fields.question_id;
    assert.deepEqual(pick(rf, ['required', 'type', 'confirmedBy']),
      { required: false, type: 'integer', confirmedBy: { question: 85, date: '2026-11-11', who: 'backend (relayed by the owner)' } });
    assert.deepEqual(rf.shownBy, [{ kind: 'sampleLabel', quote: '/api/v2/responses?question_id=5 (стандарт)', line: 720 }]);
    assert.deepEqual(S[resp.response].label.line, [720, 722], 'the label of its sample: three lines');
    assert.deepEqual(rf.column, { quote: '    t.bigint "question_id"', line: 165 });
    const of = confirmedSpec(resp).fields.offering_id;
    assert.deepEqual(pick(of, ['required', 'type', 'confirmedBy']), { required: false, type: 'integer', confirmedBy: undefined });
    assert.deepEqual(of.shownBy, [{ kind: 'sampleLabel', quote: textAt(721), line: 721 }]);
    assert.ok(textAt(721).startsWith('или /api/v2/responses?offering_id=42 (для получения списка ответов на запросы по existing_offering, weighted_offering)'));
    assert.deepEqual(of.documentedBy, { quote: 'один из параметров question_id ИЛИ offering_id передавать обязательно', line: 722 });
    assert.deepEqual(of.column, { quote: '    t.bigint "offering_id"', line: 177 });
    assert.deepEqual(confirmedSpec(resp).oneOf, { fields: ['question_id', 'offering_id'], quote: textAt(722), line: 722 });
    assert.ok([confirmedSpec(resp).$comment].flat().some((c) => c.includes(`verbatim: "${ANSWER_85}"`) && c.includes("owner's decision 75") && c.includes("owner's decision 80")), 'the answer and the decisions, quoted');
    // The confirmed one: still shown only by its sample's label (c:902) and not in the params section (so no route's
    // "query" names it), required and an integer by the backend's answer to question 85, quoted verbatim with its date.
    const route = contract.routes.find((r) => r.action === 'suggested_offerings#index');
    assert.equal(route.query, null);
    assert.equal(querySpec(route), null);
    assert.equal(confirmedSpec(route), CONFIRMED['suggested_offerings#index']);
    const f = confirmedSpec(route).fields.place_id;
    assert.deepEqual(pick(f, ['required', 'type', 'confirmedBy']),
      { required: true, type: 'integer', confirmedBy: { question: 85, date: '2026-11-11', who: 'backend (relayed by the owner)' } });
    assert.deepEqual(f.shownBy, [{ kind: 'sampleLabel', quote: '/api/v2/suggested_offerings?place_id=4', line: 902 }]);
    assert.equal(S[route.response].label.line, 902, 'the label of its sample');
    assert.deepEqual(f.column, { quote: '    t.bigint "place_id", null: false', line: 182 });
    assert.ok([confirmedSpec(route).$comment].flat().some((c) => c.includes(`verbatim: "${ANSWER_85}"`)), 'the answer, quoted');
    // Build 55-39 ("From your website", decision 83, behind the release gate WEB_OFFERINGS of texts.js): web_offerings'
    // ?place_id is sent, always, the same way: required, an integer, shown by its sample's label (c:1078), not in the
    // params section; the answer quoted. With the gate false the route is not called at all.
    const web = contract.routes.find((r) => r.action === 'web_offerings#index');
    assert.equal(web.query, null);
    assert.equal(querySpec(web), null);
    assert.equal(sampleOnlySpec(web), null);
    assert.equal(confirmedSpec(web), CONFIRMED['web_offerings#index']);
    const wf = confirmedSpec(web).fields.place_id;
    assert.deepEqual(pick(wf, ['required', 'type', 'confirmedBy']),
      { required: true, type: 'integer', confirmedBy: { question: 85, date: '2026-11-11', who: 'backend (relayed by the owner)' } });
    assert.deepEqual(wf.shownBy, [{ kind: 'sampleLabel', quote: '/api/v2/web_offerings?place_id=4', line: 1078 }]);
    assert.equal(S[web.response].label.line, 1078, 'the label of its sample');
    assert.deepEqual(wf.column, { quote: '    t.bigint "place_id", null: false', line: 212 }, '1.6.0: indented by 4 spaces now');
    assert.ok([confirmedSpec(web).$comment].flat().some((c) => c.includes(`verbatim: "${ANSWER_85}"`) && c.includes("owner's decision 75") && c.includes('WEB_OFFERINGS')), 'the answer, the decision and the gate, quoted');
    assert.deepEqual(Object.keys(CONFIRMED), ['suggested_offerings#index', 'summaries#index', 'responses#index', 'web_offerings#index'], 'the four');
  });

  test('replies: the five POSTs headed by a route answer what the prose says (lines 360, 364, 368, 373, 377): the keys as written, response_text typed by its nullable column (line 168)', () => {
    const posts = contract.routes.filter((r) => r.reply);
    assert.deepEqual(posts.map(routeKey), ['POST responses#continue_chat', 'POST responses#why_because', 'POST responses#existing_offering',
      'POST responses#weighted_offering', 'POST summaries#create']);
    // 1.6.0: existing_offering and weighted_offering answer as why_because does, word for word (c:364, c:368, c:373).
    assert.equal(textAt(368), textAt(364));
    assert.equal(textAt(373), textAt(364));
    for (const r of posts) {
      const spec = contract.replies[r.reply];
      const written = spec.quote.match(/\{([^}]*)\}/)[1].split(',').map((s) => s.trim().replace(/^:/, ''));
      assert.deepEqual(spec.fields, written, r.action);
      assert.deepEqual(Object.keys(spec.types), spec.fields, r.action);
      assert.equal(spec.types.id, 'integer');
      const params = Object.keys(contract.params[r.body].fields).length;
      assert.equal(contract.params[r.body].header.line + 1 + params, spec.line, `${r.action}: header, its params (${params}), then the reply`);
    }
    for (const key of ['responses#continue_chat', 'responses#why_because', 'responses#existing_offering', 'responses#weighted_offering']) {
      const spec = contract.replies[key];
      assert.deepEqual(spec.columns.response_text, { quote: '    t.text "response_text"', line: 168 });
      assert.deepEqual(spec.types.response_text, ['string', 'null'], 'no "null: false" on the column');
    }
    // c:377: "потом надо опрашивать  /api/v2/summaries?question_id=<5> и выбирать там по :id из json".
    assert.deepEqual(pick(contract.replies['summaries#create'].async, ['poll', 'pollQuery', 'pickBy']), { poll: 'summaries#index', pollQuery: 'question_id', pickBy: 'id' });
  });

  test('samples: one per JSON block of the text, right under the line that names it, with identical values', () => {
    assert.deepEqual(Object.values(S).map((s) => s.line), jsonBlocks().map((b) => [b.start, b.end]));
    assert.equal(Object.keys(S).length, 19);
    // 1.6.0: districts (c:422), point_categories (c:635) and points (c:663) are new, each under its own label. 1.7.0:
    // fact_checkings (c:432) and facts (c:568), between districts and llms. 1.8.1: dayphases (c:402) after categories,
    // languages (c:590) after facts.
    assert.deepEqual(Object.keys(S), ['categories#index', 'dayphases#index', 'districts#index', 'fact_checkings#index', 'facts#index', 'languages#index', 'llms#index', 'offerings#index', 'point_categories#index', 'points#index',
      'places#index', 'responses#index', 'questions#index', 'suggested_offerings#index', 'summaries#index', 'tags#index', 'web_offerings#index',
      'analytics#index', 'analytics#show']);
    for (const [key, s] of Object.entries(S)) {
      assert.deepEqual(JSON.parse(sampleText(key)), s.body, key);
      let above = s.line[0] - 2;
      while (!contractLines[above].trim()) above -= 1;
      // 1.6.0: two labels span lines, GET /responses' (c:720-722: two forms and the rule) and the popup's (c:1205-1206:
      // the old label and the geo note): the last of them is right above the block.
      assert.equal(above + 1, [s.label.line].flat().at(-1), `${key}: the line above the block names it`);
    }
    assert.deepEqual([S['responses#index'].label.line, S['analytics#show'].label.line], [[720, 722], [1205, 1206]]);
    assert.equal(textAt(1206), 'если в questions присутствует point - тип запроса был "гео" (задан из этой точки)');
    assert.deepEqual([S['dayphases#index'].label, S['dayphases#index'].line, S['languages#index'].label, S['languages#index'].line],
      [{ quote: '/api/v2/dayphases', line: 402 }, [403, 420], { quote: '/api/v2/languages', line: 590 }, [591, 606]]);
  });

  test('samples: keys (in order) and value types of every record are the declared field sets, nested records included (questions\' tags[], summaries\' response; 1.6.0: points\' district, place and point_category, the geo question\'s point)', () => {
    for (const [key, s] of Object.entries(S)) {
      assert.ok((s.shape.type === 'array' ? s.body : [s.body]).length > 0, key);
      assert.deepEqual(shapeProblems(s.body, s.shape).map((p) => `${key}${p}`), []);
    }
    // 1.5.0's nested specs are exercised by the samples: one tag on question 1, none on questions 2 and 7, one summary answer.
    assert.deepEqual(sample('questions#index').map((q) => nestedRecords(q, 'tags[]').length), [1, 0, 0]);
    assert.deepEqual(nestedRecords(sample('summaries#index')[0], 'response').map((r) => r.id), [95]);
    // A null element of a nested array is a record missing, not "nothing under it" (only a nullable plain key is that).
    const tagNull = { ...sample('questions#index')[0], tags: [null, ...sample('questions#index')[0].tags] };
    assert.deepEqual(shapeProblems([tagNull], S['questions#index'].shape), ['[0] tags[][0] not an object: null']);
    assert.deepEqual(shapeProblems({ ...sample('analytics#show'), findings: [null] }, S['analytics#show'].shape), ['[0] findings[][0] not an object: null']);
    assert.deepEqual(shapeProblems({ ...sample('analytics#show'), mentions: [null] }, S['analytics#show'].shape), ['[0] mentions[][0] not an object: null']);
    assert.deepEqual(shapeProblems([{ ...sample('summaries#index')[0], response: null }], S['summaries#index'].shape), []);
    assert.deepEqual(shapeProblems({ ...sample('analytics#show'), question: null }, S['analytics#show'].shape), ['[0] question=null is not "object"']);
    // place: website_url between title and updated_at (c:714-716), not in alphabetical order.
    assert.deepEqual(Object.keys(sample('places#index')[0]).slice(-3), ['title', 'website_url', 'updated_at']);
    // 1.5.1: every responses row ends with question_id, llm_id and category; 1.6.0 puts offering_id between
    // question_id and llm_id (c:730-733 … c:774-777), each typed by its column (c:163, c:165, c:166, c:177:
    // category, question_id and offering_id nullable, llm_id null: false). The summary's nested response
    // (c:1044-1054) gains the same four keys after response_text (c:1050-1053), category "summary".
    const items = S['responses#index'].shape.items;
    assert.deepEqual(items.fields.slice(-5), ['response_text', 'question_id', 'offering_id', 'llm_id', 'category']);
    assert.deepEqual(sample('responses#index').map((r) => Object.keys(r).slice(-4)), Array(5).fill(['question_id', 'offering_id', 'llm_id', 'category']));
    assert.deepEqual([730, 731, 732, 733, 741, 752, 763, 774].map((n) => textAt(n).trim()),
      ['"question_id": 5,', '"offering_id": 7,', '"llm_id": 1,', '"category": "question"', '"question_id": 5,', '"question_id": 5,', '"question_id": 5,', '"question_id": 5,']);
    for (const [name, line] of [['category', 163], ['question_id', 165], ['llm_id', 166], ['offering_id', 177]]) {
      assert.deepEqual(items.columns[name], { quote: textAt(line), line }, name);
      assert.ok(textAt(line).includes(`"${name}"`), name);
      const nullable = [items.types[name]].flat().includes('null');
      assert.equal(nullable, !textAt(line).includes('null: false'), `${name}: nullable exactly when its column is`);
    }
    assert.deepEqual([items.types.question_id, items.types.offering_id, items.types.llm_id, items.types.category],
      [['integer', 'null'], ['integer', 'null'], 'integer', ['string', 'null']]);
    const nested = S['summaries#index'].shape.items.nested.response;
    assert.deepEqual(nested.fields, ['id', 'base_response_id', 'created_at', 'request_text', 'response_text', 'question_id', 'offering_id', 'llm_id', 'category']);
    assert.deepEqual(Object.keys(sample('summaries#index')[0].response), nested.fields);
    assert.deepEqual(pick(sample('summaries#index')[0].response, ['question_id', 'offering_id', 'llm_id', 'category']),
      { question_id: 5, offering_id: null, llm_id: 1, category: 'summary' });
    assert.equal(Object.hasOwn(nested, 'values'), false, 'the nested response\'s category is not checked against the GET /responses note ("summary" is not in it)');
    // A category the note does not list is a problem; null is its column's (nullable), not a problem.
    const row = sample('responses#index')[0];
    assert.deepEqual(shapeProblems([{ ...row, category: 'why' }], S['responses#index'].shape),
      ['[0] category="why" is not one of ["question","continue_chat","why_because","existing_offering","weighted_offering"]']);
    assert.deepEqual(shapeProblems([{ ...row, category: 'summary' }], S['responses#index'].shape),
      ['[0] category="summary" is not one of ["question","continue_chat","why_because","existing_offering","weighted_offering"]'], '1.6.0: no longer listed');
    assert.deepEqual(shapeProblems([{ ...row, category: null }], S['responses#index'].shape), []);
    assert.deepEqual(shapeProblems([{ ...row, llm_id: null }], S['responses#index'].shape), ['[0] llm_id=null is not "integer"']);
    const { offering_id: _o, ...withoutOffering } = row;
    assert.equal(shapeProblems([withoutOffering], S['responses#index'].shape).length, 1, 'a 1.5.1 row (no offering_id) no longer fits');
  });

  // 1.6.0, the geo question (c:850-896; c:898 "*если присутствует point - тип запроса был "гео" (задан из этой точки)")
  // and the points it embeds, checked by "variants": a row with the key point has its own field set.
  test('1.6.0: GET /questions\' row 7 is a geo question with its own keys (point_id, point; no created_at / updated_at), the note under the sample says so; points, districts and point categories have the shapes their samples show (lat / lng as decimal strings)', () => {
    const qs = sample('questions#index');
    assert.deepEqual(qs.map((q) => [q.id, Object.hasOwn(q, 'point'), Object.hasOwn(q, 'point_id'), Object.hasOwn(q, 'created_at')]),
      [[1, false, false, true], [2, false, false, true], [7, true, true, false]]);
    const items = S['questions#index'].shape.items;
    // Rows 1 and 2 as in 1.5.1, then (1.8.1) language, dayphase when set, wdays.
    assert.deepEqual(items.fields, ['id', 'active', 'offering_id', 'own', 'tags', 'created_at', 'text', 'updated_at', 'language', 'dayphase', 'wdays']);
    assert.equal(items.variants.length, 1);
    const geo = items.variants[0];
    assert.equal(geo.when, 'point');
    assert.deepEqual(geo.fields.filter((k) => k !== 'dayphase'), Object.keys(qs[2]), 'row 7 has no time of day');
    assert.deepEqual(geo.fields, ['id', 'active', 'offering_id', 'point_id', 'own', 'point', 'tags', 'text', 'language', 'dayphase', 'wdays']);
    assert.deepEqual([items.optional, geo.optional], [['dayphase'], ['dayphase']]);
    assert.deepEqual(geo.columns.point_id, { quote: '    t.bigint "point_id"', line: 151 });
    assert.deepEqual([geo.types.point_id, geo.types.point], [['integer', 'null'], ['object', 'null']], 'nullable like its column');
    assert.deepEqual(S['questions#index'].note, { quote: '*если присутствует point - тип запроса был "гео" (задан из этой точки)', line: 898 });
    assert.equal(textAt(897), ']', 'the note is right under the closing bracket, prose, not a block');
    // A plain row with a point is checked as a geo row, and a geo row without one as a plain row: both are problems.
    assert.ok(shapeProblems([{ ...qs[0], point: null }], S['questions#index'].shape).some((p) => p.startsWith('[0] keys ')));
    const { point: _p, ...noPoint } = qs[2];
    assert.ok(shapeProblems([noPoint], S['questions#index'].shape).some((p) => p.startsWith('[0] keys ')));
    // The geo row's point is shaped like a GET /points row; a point with a numeric lat is a problem (decimal = string).
    const point = qs[2].point;
    assert.deepEqual(Object.keys(point), S['points#index'].shape.items.fields);
    assert.deepEqual(pick(point, ['id', 'place_id', 'point_category_id', 'lat', 'lng', 'place', 'title']),
      { id: 2, place_id: null, point_category_id: 2, lat: '51.507923', lng: '-0.12792', place: null, title: 'Трафальгарская площадь' });
    assert.deepEqual(shapeProblems([{ ...qs[2], point: { ...point, lat: 51.507923 } }], S['questions#index'].shape), ['[0] point[0] lat=51.507923 is not ["decimal","null"]']);
    assert.deepEqual(shapeProblems([{ ...qs[2], point: { ...point, district: null } }], S['questions#index'].shape), ['[0] point[0] district=null is not "object"']);
    // GET /points (c:663-704): one point with a place; the place embedded with website_url last (c:687), where GET
    // /places has it before updated_at (c:715).
    const [p1] = sample('points#index');
    assert.deepEqual(Object.keys(p1.place), ['id', 'category_id', 'company_id', 'created_at', 'notes', 'title', 'updated_at', 'website_url']);
    assert.notDeepEqual(Object.keys(p1.place), Object.keys(sample('places#index')[0]));
    for (const [name, line] of [['title', 126], ['point_category_id', 127], ['district_id', 128], ['place_id', 129], ['lat', 130], ['lng', 131]]) {
      const spec = S['points#index'].shape.items;
      assert.deepEqual(spec.columns[name], { quote: textAt(line), line }, name);
      assert.equal([spec.types[name]].flat().includes('null'), !textAt(line).includes('null: false'), `${name}: nullable exactly when its column is`);
    }
    assert.deepEqual(sample('districts#index').map((d) => [d.id, d.title]), [[1, 'city']]);
    assert.deepEqual(sample('point_categories#index').map((c) => [c.id, c.title]), [[1, 'place'], [2, 'famous']]);
    // The analytics question: the full question object, a geo one (c:1270-1316).
    const aq = sample('analytics#show').question;
    assert.deepEqual(Object.keys(aq), geo.fields.filter((k) => k !== 'dayphase'), 'no time of day (backend question 142)');
    assert.deepEqual(S['analytics#show'].shape.nested.question.fields, geo.fields);
    assert.deepEqual(shapeProblems({ ...sample('analytics#show'), question: { ...aq, point_id: null, point: null } }, S['analytics#show'].shape), [],
      'assumed for a question that is not geo: point_id null, point null (no sample shows one)');
  });

  // 1.8.1 (kept by 2.0.0): languages and dayphases (tables c:79-83, c:43-48; routes c:244, c:226; samples c:590-606,
  // c:402-420); every question carries its language, its dayphase only when it has one (c:899), and its wdays; every
  // point category an image.
  test('1.8.1: GET /languages and GET /dayphases have the shapes of their samples; a question has "language" always, "dayphase" only when set (in its place), "wdays" [{id, title}]; a point category ends with "image" {url, thumb: {url}}', () => {
    assert.deepEqual(sample('languages#index').map((l) => [l.id, l.code, l.title]), [[1, 'english', 'English'], [2, 'french', 'French']]);
    assert.deepEqual(sample('dayphases#index').map((d) => [d.id, d.title, d.from, d.to]), [[1, 'Morning', 8, 10], [2, 'Evening', 18, 22]]);
    for (const [key, cols] of [['languages#index', [['title', 80], ['code', 81]]], ['dayphases#index', [['title', 44], ['from', 45], ['to', 46]]]]) {
      const spec = S[key].shape.items;
      for (const [name, line] of cols) {
        assert.deepEqual(spec.columns[name], { quote: textAt(line), line }, `${key} ${name}`);
        assert.ok(textAt(line).includes(`"${name}", null: false`), `${key} ${name}: not null`);
      }
    }
    assert.equal(textAt(43), '  table "dayphases"');
    assert.equal(textAt(44).match(/^ */)[0].length, 6, 'dayphases\' columns are indented by 6 spaces, the other tables\' by 4');
    // The language of every question is a GET /languages row; question 1 has the dayphase "Morning", 2 and 7 none.
    const qs = sample('questions#index');
    assert.deepEqual(qs.map((q) => [q.id, q.language, q.dayphase ?? null, q.wdays.map((d) => d.title)]),
      [[1, sample('languages#index')[0], sample('dayphases#index')[0], []], [2, sample('languages#index')[0], null, ['friday', 'sunday']], [7, sample('languages#index')[0], null, []]]);
    assert.deepEqual(qs.map((q) => Object.hasOwn(q, 'dayphase')), [true, false, false]);
    assert.deepEqual([S['questions#index'].notes.map((n) => n.line), textAt(899), textAt(900)], [[899, 900],
      '*если присутствует dayphase - тип запроса был "dayphased" (задан в опеределенный промежуток времени)', '*language показывает на каком языке сформирован исходный вопрос']);
    assert.deepEqual([qs[1].wdays, textAt(842).trim(), textAt(846).trim()], [[{ id: 5, title: 'friday' }, { id: 7, title: 'sunday' }], '"title": "friday"', '"title": "sunday"']);
    assert.equal(textAt(821), '    "wdays" :[]', 'as written, a space before the colon (still JSON)');
    // "optional": absent is fine, present it sits between language and wdays; language and wdays are not optional.
    const shape = S['questions#index'].shape;
    const { dayphase: _d, ...noPhase } = qs[0];
    assert.deepEqual(shapeProblems([noPhase], shape), []);
    assert.deepEqual(shapeProblems([{ ...qs[1], dayphase: sample('dayphases#index')[1] }], shape), ['[0] keys ["id","active","offering_id","own","tags","created_at","text","updated_at","language","wdays","dayphase"] != ["id","active","offering_id","own","tags","created_at","text","updated_at","language","dayphase","wdays"]'], 'out of its place');
    const { language: _l, ...noLanguage } = qs[1];
    assert.ok(shapeProblems([noLanguage], shape).some((p) => p.startsWith('[0] keys ')), 'language is always there');
    assert.deepEqual(shapeProblems([{ ...qs[0], dayphase: null }], shape), ['[0] dayphase=null is not "object"'], 'absent, not null');
    assert.deepEqual(shapeProblems([{ ...qs[0], language: { ...qs[0].language, code: null } }], shape), ['[0] language[0] code=null is not "string"']);
    assert.deepEqual(shapeProblems([{ ...qs[0], dayphase: { ...qs[0].dayphase, from: '8' } }], shape), ['[0] dayphase[0] from="8" is not "integer"']);
    assert.deepEqual(shapeProblems([{ ...qs[1], wdays: [{ id: 5 }] }], shape), ['[0] wdays[][0] keys ["id"] != ["id","title"]']);
    assert.deepEqual(shapeProblems([{ ...qs[2], wdays: null }], shape), ['[0] wdays=null is not "array"']);
    // The question of GET /analytics_data/:id: the same three (dayphase absent there, backend question 142).
    const aq = sample('analytics#show').question;
    assert.deepEqual([aq.language, aq.wdays, Object.hasOwn(aq, 'dayphase')], [sample('languages#index')[0], [], false]);
    assert.deepEqual(shapeProblems({ ...sample('analytics#show'), question: { ...aq, wdays: [{ id: 'x', title: 'friday' }] } }, S['analytics#show'].shape),
      ['[0] question.wdays[][0] id="x" is not "integer"']);
    // Point categories: "image" last, {url, thumb: {url}}, under /uploads/ (2.0.0: no "air/"), wherever a category is.
    const images = [...sample('point_categories#index'), sample('points#index')[0].point_category, qs[2].point.point_category, aq.point.point_category];
    assert.deepEqual(images.map((c) => [c.id, Object.keys(c).at(-1), Object.keys(c.image), Object.keys(c.image.thumb)]),
      [1, 2, 1, 2, 2].map((id) => [id, 'image', ['url', 'thumb'], ['url']]));
    // Not the story: category 2 ("famous") has image 2 in GET /point_categories (c:655) but image 1 where a question's
    // point embeds it (c:877, c:1297).
    assert.deepEqual(images.map((c) => [c.id, c.image.url.match(/image\/(\d+)\//)[1]]), [[1, '1'], [2, '2'], [1, '1'], [2, '1'], [2, '1']]);
    assert.ok(images.every((c) => /^\/uploads\/point_category\/image\/\d+\/icon\.png$/.test(c.image.url) && c.image.thumb.url === c.image.url.replace('/icon.png', '/thumb_icon.png')));
    assert.deepEqual(shapeProblems([{ ...sample('point_categories#index')[0], image: { url: 7, thumb: {} } }], S['point_categories#index'].shape),
      ['[0] url=7 is not "string"', '[0] image.thumb[0] keys [] != ["url"]'].map((p) => p.replace('[0] url', '[0] image[0] url')));
  });

  test('1.6.0: the note under the responses sample lists the categories (lines 780-785: "summary" gone, existing_offering and weighted_offering new), right after its closing "]"; every sample row has one of them', () => {
    const r = S['responses#index'];
    assert.deepEqual(r.line, [723, 779]);
    assert.equal(textAt(779), ']');
    assert.deepEqual(r.categories.line, [780, 785]);
    assert.deepEqual(r.categories.quote, textAt([780, 785]));
    assert.equal(textAt(780), '*category может быть:');
    assert.deepEqual(r.categories.values, textAt([781, 785]));
    assert.deepEqual(r.categories.values, ['question', 'continue_chat', 'why_because', 'existing_offering', 'weighted_offering']);
    assert.deepEqual(r.shape.items.values, { category: r.categories.values }, 'the shape checks exactly the listed values');
    assert.equal(textAt(786).trim(), '', 'a blank line, then the next sample\'s label');
    assert.equal(textAt(787), S['questions#index'].label.quote);
    assert.deepEqual(sample('responses#index').map((x) => [x.id, x.question_id, x.offering_id, x.llm_id, x.category]),
      [[88, 5, 7, 1, 'question'], [90, 5, null, 2, 'question'], [89, 5, null, 3, 'question'], [96, 5, null, 1, 'continue_chat'], [97, 5, 57, 1, 'continue_chat']]);
    // No row is a why_because, existing_offering or weighted_offering answer: how one is listed is shown nowhere but by
    // this note.
    assert.equal(sample('responses#index').some((x) => ['why_because', 'existing_offering', 'weighted_offering'].includes(x.category)), false);
    // The note is prose, not a JSON block (one sample per block stays true).
    assert.equal(jsonBlocks().some((b) => b.start >= 780 && b.start <= 785), false);
  });

  test('samples: each answers a GET route of the contract; the request shown with it conforms, and its query params are documented or exactly the sample-only ones', () => {
    for (const r of contract.routes.filter((x) => x.response)) assert.ok(S[r.response], `${r.action} has a sample`);
    for (const [key, s] of Object.entries(S)) {
      const path = s.request.replace(/^GET /, '').replace('<response_id>', String(sample('analytics#show').id));
      // 1.6.0: GET /responses' label is three lines, its first "… (стандарт)": the request is the address before the note.
      const label = [textAt(s.label.line)].flat()[0];
      if (label.startsWith('/api/v2/')) assert.equal(s.request, `GET ${label.split(' ')[0]}`, `${key}: the request is its label`);
      const got = checkRequest({
        url: `http://localhost${path}`, method: 'GET', type: 'Fetch', origins: ['http://localhost'],
        headers: { Authorization: `Bearer ${makeJwt(1)}` },
      });
      assert.equal(got.route?.response, key, s.request);
      assert.deepEqual(got.problems, [], s.request);
      // A sample-only param its own label shows is sent by it; one shown elsewhere is left out by it, unless only an
      // illustration shows it (2.0.0: GET /facts' place_id, by the pagination example, c:320; the facts sample's label
      // c:568 is bare; lead's decision: not a sample address, so not "missingShown").
      const fields = SAMPLE_ONLY[got.route.action]?.fields || {};
      const onLabel = Object.entries(fields)
        .filter(([, f]) => f.shownBy.some((by) => by.kind === 'sampleLabel' && [s.label.line].flat().includes(by.line))).map(([name]) => name);
      const elsewhere = Object.keys(fields).filter((name) => !onLabel.includes(name) && !fields[name].illustration);
      assert.deepEqual([got.undocumented, got.missingShown], [[], elsewhere], s.request);
      if (got.route.action === 'facts#index') assert.deepEqual([onLabel, elsewhere, got.missingShown], [[], [], []], `${s.request}: the bare sample of GET /facts leaves nothing out`);
      assert.deepEqual(got.sampleOnly, onLabel, s.request);
      // 11 Nov 2026 (backend's answer to question 85): the sample request without its confirmed param is a hard problem.
      if (confirmedSpec(got.route)) {
        const bare = checkRequest({
          url: `http://localhost${path.split('?')[0]}`, method: 'GET', type: 'Fetch', origins: ['http://localhost'],
          headers: { Authorization: `Bearer ${makeJwt(1)}` },
        });
        assert.deepEqual(bare.problems.map((p) => p.rule), ['query'], `${s.request} without its query`);
      }
    }
    assert.deepEqual(Object.entries(S).filter(([key]) => SAMPLE_ONLY[key]).map(([key]) => key), ['facts#index'], 'the one sample whose route has a sample-only param');
    // 2.0.0: the pagination example (c:320) conforms: page and per_page documented (c:306-307), place_id sample-only.
    const example = checkRequest({
      url: `http://localhost${contract.pagination.example.quote.replace(/^Пример: GET /, '')}`, method: 'GET', type: 'Fetch', origins: ['http://localhost'],
      headers: { Authorization: `Bearer ${makeJwt(1)}` },
    });
    assert.deepEqual([example.route.action, example.problems, example.undocumented, example.sampleOnly, example.missingShown], ['facts#index', [], [], ['place_id'], []]);
    // 1.6.0: the second form of GET /responses (c:721) conforms too; both forms together do not (c:722, "oneOf").
    const also = S['responses#index'].alsoRequest;
    assert.equal(also, `GET ${textAt(721).replace(/^или /, '').split(' ')[0]}`);
    const ask = (search) => checkRequest({
      url: `http://localhost/api/v2/responses${search}`, method: 'GET', type: 'Fetch', origins: ['http://localhost'],
      headers: { Authorization: `Bearer ${makeJwt(1)}` },
    });
    assert.deepEqual(ask(also.slice('GET /api/v2/responses'.length)).problems, []);
    assert.deepEqual(ask('?question_id=5&offering_id=42').problems.map((p) => p.msg),
      ['responses#index: question_id and offering_id are given together; the text asks for one of them (line 722)']);
    assert.deepEqual(ask('').problems.map((p) => p.msg), ['responses#index: one of question_id or offering_id is required (line 722)']);
  });

  test('the samples tell one story: the popup sample is point 1, and its position-2 hotel is the sample place', () => {
    const categoryIds = sample('categories#index').map((c) => c.id);
    const [point1] = sample('analytics#index');
    const answer = sample('analytics#show');
    const [place] = sample('places#index');
    const [offering] = sample('offerings#index');
    const [question] = sample('questions#index');
    assert.equal(answer.id, point1.id, 'analytics_data/<response_id> takes a point id');
    assert.equal(answer.created_at, point1.created_at);
    // 1.6.0: the popup's question is the full object of another question with question 1's words (listed in the 1.6.0
    // test below); until 1.5.1 it was {id: 1, offering_id: 1, text} of question 1.
    assert.equal(answer.question.text, question.text);
    assert.equal(question.offering_id, offering.id);
    assert.equal(offering.place_id, place.id);
    assert.deepEqual(answer.mentions.filter((m) => m.position === point1.min_position).map((m) => m.recognized.title), [place.title]);
    assert.equal(answer.mentions.filter((m) => m.recognized.title === place.title).length, point1.mentions_count);
    assert.ok(categoryIds.includes(place.category_id), 'the sample place has a category of the sample list');
    assert.ok(answer.mentions.every((m) => categoryIds.includes(m.recognized.category_id)), 'so has every recognized place');
  });

  test('1.3.0 samples that do not fit the story (tz-1.3.0 §0): findings written after the answer; suggestions for place 4, not the sample place 1', () => {
    const answer = sample('analytics#show');
    assert.deepEqual(answer.findings.map((f) => f.text), ['So this is something missed here I suppose ...']);
    assert.ok(answer.findings.every((f) => Date.parse(f.created_at) > Date.parse(answer.created_at)), 'a finding is written after its answer');
    const rows = sample('suggested_offerings#index');
    const [place] = sample('places#index');
    assert.equal(rows.length, 10);
    assert.deepEqual([...new Set(rows.map((r) => r.place_id))], [4], 'every sample suggestion is for place 4');
    assert.notEqual(place.id, 4, 'the sample place is 1: on the sample page none of them is the business\'s');
    assert.ok(rows.every((r) => r.offering_id === null && r.comments === null), 'none linked to an offering, no comments');
    assert.ok(rows.every((r) => /[А-Яа-яЁё]/.test(r.argumentation)), 'argumentation in Russian (with Latin quotes in some)');
    assert.deepEqual(new Set(rows.map((r) => r.id)).size, rows.length, 'ids unique');
    // The response ids differ from the "base" ones: an analysis answer (response_id) about an assistant's answer
    // (base_response_id). The schema calls the latter base_response_id in responses (c:175) and
    // base_response_id here (c:185): README backend question 42.
    assert.ok(rows.every((r) => r.response_id !== r.base_response_id));
  });

  // Each pair below is what the text says on both sides. Neither side is taken as the truth: the fixture keeps both,
  // and the questions (backend 91, 95, 98, 99) ask which holds.
  test('1.5.0 samples that do not fit the story: /responses in neither id nor time order; answer 95 not in /responses; question 5 and place 4 not in their lists; tag 1 "Ru" vs "long"; web argumentations saying the site was never opened', () => {
    const resp = sample('responses#index');
    const ids = resp.map((r) => r.id);
    assert.deepEqual(ids, [88, 90, 89, 96, 97], 'the order as written (c:725, 736, 747, 758, 769)');
    assert.notDeepEqual(ids, [...ids].sort((a, b) => a - b), 'not id order');
    assert.notDeepEqual(ids, [...resp].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at)).map((r) => r.id), 'not created_at order');
    assert.deepEqual(resp.map((r) => [r.id, r.base_response_id]), [[88, null], [90, null], [89, null], [96, 89], [97, 96]], '96 continues 89, 97 continues 96');
    // The summary of question 5 (c:1040) has its answer 95 (c:1041, c:1045), which GET /responses?question_id=5 (c:720)
    // does not list.
    const [summary] = sample('summaries#index');
    assert.deepEqual([summary.question_id, summary.response_id, summary.response.id], [5, 95, 95]);
    assert.equal(ids.includes(95), false);
    // Question 5 (responses, summaries; 1.6.0: the popup's question too) is not in the questions sample; place 4
    // (suggestions, web offerings) is not in the places sample.
    assert.deepEqual(sample('questions#index').map((q) => q.id), [1, 2, 7]);
    assert.deepEqual(sample('places#index').map((p) => p.id), [1]);
    assert.deepEqual([...new Set(sample('web_offerings#index').map((w) => w.place_id))], [4]);
    // Tag 1: "Ru" on question 1 (c:799), "long" in GET /tags (c:1066): same id, same timestamps, two titles.
    const qtag = sample('questions#index')[0].tags[0];
    const tag = sample('tags#index').find((x) => x.id === qtag.id);
    assert.deepEqual([qtag.id, qtag.title, tag.title], [1, 'Ru', 'long']);
    assert.deepEqual([textAt(799).trim(), textAt(1066).trim()], ['"title": "Ru",', '"title": "long",']);
    assert.deepEqual(pick(qtag, ['created_at', 'updated_at']), pick(tag, ['created_at', 'updated_at']));
    // Web offerings: every row carries the site's url, and every argumentation says the model had no internet access.
    const web = sample('web_offerings#index');
    assert.equal(web.length, 6);
    assert.deepEqual([...new Set(web.map((w) => w.url))], ['https://grandhotelrodina.ru/']);
    assert.ok(web.every((w) => /доступа к интернету/.test(w.argumentation)), 'c:1088, 1103, 1118, 1133, 1148, 1163');
    assert.match(web[0].argumentation, /^У меня нет доступа к интернету, поэтому открыть https:\/\/grandhotelrodina\.ru\/ и привести дословную цитату невозможно\./);
    assert.ok(web.slice(1).every((w) => w.argumentation.startsWith('Сайт не открывался из-за отсутствия доступа к интернету, цитаты нет.')));
  });

  // 1.5.1, the same way: both sides as written, neither taken as the truth. 1.6.0 settles one of them: row 97, a
  // follow-up of 96, said "summary" in 1.5.1 (backend question 100) and says "continue_chat" now.
  test('1.5.1 samples that do not fit the story: row 96 (assistant 1) continues 89 (assistant 3) where the backend\'s answer 92 says the same assistant answers; assistant 3 not in the GET /llms sample. 1.6.0: row 97 is "continue_chat" now (backend question 100 settled by the text)', () => {
    const byId = Object.fromEntries(sample('responses#index').map((r) => [r.id, r]));
    // 97 continues 96 (c:770) with a follow-up message (c:772), like 96 continues 89 (c:759, c:761): both "continue_chat"
    // (c:766, c:777); in 1.5.1 row 97 said "summary".
    assert.deepEqual([byId[97].base_response_id, byId[97].request_text, byId[97].category], [96, 'Да я один в горы', 'continue_chat']);
    assert.deepEqual([byId[96].base_response_id, byId[96].category], [89, 'continue_chat']);
    assert.deepEqual([textAt(770).trim(), textAt(772).trim(), textAt(777).trim()],
      ['"base_response_id": 96,', '"request_text": "Да я один в горы",', '"category": "continue_chat"']);
    assert.equal(sample('summaries#index').some((s) => s.response_id === 97), false, 'no summary of the summaries sample has answer 97');
    // 96 is assistant 1 (c:765), its base 89 assistant 3 (c:754); 97 is assistant 1 like its base 96.
    assert.deepEqual([byId[89].llm_id, byId[96].llm_id, byId[97].llm_id], [3, 1, 1]);
    assert.deepEqual([textAt(754).trim(), textAt(765).trim()], ['"llm_id": 3,', '"llm_id": 1,']);
    // Assistant 3 (row 89, c:754) is not in the GET /llms sample (c:608-622: assistants 1 and 2), like question 5 and
    // place 4 in the 1.5.0 test above. The mock's GET /llms has a third, inactive one.
    const llmIds = sample('llms#index').map((l) => l.id);
    assert.deepEqual(llmIds, [1, 2]);
    assert.deepEqual([...new Set(sample('responses#index').map((r) => r.llm_id))].filter((n) => !llmIds.includes(n)), [3]);
    assert.deepEqual([textAt(608), textAt(611).trim(), textAt(617).trim(), textAt(622)], ['/api/v2/llms', '"id": 1,', '"id": 2,', ']']);
  });

  // 1.6.0, the same way: what the text says on both sides, neither taken as the truth (tests/README "Mock assumptions,
  // contract 1.6.0" lists them as open points for the backend).
  test('1.6.0 samples that do not fit the story: the popup\'s question has point_id 1 but point 2 and is question 5 with question 1\'s words; question 7 is geo, inactive, of offering 4, its point not in GET /points; point 1 "Wolk caffee" of place "Wolk coffee", not in London; rows 88 and 97 name offerings 7 and 57; the summary\'s answer says "summary", a category the note no longer lists (1.7.0: line 1\'s typo is gone)', () => {
    // The popup sample (c:1270-1316): a geo question (c:1206), point_id 1 (c:1274) but point 2 (c:1277), id 5 (c:1271)
    // with question 1's text (c:804), offering 3 (c:1273), inactive (c:1272), own false (c:1275).
    const aq = sample('analytics#show').question;
    assert.deepEqual(pick(aq, ['id', 'active', 'offering_id', 'point_id', 'own']), { id: 5, active: false, offering_id: 3, point_id: 1, own: false });
    assert.equal(aq.point.id, 2);
    assert.notEqual(aq.point_id, aq.point.id);
    assert.equal(aq.text, sample('questions#index')[0].text);
    assert.deepEqual(pick(aq.point, ['title', 'lat', 'lng', 'place']), { title: 'Трафальгарская площадь', lat: '51.507923', lng: '-0.12792', place: null });
    // Question 7 (c:850-896): geo, inactive, own false, offering 4 (the offerings sample has 1 only), point 2 (the
    // points sample has 1 only), indented by 6 spaces where questions 1 and 2 use 4, no created_at / updated_at.
    const q7 = sample('questions#index')[2];
    assert.deepEqual(pick(q7, ['id', 'active', 'offering_id', 'point_id', 'own', 'text']),
      { id: 7, active: false, offering_id: 4, point_id: 2, own: false, text: 'What\'s the best caffee with deserts?' });
    assert.deepEqual(sample('offerings#index').map((o) => o.id), [1]);
    assert.deepEqual(sample('points#index').map((x) => x.id), [1]);
    assert.deepEqual([textAt(851), textAt(790)].map((l) => l.match(/^ */)[0].length), [6, 4]);
    assert.deepEqual(q7.point, aq.point, 'the same point 2 in both places');
    // Point 1 (c:664-704): title "Wolk caffee" (c:701), its place "Wolk coffee" (c:685); 42.78 / 24.55 (c:677-678) is
    // in the Balkans, not in London; place 3 of company 24 (c:680-682) is not in the places sample (place 1, company 24).
    const [p1] = sample('points#index');
    assert.deepEqual([p1.title, p1.place.title, p1.lat, p1.lng, p1.place.id, p1.place.company_id], ['Wolk caffee', 'Wolk coffee', '42.78', '24.55', 3, 24]);
    assert.deepEqual(sample('places#index').map((x) => [x.id, x.company_id]), [[1, 24]]);
    // GET /responses (c:731, c:775): row 88, a "question" answer, names offering 7; row 97, a follow-up, offering 57;
    // the others null. The label says the key belongs to the answers of the offering buttons (c:721).
    assert.deepEqual(sample('responses#index').filter((r) => r.offering_id !== null).map((r) => [r.id, r.category, r.offering_id]),
      [[88, 'question', 7], [97, 'continue_chat', 57]]);
    // The summaries' nested response says "summary" (c:1053); the GET /responses note (c:780-785) does not list it.
    assert.equal(sample('summaries#index')[0].response.category, 'summary');
    assert.equal(S['responses#index'].categories.values.includes('summary'), false);
    // Line 1 read "ДрВерсия контракта: …" in 1.6.0; 1.7.0 fixed it (the version test above).
    assert.ok(textAt(1).startsWith('Версия контракта: '));
  });

  // 1.7.0 (build 55-44 groundwork): the two new samples, GET /fact_checkings (c:432-566) and GET /facts (c:568-588). No
  // table in the schema dump for either: the shapes are the samples' own (the fixture's "typesComment").
  test('1.7.0: GET /facts rows (c:569-588) and GET /fact_checkings rows (c:433-566) have the keys and types of their samples; each checking embeds its response, category "fact_knowledge", no question; status one of received / approved / rejected', () => {
    const facts = sample('facts#index');
    assert.deepEqual(facts.map((f) => [f.id, f.place_id, f.title, f.description, f.user_id]),
      [[1, 3, 'Лучшие десерты в округе', '', null], [2, 3, 'best seats', null, 27]]);
    assert.deepEqual(S['facts#index'].shape.items.fields, ['id', 'place_id', 'created_at', 'description', 'title', 'updated_at', 'user_id']);
    assert.deepEqual([S['facts#index'].label, S['facts#index'].line], [{ quote: '/api/v2/facts', line: 568 }, [569, 588]]);
    assert.deepEqual(shapeProblems([{ ...facts[0], description: 5 }], S['facts#index'].shape), ['[0] description=5 is not ["string","null"]']);
    assert.deepEqual(shapeProblems([{ ...facts[0], title: null }], S['facts#index'].shape), [], '1.7.1: t.string "title" may be null (c:67)');
    const rows = sample('fact_checkings#index');
    assert.deepEqual([S['fact_checkings#index'].label, S['fact_checkings#index'].line], [{ quote: '/api/v2/fact_checkings', line: 432 }, [433, 566]]);
    assert.deepEqual(rows.map((r) => [r.id, r.fact_id, r.llm_id, r.response_id, r.status, r.user_id, r.comment]), [
      [11, 1, 2, 166, 'approved', 42, null], [12, 2, 2, 167, 'received', null, null], [13, 2, 5, 168, 'received', null, null],
      [14, 2, 4, 169, 'received', null, null], [15, 2, 3, 170, 'received', null, null], [16, 2, 1, 171, 'received', null, null],
    ]);
    assert.ok(rows.every((r) => r.response.id === r.response_id && r.response.llm_id === r.llm_id), 'the embedded response is the row\'s');
    assert.deepEqual([...new Set(rows.map((r) => r.response.category))], ['fact_knowledge']);
    assert.ok(rows.every((r) => r.response.question_id === null && r.response.offering_id === null && r.response.base_response_id === null));
    assert.deepEqual([...new Set(rows.map((r) => r.response.request_text))], ['Что тебе известно о моем факте? Что ты будешь говорить клиентам и отвечать на запросы?']);
    // The embedded response is keyed alphabetically, not as GET /responses lists its rows.
    const nested = S['fact_checkings#index'].shape.items.nested.response;
    assert.deepEqual(nested.fields, Object.keys(rows[0].response));
    assert.notDeepEqual(nested.fields, S['responses#index'].shape.items.fields);
    for (const [name, col] of Object.entries(nested.columns)) {
      assert.deepEqual(col, { quote: textAt(col.line), line: col.line }, name);
      assert.ok(col.line >= 162 && col.line <= 177 && textAt(col.line).includes(`"${name}"`), `${name}: a column of responses`);
      assert.equal([nested.types[name]].flat().includes('null'), !textAt(col.line).includes('null: false'), `${name}: nullable exactly when its column is`);
    }
    // The new category: on every embedded response, not in the GET /responses note.
    assert.deepEqual(nested.values, { category: ['fact_knowledge'] });
    assert.equal(S['responses#index'].categories.values.includes('fact_knowledge'), false);
    assert.deepEqual(shapeProblems([{ ...rows[0], response: { ...rows[0].response, category: 'question' } }], S['fact_checkings#index'].shape),
      ['[0] response[0] category="question" is not one of ["fact_knowledge"]']);
    // status: "received" and "approved" shown (c:474, c:452), "rejected" the params' (c:380); another value is a problem.
    assert.deepEqual(S['fact_checkings#index'].shape.items.values, { status: ['requested', 'received', 'approved', 'rejected'] }); // + backend's answer 127
    assert.deepEqual([textAt(452).trim(), textAt(474).trim()], ['"status": "approved",', '"status": "received",']);
    assert.deepEqual(shapeProblems([{ ...rows[1], status: 'pending' }], S['fact_checkings#index'].shape),
      ['[0] status="pending" is not one of ["requested","received","approved","rejected"]']);
    // Assumed for a checking whose answer has not come yet (judgement call 55-44): response_id and response null.
    assert.deepEqual(shapeProblems([{ ...rows[1], response_id: null, response: null }], S['fact_checkings#index'].shape), []);
    assert.deepEqual(shapeProblems([{ ...rows[5], status: 'rejected', comment: 'Not true', user_id: 27 }], S['fact_checkings#index'].shape), []);
  });

  // The same way as the 1.5.0, 1.5.1 and 1.6.0 lists above: what the text says, neither side taken as the truth.
  test('1.7.0 samples that do not fit the story: the facts are place 3\'s (the points sample\'s Wolk coffee), not the places sample\'s; checkings name assistants 3, 4 and 5, which GET /llms does not list; fact 1 has one checking, fact 2 five; a fact\'s user_id (27) is not its checking\'s judge (42); checking 11 is "approved" by user 42 only 19 ms after its answer came (no person presses that fast: backend question 133); the params block says POST where the table has PATCH / PUT', () => {
    const facts = sample('facts#index');
    const rows = sample('fact_checkings#index');
    assert.deepEqual([...new Set(facts.map((f) => f.place_id))], [3]);
    assert.deepEqual(sample('places#index').map((p) => p.id), [1]);
    assert.equal(sample('points#index')[0].place.id, 3);
    assert.equal(sample('points#index')[0].place.title, 'Wolk coffee');
    assert.ok(rows.every((r) => /Wolk coffee/.test(r.response.response_text)), 'every answer names Wolk coffee');
    const llmIds = sample('llms#index').map((l) => l.id);
    assert.deepEqual([...new Set(rows.map((r) => r.llm_id))].filter((n) => !llmIds.includes(n)).sort(), [3, 4, 5]);
    const per = (id) => rows.filter((r) => r.fact_id === id).map((r) => r.llm_id);
    assert.deepEqual([per(1), per(2)], [[2], [2, 5, 4, 3, 1]]);
    // One after another: each checking of fact 2 is made right after the answer of the one before (c:470 → c:484 …), the
    // first 1 s after the fact (c:582, c:462); fact 1's only checking 8 s after its edit (c:576, c:440).
    const t = (s) => Date.parse(s);
    const f2 = rows.filter((r) => r.fact_id === 2);
    assert.ok(t(f2[0].created_at) - t(facts[1].created_at) < 2000);
    for (let i = 1; i < f2.length; i++) assert.ok(t(f2[i].created_at) >= t(f2[i - 1].response.created_at), `${f2[i].id} after ${f2[i - 1].id}'s answer`);
    assert.ok(rows.every((r) => t(r.response.created_at) > t(r.created_at)), 'the row before its answer');
    assert.ok(t(rows[0].created_at) - t(facts[0].updated_at) < 10000 && t(rows[0].created_at) > t(facts[0].updated_at));
    assert.deepEqual([facts[1].user_id, rows[0].user_id], [27, 42]);
    // Checking 11: its answer at 15:55:12.137 (c:448), status "approved" (c:452), updated_at 15:55:12.156 (c:453), user 42
    // (c:454). Either the backend sets a verdict itself, or a verdict does not move updated_at, or the sample was edited
    // by hand. Recorded, not decided (question 133); the page keeps the proposed words "You marked this correct".
    assert.deepEqual([textAt(448).trim(), textAt(452).trim(), textAt(453).trim(), textAt(454).trim()],
      ['"created_at": "2026-11-23T15:55:12.137Z",', '"status": "approved",', '"updated_at": "2026-11-23T15:55:12.156Z",', '"user_id": 42']);
    assert.equal(t(rows[0].updated_at) - t(rows[0].response.created_at), 19);
    assert.deepEqual([textAt(379), textAt(232).split(/\s+/)[0], textAt(233).split(/\s+/)[0]], ['PATCH /api/v2/fact_checkings/:id', 'PATCH', 'PUT']);
  });

  test('the tab characters of the tags samples (lines 795-802 mixed with spaces, 900-913 tabs only) survive verbatim: in the text, and in what sampleText serves', () => {
    const raw = fs.readFileSync(CONTRACT_TEXT, 'utf8');
    assert.equal(raw.includes('\r'), false, 'LF only');
    const tabbed = raw.split('\n').map((s, i) => [s, i + 1]).filter(([s]) => s.includes('\t')).map(([, n]) => n);
    assert.deepEqual(tabbed, [...lines(795, 802), ...lines(1062, 1075)]);
    assert.deepEqual([795, 796, 801, 802, 1062, 1063, 1075].map((n) => textAt(n).match(/^\s*/)[0]),
      ['    \t\t\t', '    \t\t\t\t', '    \t\t\t', '    \t\t', '\t', '\t\t', '\t']);
    const tabs = (s) => (s.match(/\t/g) || []).length;
    for (const [key, [a, b]] of [['questions#index', [795, 802]], ['tags#index', [1062, 1075]]]) {
      const served = sampleText(key).split('\n');
      const first = S[key].line[0];
      assert.deepEqual(served.slice(a - first, b - first + 1), raw.split('\n').slice(a - 1, b), key);
    }
    assert.equal(tabs(sampleText('questions#index')) + tabs(sampleText('tags#index')), tabs(raw), 'every tab of the file is in those two samples');
    assert.deepEqual([tabs(sampleText('questions#index')), tabs(sampleText('tags#index'))], [28, 24]);
  });
});

// ------------------------------------------------------------------ the UI fed with the samples

// Waits (in Node) until `fn()` holds, or fails with `what` after LONG.
async function until(fn, what) {
  const end = Date.now() + LONG;
  while (!fn()) {
    if (Date.now() > end) throw new Error(`timed out: ${what}`);
    await new Promise((r) => setTimeout(r, 25));
  }
}

// The sample that answers this request, or null: GET routes with a sample; analytics_data/:id only for the
// sample's own id (1).
function sampleFor(method, url) {
  const m = matchRoute(method, url.pathname);
  if (!m.route?.response) return null;
  if (m.route.action === 'analytics#show' && m.params.id !== String(sample('analytics#show').id)) return null;
  return m.route.response;
}

// Chart geometry as drawn: grid lines with their tick label, the middle of the "Not ranked" lane, each point's
// dot, and the lines (one per run of answers with a place).
function chartGeometry() {
  const svg = document.querySelector('svg.chart');
  const num = (el, attr) => Number(el.getAttribute(attr));
  const lane = svg.querySelector('rect.lane');
  return {
    ticks: [...svg.querySelectorAll('line.grid')].map((l) => ({ label: l.nextElementSibling?.textContent ?? null, y: num(l, 'y1') })),
    laneY: num(lane, 'y') + num(lane, 'height') / 2,
    paper: getComputedStyle(document.body).backgroundColor,
    points: [...svg.querySelectorAll('g.pt')].map((g) => {
      const dot = g.querySelector('circle.dot');
      return { cx: num(dot, 'cx'), cy: num(dot, 'cy'), fill: getComputedStyle(dot).fill, label: g.getAttribute('aria-label') };
    }),
    lines: [...svg.querySelectorAll('polyline.line')].map((l) => l.getAttribute('points')),
  };
}

e2eSuite('contract 1.7.0 golden samples: the analytics page and the new place form', (fresh) => {
  test('fed the samples verbatim, the page shows Hyatt Regency Sochi, Sea view, both questions, both active LLMs, 3 points (2, 1, named without a position) and the answer behind point 1 with its Findings', {
    timeout: 120000,
  }, async (t) => {
    const { mock, page } = await fresh(t);
    await page.send('Emulation.setTimezoneOverride', { timezoneId: 'UTC' }); // dates in the popup head: 14:43 UTC
    const token = makeJwt(sample('places#index')[0].company_id);
    const served = [];
    await page.route(/\/api\/v2\//, (req) => {
      const url = new URL(req.url);
      const key = sampleFor(req.method, url);
      served.push({ call: `${req.method} ${url.pathname}${url.search}`, key, auth: header(req.headers, 'authorization') });
      // The bytes of the contract file between the sample's lines, not a re-serialised copy.
      return key ? { status: 200, body: sampleText(key) } : { status: 404, body: { error: 'Not found' } };
    });

    // One business in the sample: the sign-in link opens its analytics (Р3).
    await page.goto(`${mock.base}/admin/authorized?token=${token}`);
    const a = await patient(() => waitChart(page, { place: 1, offering: 1, question: 1, llm: 1 }));

    // Switches: what the samples imply.
    assert.equal(a.h1, 'How AI names your business');
    assert.equal(a.hotelName, 'Hyatt Regency Sochi', 'one hotel: its name');
    assert.equal(a.select, null, 'one hotel: no hotel select');
    assert.deepEqual(a.offerings, [{ text: 'Sea view', pressed: 'true' }]);
    const Q1 = 'What is hotels with best sea views in the center of Sochi?';
    const Q2 = 'What is hotels with best sea views in the center of Sochi for rich?';
    // 1.6.0: the sample's third question (7, a geo question) is offering 4's, which the offerings sample does not
    // list: the page shows the two of offering 1.
    assert.deepEqual(sample('questions#index').map((q) => [q.offering_id, q.text]), [[1, Q1], [1, Q2], [4, "What's the best caffee with deserts?"]]);
    assert.deepEqual(a.questions, [{ text: Q1, pressed: 'true' }, { text: Q2, pressed: 'false' }]);
    assert.deepEqual(a.llms, [{ text: 'ChatGPT · gpt-4o', pressed: 'true' }, { text: 'Claude · claude-opus-5-5', pressed: 'false' }],
      'both active LLMs, labelled from provider (openai -> ChatGPT, anthropic -> Claude) and model');
    assert.equal(a.chartQuestion, Q1);

    // Chart: 3 points in time order (ids 1, 6, 7): positions 2 and 1, then named without a position.
    assert.equal(a.points.length, 3);
    const status = (label) => label.slice(label.lastIndexOf(': ') + 2);
    assert.deepEqual(a.points.map((p) => [p.cls, status(p.label)]), [['named', 'named 2nd'], ['named', 'named 1st'], ['named', 'named, not ranked']]);
    assert.deepEqual(a.points.map((p) => p.label.slice(0, p.label.lastIndexOf(': '))), [
      'Answer 1 of 3, 19 Oct 2026, 14:43 (UTC)', 'Answer 2 of 3, 19 Oct 2026, 14:50 (UTC)', 'Answer 3 of 3 (latest), 19 Oct 2026, 14:50 (UTC)',
    ], 'i of n, the latest marked, date with the year, time and zone');
    assert.ok(a.chartText.includes('Named') && a.chartText.includes('Not named'), 'legend');
    const g = await page.evaluate(chartGeometry);
    const ticks = g.ticks.filter((x) => /^\d+(st|nd|rd|th)$/.test(x.label)).map((x) => ({ v: parseInt(x.label, 10), y: x.y }));
    assert.ok(ticks.length >= 2 && ticks[0].v === 1, `Y ticks start at 1: ${JSON.stringify(ticks)}`);
    const first = ticks[0], last = ticks.at(-1);
    const yOf = (pos) => first.y + ((pos - first.v) * (last.y - first.y)) / (last.v - first.v);
    assert.ok(yOf(1) < yOf(2) && yOf(2) < g.laneY, 'Y: 1 at the top, the no-position lane below the scale');
    const [p1, p6, p7] = g.points;
    assert.ok(Math.abs(p1.cy - yOf(2)) < 0.5, `id 1 drawn at position 2: cy ${p1.cy}, expected ${yOf(2)}`);
    assert.ok(Math.abs(p6.cy - yOf(1)) < 0.5, `id 6 drawn at position 1: cy ${p6.cy}, expected ${yOf(1)}`);
    assert.ok(Math.abs(p7.cy - g.laneY) < 0.5, `id 7 (min_position null) on the no-position lane: cy ${p7.cy}, lane ${g.laneY}`);
    assert.ok(p1.cx < p6.cx, 'X is created_at: id 1 (14:43) before id 6 (14:50)');
    assert.ok(p7.cx - p6.cx >= 26 - 0.5, `same created_at: spread across in id order (${p6.cx}, ${p7.cx})`);
    assert.equal(p7.fill, p1.fill, 'id 7 (mentions_count 1) is filled like the ranked points: named');
    assert.notEqual(p7.fill, g.paper, 'filled, not hollow');
    assert.deepEqual(g.lines, [[p1, p6].map((p) => `${p.cx},${p.cy}`).join(' ')],
      'one line joins the answers with a place in time order; id 7 in the lane is not joined');

    // Popup of point 1: the analytics_data/1.json sample.
    await clickPoint(page, 0);
    const d = await patient(() => readDialog(page));
    const answer = sample('analytics#show');
    assert.equal(d.open && d.modal, true, 'a modal <dialog>');
    assert.equal(d.head, 'Answer from ChatGPT', 'openai -> ChatGPT');
    assert.equal(d.labelledBy, 'answer-title');
    // ТЗ v5 G 15: no "assistant · time" line; the time is the position's, its zone read after it.
    assert.deepEqual(d.headline, [`Hyatt Regency Sochi · Sea view · ${Q1}`]);
    assert.match(d.when, /· 19 Oct, 14:43 UTC$/);
    assert.equal(d.question, Q1);
    assert.equal(d.ours, 'Your business was named 2nd');
    // 1.3.0 (tz §D): the sample's one finding, verbatim, above "Businesses named".
    assert.equal(d.findingsTitle, 'Findings');
    assert.deepEqual(d.findings, answer.findings.map((f) => f.text));
    assert.deepEqual(d.findings, ['So this is something missed here I suppose ...']);
    assert.deepEqual(d.findingsLang, [null], 'English: no lang attribute');
    assert.equal(d.findingsBeforeList, true, 'Findings come before the "Businesses named" head');
    // Build 55-67: the list's head reads "Places AI named in this answer, in the order it named them" (texts.js hotelsNamed).
    assert.equal(d.listTitle, `Places AI named in this answer, in the order it named them (${answer.mentions.length})`);
    const ours = 'Hyatt Regency Sochi';
    assert.deepEqual(d.mentions, answer.mentions.map((m) => ({
      pos: `${m.position}.`, title: m.recognized.title, tag: m.recognized.title === ours ? 'Your business' : null,
      ours: m.recognized.title === ours, context: m.context,
    })));
    assert.deepEqual(d.mentions.map((m) => `${m.pos} ${m.title}${m.ours ? ' (ours)' : ''}`), [
      '1. Pullman Sochi Centre',
      '2. Hyatt Regency Sochi (ours)',
      '3. Swissôtel Resort Sochi Kamelia',
      '4. Mercure Sochi Centre',
      '5. Radisson Blu Resort & Congress Centre Sochi',
    ]);
    assert.equal(d.textTitle, 'Full answer');
    // response_text is light Markdown: shown in full as text, **bold** as <strong>, no raw asterisks. Build 55-37
    // (owner's decision 78, second step): drawn from its Markdown (mdView, line mode), so "1." to "5." are a real
    // numbered list whose markers draw the numbers (li value): the text read out (innerText) has every word and
    // paragraph, the numbers as the list's own; Copy answer writes them as text (plainAnswer).
    const plain = answer.response_text.replaceAll('**', '');
    const unnumbered = plain.replace(/^[1-5]\. /gm, '');
    assert.equal(unnumbered.split('\n').filter((l) => /^\d\. /.test(l)).length, 0);
    assert.equal(d.fullText.trimEnd(), unnumbered, 'the full response_text, without Markdown asterisks; the item numbers drawn as list markers');
    const shown = await page.evaluate(() => {
      const md = document.querySelector('dialog.answer-dialog .answer-text > .md');
      return { inner: md.innerText, lists: [...md.querySelectorAll('ol')].map((ol) => [...ol.children].map((li) => li.value)),
        lines: md.querySelectorAll('.answer-line').length, marks: [...md.querySelectorAll('[data-mark]')].map((el) => el.dataset.mark) };
    });
    assert.equal(shown.inner.trimEnd(), unnumbered, 'shown in full, paragraphs kept');
    assert.deepEqual(shown.lists, [[1, 2, 3, 4, 5]], 'one numbered list, the AI\'s own numbers');
    assert.deepEqual(shown.marks, ['1.', '2.', '3.', '4.', '5.'], 'each item\'s line knows its number (findMention)');
    assert.equal(shown.lines, 7, 'a line per source line: the intro, five items, the closing line');
    const bold = await page.evaluate(() => [...document.querySelectorAll('dialog.answer-dialog .answer-text strong')].map((e) => e.textContent));
    assert.deepEqual(bold, [...answer.response_text.matchAll(/\*\*(.+?)\*\*/g)].map((x) => x[1]), 'the bold hotel names');

    // ТЗ v3 В, acceptance 7: Pullman in the list → its line in the full answer (the one with **Pullman Sochi Centre**)
    // is highlighted, in view in its column and focused. No request.
    const before = served.length;
    await page.click('dialog.answer-dialog ol.mentions > li:first-child .mention-jump');
    await page.waitFor(() => {
      const line = document.querySelector('dialog .answer-line.is-hit');
      if (!line || document.activeElement !== line) return false;
      const col = document.querySelector('dialog .answer-col-text').getBoundingClientRect();
      const r = line.getBoundingClientRect();
      return r.top >= col.top && r.bottom <= col.bottom;
    }, { message: 'the Pullman line highlighted, focused and in view' });
    const hit = await page.evaluate(() => [...document.querySelectorAll('dialog .answer-line.is-hit')]
      .map((l) => [...l.querySelectorAll('strong')].map((b) => b.textContent).join('|')));
    assert.deepEqual(hit, ['Pullman Sochi Centre'], 'one line: the one that bolds Pullman Sochi Centre');
    assert.equal(served.length, before, 'showing a mention sends nothing');
    // Traffic: every API call was answered by a contract sample, with the Bearer token.
    assert.deepEqual(served.filter((s) => !s.key).map((s) => s.call), [], 'no API call outside the samples');
    assert.deepEqual(served.map((s) => s.call).sort(), [
      'GET /api/v2/places', // start screen (the token check), then the replace to analytics, which takes that list (review C-6)
      'GET /api/v2/offerings', 'GET /api/v2/questions', 'GET /api/v2/llms', // analytics
      // analytics: the card (owner's decision (2) of 5 Nov 2026), for the business on screen: ?place_id is required
      // (backend's answer to question 85, 11 Nov 2026)
      'GET /api/v2/suggested_offerings?place_id=1',
      'GET /api/v2/analytics_data.json?place_id=1&question_id=1&llm_id=1', // chart
      'GET /api/v2/analytics_data/1.json', // popup
      // Build 55-39 P1 (owner's question 0 of the design spec, accepted 13 Nov 2026): the question's follow-ups, read once
      // when the popup first opens for it, as c:720 writes the address (the sample serves question 5's rows: none of them
      // continues answer 1, so the popup shows one question and the composer).
      'GET /api/v2/responses?question_id=1',
      // Build 55-39, behind the release gate WEB_OFFERINGS: "From your website" for the business on screen, which has a
      // website (c:715), as c:1078 writes the address (the sample's rows are place 4's, so place 1 has "nothing yet").
      ...(WEB_OFFERINGS ? ['GET /api/v2/web_offerings?place_id=1'] : []),
      // Build 55-44, step 2, behind the release gate FACTS: "Facts about your business", the two lists with the page, no
      // query (judgement call 55-44); the samples' facts are place 3's (c:572, c:580), so place 1 has none and nothing is
      // awaited (no check follows).
      ...(FACTS ? ['GET /api/v2/facts', 'GET /api/v2/fact_checkings'] : []),
    ].sort());
    if (FACTS) {
      assert.deepEqual(await page.evaluate(() => {
        const sec = document.querySelector('section.facts-card');
        return sec && [sec.querySelector('.suggest-toggle-name').textContent, sec.querySelector('.suggest-count-n').textContent, sec.querySelectorAll('li.facts-item').length];
      }), ['Facts about your business', 'start here', 0], 'no fact of this place: the samples\' facts are another place\'s');
    }
    // 11 Nov 2026: the card asks once the page has read GET /places and picked the business from it.
    const at = (call) => served.findIndex((s) => s.call === call);
    assert.ok(at('GET /api/v2/places') < at('GET /api/v2/suggested_offerings?place_id=1'), 'GET /places first');
    if (WEB_OFFERINGS) {
      assert.ok(at('GET /api/v2/places') < at('GET /api/v2/web_offerings?place_id=1'), 'GET /places first');
      assert.equal(await page.evaluate(() => document.querySelector('section.web-card .suggest-count-n')?.textContent), 'nothing yet', 'the sample\'s rows are another place\'s');
    }
    assert.deepEqual(served.filter((s) => s.auth !== `Bearer ${token}`).map((s) => s.call), []);
    assertNoJsErrors(page);
  });
  test('fed GET /suggested_offerings verbatim (tz-1.3.0 §A; the card under step 1 since 5 Nov 2026; ?place_id=<the business on screen>, required since the backend\'s answer to question 85 of 11 Nov 2026): its rows are for place 4, so the sample business (place 1) gets no card on its analytics page (one GET on load, none in "Who else gets named") and no section on its offers screen, whose GET waits for GET /places/1; the same rows for place 1: the card (closed) with all ten as chips, newest first (package P3); on the offers screen ten titles newest first after "Show all 10", each argumentation verbatim (lang="ru" where Russian leads), one conforming POST /offerings per Add', {
    timeout: 120000,
  }, async (t) => {
    const { mock, page } = await fresh(t);
    const token = makeJwt(sample('places#index')[0].company_id);
    let ours = false; // serve the suggestions as if they were place 1's (place_id replaced in the text, nothing else)
    const posts = [];
    const suggestGets = []; // "GET ?place_id=1": method and query of each GET /suggested_offerings
    const calls = []; // GET /places/1 and GET /suggested_offerings, in the order they arrive
    let hold = null; // while set, the GET /places/1 reply waits for it (the offers screen's order)
    await page.route(/\/api\/v2\//, async (req) => {
      const url = new URL(req.url);
      if (url.pathname === '/api/v2/suggested_offerings') {
        suggestGets.push(`${req.method} ${url.search}`);
        calls.push(`suggested_offerings${url.search}`);
        // The backend's answer to question 85 (11 Nov 2026): without it "500 или 404"; one integer, as c:902 shows it.
        const ids = url.searchParams.getAll('place_id');
        if (ids.length !== 1 || !/^\d+$/.test(ids[0])) return { status: 404, body: { error: 'Not found' } };
        const text = sampleText('suggested_offerings#index');
        return { status: 200, body: ours ? text.replaceAll('"place_id": 4', '"place_id": 1') : text };
      }
      // places#show has no sample in the contract: the index sample's record stands in for it.
      if (req.method === 'GET' && url.pathname === '/api/v2/places/1') {
        calls.push('places/1');
        if (hold) await hold.promise;
        return { status: 200, body: sample('places#index')[0] };
      }
      if (req.method === 'POST' && url.pathname === '/api/v2/offerings') {
        posts.push(req.postData);
        const { offering } = JSON.parse(req.postData);
        return { status: 201, body: { ...sample('offerings#index')[0], id: 50 + posts.length, title: offering.title } };
      }
      const key = sampleFor(req.method, url);
      return key ? { status: 200, body: sampleText(key) } : { status: 404, body: { error: 'Not found' } };
    });
    await page.goto(`${mock.base}/admin/authorized?token=${token}`);
    await patient(() => waitChart(page, { place: 1, offering: 1, question: 1, llm: 1 }));
    assert.deepEqual(suggestGets, ['GET ?place_id=1'], 'the analytics page asks once, on load, for the business on screen');
    assert.equal(await page.evaluate(() => !!document.querySelector('section.suggest-card')), false, 'none of them is this business\'s: no card');
    await page.click('.who-else');
    await page.waitFor(() => document.querySelector('dialog.rivals-dialog table.rivals, dialog.rivals-dialog .rivals-none'), { message: 'the dialog', timeout: LONG });
    assert.equal(await page.evaluate(() => !!document.querySelector('dialog.rivals-dialog .suggest-item, #rivals-suggest-title')), false, 'no suggestions in the dialog');
    assert.deepEqual(suggestGets, ['GET ?place_id=1'], 'none on the press');
    ours = true;
    await page.goto(`${mock.base}/admin/analytics?place=1`);
    await page.waitFor(() => document.querySelector('section.suggest-card button.suggest-chip'), { message: 'the card for place 1', timeout: LONG });
    const newest = sample('suggested_offerings#index').slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id);
    // Package P3: one closed line; every suggestion a chip (verbatim title), newest first; no "Show all".
    assert.deepEqual(await page.evaluate(() => [[...document.querySelectorAll('section.suggest-card button.suggest-chip')].map((x) => x.textContent),
      document.querySelector('section.suggest-card .suggest-count-n').textContent, document.querySelector('section.suggest-card button.suggest-toggle').getAttribute('aria-expanded'),
      document.querySelector('section.suggest-card .suggest-more')?.textContent ?? null]),
    [newest.map((x) => x.title), '10', 'false', null]);
    assert.deepEqual(suggestGets, ['GET ?place_id=1', 'GET ?place_id=1']);
    ours = false;
    // 11 Nov 2026: the offers screen asks for the suggestions only once GET /places/1 has answered (an id typed into the
    // address is never sent to them): while that reply is held back, nothing goes to GET /suggested_offerings.
    hold = Promise.withResolvers();
    calls.length = 0;
    await page.goto(`${mock.base}/admin/hotels/1/offers`);
    await until(() => calls.includes('places/1'), 'GET /places/1 on its way');
    await new Promise((r) => setTimeout(r, 600));
    assert.deepEqual(calls, ['places/1'], 'no GET /suggested_offerings while GET /places/1 is unanswered');
    hold.resolve();
    hold = null;
    await page.waitFor(() => document.querySelector('.own-form input') && !document.querySelector('main > .skeleton') && !document.querySelector('.suggest-slot .loading-line'), { message: 'offers', timeout: LONG });
    assert.deepEqual(calls, ['places/1', 'suggested_offerings?place_id=1'], 'then one, for this business');
    assert.equal(await page.evaluate(() => !!document.querySelector('section.suggest')), false, 'none of them is this business\'s');
    ours = true;
    await page.reload();
    await page.waitFor(() => document.querySelector('section.suggest li.suggest-item'), { message: 'suggestions for place 1', timeout: LONG });
    assert.deepEqual(suggestGets.slice(2), ['GET ?place_id=1', 'GET ?place_id=1'], 'each visit of the offers screen asks once');
    const rows = sample('suggested_offerings#index').slice().sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at) || b.id - a.id);
    const read = () => page.evaluate(() => ({
      titles: [...document.querySelectorAll('section.suggest .suggest-title')].map((x) => x.textContent),
      quotes: [...document.querySelectorAll('section.suggest .suggest-quote')].map((q) => [q.textContent, q.getAttribute('lang')]),
      more: document.querySelector('section.suggest .suggest-more')?.textContent ?? null,
    }));
    let r = await read();
    assert.deepEqual([r.titles, r.more], [rows.slice(0, 6).map((x) => x.title), 'Show all 10']);
    await page.click('section.suggest .suggest-more');
    r = await read();
    assert.deepEqual(r.titles, rows.map((x) => x.title));
    const ru = (s) => ((s.match(/\p{Script=Cyrillic}/gu) || []).length > (s.match(/\p{Script=Latin}/gu) || []).length ? 'ru' : null);
    assert.deepEqual(r.quotes, rows.map((x) => [x.argumentation, ru(x.argumentation)]), 'verbatim: the typos ("сказанно") kept, nothing translated');
    assert.ok(r.quotes.some(([, lang]) => lang === 'ru'));
    await page.click('section.suggest li.suggest-item:first-child button.suggest-add');
    await page.waitFor(() => document.querySelector('section.suggest li.suggest-item:first-child button').textContent === 'Added', { message: 'added', timeout: LONG });
    assert.deepEqual(posts.map((b) => JSON.parse(b)), [{ offering: { title: rows[0].title, place_id: 1 } }]);
    const check = checkRequest({
      url: `${mock.base}/api/v2/offerings`, method: 'POST', type: 'Fetch', origins: [mock.base], postData: posts[0],
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    assert.deepEqual(check.problems, [], 'the body conforms to the offering params');
    assertNoJsErrors(page);
  });
  test('fed GET /categories verbatim, the form offers Hotel and Cafe in that order, none chosen; the POST carries the chosen integer id', {
    timeout: 120000,
  }, async (t) => {
    const { mock, page } = await fresh(t);
    const token = makeJwt(sample('places#index')[0].company_id);
    const posts = [];
    await page.route(/\/api\/v2\//, (req) => {
      const url = new URL(req.url);
      if (req.method === 'POST' && url.pathname === '/api/v2/places') {
        posts.push(req.postData);
        return { status: 201, body: { ...sample('places#index')[0], id: 77 } };
      }
      const key = sampleFor(req.method, url);
      return key ? { status: 200, body: sampleText(key) } : { status: 404, body: { error: 'Not found' } };
    });
    await page.goto(`${mock.base}/admin/authorized?token=${token}`);
    await page.waitForPath('/admin/analytics', { timeout: LONG }); // one business (Р3)
    await page.goto(`${mock.base}/admin/`); // a later visit: the list
    await page.waitForText('Your businesses', { timeout: LONG });
    const rows = await page.evaluate(() => [...document.querySelectorAll('ul.list a.row')]
      .map((a) => ({ title: a.querySelector('.row-title').textContent, href: a.getAttribute('href') })));
    assert.deepEqual(rows, [{ title: 'Hyatt Regency Sochi', href: '/admin/analytics?place=1' }]);
    await page.clickText('Add another business');
    await page.waitForText('What are we checking?', { timeout: LONG });
    const form = await page.evaluate(() => ({
      radios: [...document.querySelectorAll('#category-group label.check-row')]
        .map((l) => ({ label: l.innerText.trim(), value: l.querySelector('input').value, checked: l.querySelector('input').checked })),
      disabled: document.querySelector('form.form button[type=submit]').disabled,
    }));
    assert.deepEqual(form.radios, sample('categories#index').map((c) => ({ label: c.title, value: String(c.id), checked: false })));
    assert.deepEqual(form.radios.map((r) => r.label), ['Hotel', 'Cafe']);
    assert.equal(form.disabled, true);
    await pickCategory(page, 'Cafe');
    await page.type('#hotel-title', 'Monmouth Coffee');
    await page.clickText('Continue');
    await page.waitForPath('/admin/hotels/77/offers', { timeout: LONG });
    assert.deepEqual(posts.map((b) => JSON.parse(b)), [{ place: { title: 'Monmouth Coffee', category_id: 2, notes: '' } }]);
    const check = checkRequest({
      url: `${mock.base}/api/v2/places`, method: 'POST', type: 'Fetch', origins: [mock.base], postData: posts[0],
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
    assert.deepEqual(check.problems, [], 'the body conforms to the place params');
    assertNoJsErrors(page);
  });
});
