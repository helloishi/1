// Build 55-41, step 3: the geo part of contract 1.6.0 and the small display changes (judgement calls 55-41 under the
// owner's standing rule "build every function of the contract"). A question with `point` is a geo question asked from
// that point ("*если присутствует point - тип запроса был "гео" (задан из этой точки)", c:898, again c:1206 of 2.0.0): the page
// says "Asked from <point title>" wherever it names the question (step 2, the questions editor, the menu's caption, the
// why and summary windows, the answer popup with "Map ↗", its PDF and "Copy list"). The offers screen reads GET /points
// (c:259, rows c:664-704) once and shows the business's own map point(s): "Map point: <title>" with "Map ↗". The
// summary's dateline names the assistant of its nested response (llm_id, c:1052) when GET /llms knows it: " · by
// ChatGPT". Here: the words, the pure helpers (questionPoint's edge cases, askedPoint, askedFromText, pointMapQuery,
// pointMapsUrl, placePoints, summaryLlm, summaryText's line) and the source and style rules that carry the design. The
// screen: e2e/geo-55-41.test.js. FRONT_DIR points the checks at another copy.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const {
  T, questionPoint, askedPoint, askedFromText, pointMapQuery, pointMapsUrl, placePoints, summaryLlm, summaryText, productName, pointsPath,
} = await import(new URL('texts.js', FRONT).href);
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const code = app.replace(/\/\/.*$/gm, '');
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
// The contract text, always the repository's copy. block(a, b) is the JSON of lines a to b.
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const block = (a, b) => JSON.parse(C.slice(a - 1, b).join('\n'));
const LLMS = block(609, 622); // GET /llms
const POINTS = block(664, 704); // GET /points (Wolk caffee, place 3)
const QUESTIONS = block(788, 897); // GET /questions, row 7 a geo question (Трафальгарская площадь)
const SUMMARIES = block(1037, 1058); // GET /summaries?question_id=5, the nested response with llm_id 1
const POPUP = block(1207, 1318); // GET /analytics_data/<response_id>.json, its question geo
const MAPS = 'https://www.google.com/maps/search/?api=1&query=';
const fnSource = (head) => {
  const at = app.indexOf(head);
  assert.ok(at >= 0, `${head} found`);
  return app.slice(at, app.indexOf('\n}\n', at));
};
const ruleBody = (sel, from = '') => {
  const start = from ? css.indexOf(from) : 0;
  assert.ok(start >= 0, `${from} found`);
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(css.slice(start))?.[1] ?? null;
};
// A point as GET /points has one (c:664-704), with overrides.
const pt = (extra = {}) => ({ ...POINTS[0], ...extra });

describe('the words (texts.js; judgement calls 55-41, the owner can change them)', () => {
  test('"Asked from <title>", "Map point: <title>", " · by <assistant>"; "Map ↗" and its name are the existing ones', () => {
    assert.equal(T.askedFrom('Trafalgar Square'), 'Asked from Trafalgar Square');
    assert.equal(T.mapPoint('The Ned'), 'Map point: The Ned');
    assert.equal(T.summaryBy('ChatGPT'), ' · by ChatGPT');
    assert.equal(`${T.summaryMade('10 Nov 2026, 10:55 (GMT)')}${T.summaryBy('ChatGPT')}`, 'Made 10 Nov 2026, 10:55 (GMT) · by ChatGPT');
    assert.equal(T.mapLink, 'Map');
    assert.equal(T.mapLabel('Trafalgar Square'), 'Open Trafalgar Square in Google Maps (new tab)');
  });
});

describe('questionPoint: edge cases (texts.js, step 1; read since step 3)', () => {
  test('no point: absent, null, not a record, or not a question; a sample question without one (rows 1 and 2)', () => {
    for (const q of [undefined, null, {}, { point: null }, { point: undefined }, { point: 'Trafalgar Square' }, { point: [] }, { point: 5 }, 'q', 7, [], { point_id: 2 }]) {
      assert.equal(questionPoint(q), null, JSON.stringify(q) ?? String(q));
    }
    assert.deepEqual([questionPoint(QUESTIONS[0]), questionPoint(QUESTIONS[1])], [null, null]);
  });

  test('a blank title is null; the point stays while both coordinates are valid, and goes without them', () => {
    assert.equal(questionPoint({ point: pt({ title: '   ' }) }).title, null);
    assert.equal(questionPoint({ point: pt({ title: null }) }).title, null);
    assert.equal(questionPoint({ point: pt({ title: '', lat: null }) }), null, 'neither a title nor both coordinates');
    assert.equal(questionPoint({ point: pt({ title: '\n\t', lng: 'east' }) }), null);
  });

  test('lat / lng: the decimal strings of the samples ("51.507923", "-0.12792", "42.78"), numbers too; out of range or not decimal → null each', () => {
    const p = questionPoint(QUESTIONS[2]);
    assert.deepEqual([p.lat, p.lng], [51.507923, -0.12792]);
    assert.deepEqual([questionPoint({ point: POINTS[0] }).lat, questionPoint({ point: POINTS[0] }).lng], [42.78, 24.55]);
    assert.deepEqual([questionPoint({ point: pt({ lat: 51.5, lng: -0.1 }) }).lat, questionPoint({ point: pt({ lat: 51.5, lng: -0.1 }) }).lng], [51.5, -0.1]);
    for (const [lat, lng] of [['90.1', '0'], ['-90.5', '0'], ['0', '180.01'], ['0', '-181'], ['1e1', '0'], ['51,5', '0'], ['NaN', '0'], [Infinity, 0]]) {
      const q = questionPoint({ point: pt({ lat, lng }) });
      assert.ok(q.lat === null || q.lng === null, `${lat} / ${lng}`);
    }
  });

  test('a point with no place ("famous", place null) has placeId null; a "place" point names its business', () => {
    assert.equal(questionPoint(QUESTIONS[2]).placeId, null);
    assert.equal(questionPoint(QUESTIONS[2]).category, 'famous');
    assert.equal(questionPoint({ point: POINTS[0] }).placeId, 3);
    assert.equal(questionPoint({ point: pt({ place_id: null, place: null }) }).placeId, null);
  });
});

describe('askedPoint and askedFromText (texts.js, step 3)', () => {
  test('the answer\'s own question first (GET /analytics_data/:id, c:1270-1316), else the page\'s; a record with point null is not geo, whatever the page says', () => {
    const page = QUESTIONS[2];
    assert.equal(askedPoint(POPUP.question, null).title, 'Трафальгарская площадь');
    assert.equal(askedPoint(POPUP.question, QUESTIONS[0]).id, 2, 'the popup\'s own question wins over the page\'s plain one');
    assert.equal(askedPoint({ ...POPUP.question, point_id: null, point: null }, page), null, 'point null: a plain question');
    assert.equal(askedPoint(undefined, page).title, 'Трафальгарская площадь', 'no record of its own yet: the page\'s');
    assert.equal(askedPoint({ id: 5, text: 'x' }, page).id, 2, 'a record without the key (an older backend): the page\'s');
    assert.equal(askedPoint(null, QUESTIONS[0]), null);
    assert.equal(askedPoint(null, null), null);
  });

  test('"Asked from <title>" with the title\'s white space as one space, trimmed; nothing for no point or no title', () => {
    assert.equal(askedFromText(questionPoint(QUESTIONS[2])), 'Asked from Трафальгарская площадь');
    assert.equal(askedFromText({ title: '  Trafalgar \n Square ' }), 'Asked from Trafalgar Square');
    for (const p of [null, undefined, {}, { title: null }, { title: '  ' }, { title: 5 }, 'Trafalgar Square', questionPoint({ point: pt({ title: null }) })]) {
      assert.equal(askedFromText(p), '', JSON.stringify(p) ?? String(p));
    }
  });
});

describe('pointMapQuery and pointMapsUrl (texts.js)', () => {
  test('"lat,lng" when both are valid (raw strings or questionPoint\'s numbers); else the title; else nothing', () => {
    assert.equal(pointMapQuery(QUESTIONS[2].point), '51.507923,-0.12792');
    assert.equal(pointMapQuery(questionPoint(QUESTIONS[2])), '51.507923,-0.12792');
    assert.equal(pointMapQuery({ title: 'Trafalgar Square', lat: '51.5', lng: 'west' }), 'Trafalgar Square');
    assert.equal(pointMapQuery({ title: ' ', lat: null, lng: null }), null);
  });

  test('pointMapsUrl: the Google Maps search link mapsUrl builds (owner\'s decision of 23 Oct 2026), its query "lat,lng"; the title without coordinates; \'\' with neither', () => {
    const href = pointMapsUrl(questionPoint(QUESTIONS[2]));
    assert.equal(href, `${MAPS}51.507923%2C-0.12792`);
    assert.equal(new URL(href).searchParams.get('query'), '51.507923,-0.12792');
    assert.equal(pointMapsUrl({ title: 'Trafalgar Square', lat: null, lng: null }), `${MAPS}Trafalgar%20Square`);
    for (const p of [null, undefined, {}, { title: '  ' }, { lat: '91', lng: '0' }]) assert.equal(pointMapsUrl(p), '', JSON.stringify(p) ?? String(p));
  });
});

describe('placePoints (texts.js): the business\'s own map points of GET /points', () => {
  test('the sample (c:664-704): Wolk caffee is place 3\'s; another business has none', () => {
    assert.deepEqual(placePoints(POINTS, 3), [{ id: 1, title: 'Wolk caffee', lat: 42.78, lng: 24.55, placeId: 3, district: 'city', category: 'place' }]);
    assert.deepEqual(placePoints(POINTS, 4), []);
  });

  test('a landmark (no place) is never the business\'s; a point without a title is left out; an id twice: its first row; the list\'s order', () => {
    const rows = [
      pt({ id: 2, place_id: null, place: null, title: 'Trafalgar Square' }),
      pt({ id: 3, title: '  ' }),
      pt({ id: 4, title: 'Back door', place_id: 3 }),
      pt({ id: 1, title: 'Wolk again' }),
      pt({ id: 5, title: 'Not a number', place_id: '3' }),
      'junk', null, [],
    ];
    assert.deepEqual(placePoints([POINTS[0], ...rows], 3).map((p) => [p.id, p.title]), [[1, 'Wolk caffee'], [4, 'Back door']]);
  });

  test('nothing for a bad call: not an array (a failed read gives null), a business that is not an integer', () => {
    for (const [rows, id] of [[null, 3], [undefined, 3], [{}, 3], ['x', 3], [POINTS, '3'], [POINTS, null], [POINTS, 3.5]]) {
      assert.deepEqual(placePoints(rows, id), [], JSON.stringify([rows === POINTS ? 'POINTS' : rows, id]));
    }
  });

  test('GET /points is the contract\'s route (c:259), with no params', () => {
    assert.equal(pointsPath(), '/points');
    assert.match(C[259 - 1], /^GET\s+\/api\/v2\/points\(\.:format\)\s+points#index/);
  });
});

describe('summaryLlm (texts.js): the summary\'s assistant', () => {
  test('the sample\'s nested response (llm_id 1, c:1052) is GET /llms\' ChatGPT (c:610-615); its dateline " · by ChatGPT"', () => {
    const llm = summaryLlm(SUMMARIES[0].response, LLMS);
    assert.equal(llm, LLMS[0]);
    assert.equal(T.summaryBy(productName(llm)), ' · by ChatGPT');
  });

  test('an inactive assistant GET /llms lists is known too; an unknown id, no id or a bad list: null (nothing added)', () => {
    const llms = [...LLMS, { id: 3, active: false, model: 'gemini-2.5-pro', provider: 'google' }];
    assert.equal(summaryLlm({ llm_id: 3 }, llms).provider, 'google');
    for (const [r, l] of [[{ llm_id: 9 }, llms], [{ llm_id: null }, llms], [{}, llms], [{ llm_id: '1' }, llms], [null, llms], [{ llm_id: 1 }, null], [{ llm_id: 1 }, [null, 'x']]]) {
      assert.equal(summaryLlm(r, l), null, JSON.stringify([r, l]));
    }
  });
});

describe('"Copy list" (summaryText) names where a geo question was asked from', () => {
  const base = { place: { title: 'The Ned' }, offering: { title: 'Dog-friendly' }, llm: LLMS[0], p: { id: 1, created_at: '2026-11-10T10:00:00Z', min_position: 1, mentions_count: 1 } };
  const r = (question) => ({ id: 1, created_at: '2026-11-10T10:00:00Z', question, mentions: [] });

  test('the line under the question, from the answer\'s own question (else the page\'s); none for a plain question; no link in text', () => {
    const geo = summaryText({ ...base, question: { id: 2, text: 'Q' }, r: r(POPUP.question) }).split('\n');
    assert.deepEqual(geo.slice(0, 3), ['The Ned · Dog-friendly', `“${POPUP.question.text}”`, 'Asked from Трафальгарская площадь']);
    const fromPage = summaryText({ ...base, question: QUESTIONS[2], r: null }).split('\n');
    assert.deepEqual(fromPage.slice(1, 3), [`“${QUESTIONS[2].text}”`, 'Asked from Трафальгарская площадь']);
    const plain = summaryText({ ...base, question: QUESTIONS[2], r: r({ ...POPUP.question, point: null, point_id: null }) });
    assert.doesNotMatch(plain, /Asked from/, 'the answer\'s own question says it is not geo');
    assert.doesNotMatch(summaryText({ ...base, question: QUESTIONS[0], r: r(null) }), /Asked from/);
    assert.doesNotMatch(summaryText({ ...base, question: QUESTIONS[2], r: null }), /google|https?:/i);
  });
});

describe('app.js: where the page names a question (source rules)', () => {
  test('step 2: the line under the text, before its status, part of the button\'s name (", " for screen readers)', () => {
    const at = app.indexOf('const questionLabel = (q) => {');
    const label = app.slice(at, app.indexOf('\n  };', at));
    assert.match(label, /const geoWords = askedFromText\(questionPoint\(q\)\);/);
    assert.match(label, /h\('span', \{ class: 'q-status q-geo' \}, geoWords\)/);
    // 55-52: the text carries its language; the language/time-of-day badges come after the geo words, before the mark.
    assert.match(label, /h\('span', \{ class: 'q-text', lang: questionTextLang\(q\) \}, q\.text\),\s*geo \? \[h\('span', \{ class: 'sr-only' \}, ', '\), geo\] : null,\s*badges \? \[h\('span', \{ class: 'sr-only' \}, ', '\), badges\] : null,\s*mark \?/);
  });

  test('the questions editor: the line under the text; the bodies stay as the contract says (no point_id, c:351-354)', () => {
    assert.match(app, /geo \? h\('span', \{ class: 'qe-status-mark qe-geo' \}, geo\) : null,/);
    assert.match(app, /const body = \{ question: \{ text: op\.t, offering_id: offering\.id \} \};/);
    assert.doesNotMatch(code, /point_id/, 'never sent, never read by key (questionPoint reads the embedded point)');
  });

  test('the menu: a line of its own under the quoted caption (sideGeo), set by syncReaders', () => {
    assert.match(app, /const sideGeo = h\('p', \{ class: 'side-caption-geo' \}\);/);
    const sync = app.slice(app.indexOf('const syncReaders = ('), app.indexOf('const openReader = ('));
    assert.match(sync, /const geo = askedFromText\(questionPoint\(sel\.question\)\);\s*if \(sideGeo\.textContent !== geo\) sideGeo\.textContent = geo;/);
  });

  test('the reading windows (why, summary): a line under the context line; the offer windows (no question) none', () => {
    const rd = fnSource('function readingDialog(');
    assert.match(rd, /const geo = question \? askedFromText\(questionPoint\(question\)\) : '';/);
    assert.match(rd, /geo \? h\('p', \{ class: 'sheet-context-geo' \}, geo\) : null\)/);
  });

  test('the answer popup: the answer\'s own question first (askedPoint), its line with "Map ↗" (pointLink), drawn again only when it changes', () => {
    const at = app.indexOf('const showHead = (p, r) => {');
    const head = app.slice(at, app.indexOf('\n  };', at));
    assert.match(head, /const point = askedPoint\(r\?\.question, question\);/);
    assert.match(head, /if \(key !== geoKey\) \{/);
    assert.match(head, /replace\(geoLine, geo \? \[h\('span', \{ class: 'headline-geo-words' \}, geo\), ' ', pointLink\(point\)\] : null\);/);
    assert.match(app, /const headline = h\('div', \{ class: 'answer-headline' \}, what, geoLine, ours, jumpBox\);/);
  });

  test('the PDF: under the question title (one answer) or after the question on the cover (several); no map link on paper', () => {
    const report = fnSource('function buildReport(');
    assert.match(report, /const geo = \(r\) => askedFromText\(askedPoint\(r\?\.question, question\)\);/);
    assert.match(report, /h\('h1', \{ class: 'pr-question' \}, quoted\(q\(r\)\)\),\s*geo\(r\) \? h\('p', \{ class: 'pr-geo' \}, geo\(r\)\) : null\]/);
    assert.match(report, /fact\(T\.metaQuestion, \[quoted\(q\(null\)\), geo\(null\) \? ` · \$\{geo\(null\)\}` : null\]\)/);
    assert.doesNotMatch(report, /pointLink|mapLink|pointMapsUrl/);
  });

  test('"Map ↗" of a point is the existing link: a new tab, noopener noreferrer, named "Open <title> in Google Maps (new tab)"; mapsUrl stays the only href builder; never sent to api()', () => {
    assert.match(app, /const pointLink = \(point\) => mapAnchor\(point\?\.title, pointMapsUrl\(point\)\);/);
    const anchor = fnSource('function mapAnchor(');
    assert.match(anchor, /class: 'map-link', href, target: '_blank', rel: 'noopener noreferrer',/);
    assert.match(anchor, /'aria-label': T\.mapLabel\(text\(title\)\.replace\(\/\\s\+\/g, ' '\)\.trim\(\)\),/);
    assert.match(fnSource('function mapLink('), /return mapAnchor\(title, mapsUrl\(title, where\)\);/);
    assert.equal(code.match(/\bpointMapsUrl\(/g)?.length, 2, 'the link and the popup\'s redraw key');
    assert.doesNotMatch(code, /\bapi\([^)]*(?:pointMapsUrl|pointLink|pointMapQuery)/);
  });
});

describe('app.js: GET /points on the offers screen, the summary\'s assistant (source rules)', () => {
  test('ONE GET /points per opening, once GET /places/:id (and /offerings) succeeded; its failure shows nothing and never holds the screen; GET /districts and /point_categories never sent', () => {
    const screen = fnSource('async function offersScreen(');
    assert.equal((screen.match(/pointListPath\(\)/g) || []).length, 1);
    assert.match(screen, /const pointsRead = both\.then\(\(\) => api\('GET', pointListPath\(\)\)\.then\(\(r\) => r\.data, \(err\) => \{[\s\S]*?return null;\s*\}\), \(\) => null\);/);
    assert.ok(screen.indexOf('const pointsRead') < screen.indexOf('[place, offerings] = (await both)'), 'sent with the suggestions\' read, before the screen draws');
    assert.doesNotMatch(screen.slice(screen.indexOf('[place, offerings] = (await both)')), /await pointsRead/, 'never awaited before the screen is drawn');
    assert.match(screen, /pointsRead\.then\(\(data\) => \{\s*if \(!ctx\.alive\(\)\) return;\s*replace\(pointSlot, placePoints\(data, placeId\)\.map\(/);
    assert.match(screen, /T\.mapPoint\(p\.title\.replace\(\/\\s\+\/g, ' '\)\.trim\(\)\)\), ' ', pointLink\(p\)/);
    assert.match(screen, /h\('div', \{ class: 'site' \}, siteSlot, siteStatus\),\s*pointSlot,/, 'under the website\'s box, not in it (its line has no link, decision 82)');
    assert.doesNotMatch(code, /\/districts|\/point_categories/);
  });

  test('the summary\'s dateline and the rail\'s "MADE": " · by <assistant>" from summaryLlm over the page\'s GET /llms, step 3\'s names; the earlier summaries keep the date alone', () => {
    const sb = fnSource('function summaryBlock(');
    assert.match(sb, /^function summaryBlock\(sheet, question, \{ llms = \[\], nameOf = productName \} = \{\}\) \{/);
    assert.match(sb, /const llm = summaryLlm\(response, llms\);\s*return llm \? T\.summaryBy\(nameOf\(llm\)\) : '';/);
    assert.match(sb, /const made = when \? `\$\{T\.summaryMade\(when\)\}\$\{byLine\(latest\.response\)\}` : '';/);
    // Review of step 3: at two columns the dateline is hidden and the rail's "MADE" stands for it, so it names the
    // assistant too.
    assert.match(sb, /say\(madeWhen, when \? `\$\{when\}\$\{byLine\(latest\.response\)\}` : ''\);/);
    assert.match(sb, /`\$\{T\.summaryPrevious\} · \$\{T\.summaryMade\(whenLong\(r\.response\.created_at\)\)\}`/);
    assert.match(app, /fill: \(sheet, base\) => summaryBlock\(sheet, base\.question, \{ llms, nameOf \}\) \}/);
  });
});

describe('styles.css', () => {
  test('the quiet lines: empty takes no room; the menu\'s 12/16 ink-3, two lines at most (one on the folded phone menu); the popup\'s and the windows\' 13/18 ink-2; the map links leave the line\'s height', () => {
    assert.match(ruleBody('.point-slot:empty') ?? '', /display:\s*none/);
    assert.match(ruleBody('.side-caption-geo:empty') ?? '', /display:\s*none/);
    const side = ruleBody('.side-caption-geo') ?? '';
    assert.match(side, /-webkit-line-clamp:\s*2/);
    assert.match(side, /color:\s*var\(--ink-3\);\s*font:\s*400 12px\/16px var\(--sans\)/);
    // Only a line with words: an empty one must never outrank `:empty { display: none }` (the folded phone menu).
    assert.match(ruleBody('.side.is-many .side-caption-geo:not(:empty)') ?? '', /display:\s*block;[^}]*white-space:\s*nowrap;\s*text-overflow:\s*ellipsis/);
    assert.equal(ruleBody('.side.is-many .side-caption-geo'), null);
    assert.match(ruleBody('.headline-geo') ?? '', /color:\s*var\(--ink-2\);\s*font:\s*13px\/18px var\(--sans\)/);
    assert.match(ruleBody('.reading-context > .sheet-context-geo') ?? '', /color:\s*var\(--ink-2\);\s*font:\s*13px\/18px var\(--sans\)/);
    assert.match(ruleBody('.headline-geo .map-link') ?? '', /margin:\s*-7px 0 -7px 4px/, '32px target, 18px line');
    assert.match(ruleBody('.point-line .map-link') ?? '', /margin:\s*-6px 0 -6px 4px/, '32px target, 20px line');
    assert.match(ruleBody('.headline-geo .map-link', '@media (pointer: coarse) {\n  .rival-answer') ?? '', /margin-block:\s*-13px/, '44px target');
    assert.match(ruleBody('.point-line .map-link', '@media (pointer: coarse) {\n  .rival-answer') ?? '', /margin-block:\s*-12px/);
    assert.match(ruleBody('#print-report .pr-geo') ?? '', /font-size:\s*9pt/);
  });
});
