// Pure helpers in texts.js: one result vocabulary (ord, resultShort), one rule for assistant names
// (productName, assistantText) and one date formatter (fmtWhen, zoneName). No DOM needed.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

// FRONT_DIR points the checks at another copy (a mutant or a deployed build), as in static.test.js.
const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const {
  T, ord, resultShort, isNamed, productName, assistantText, fmtWhen, zoneName, zonesOf, orList, otherAssistants, standfirstPieces, findingPieces,
  guideLines, guideSr, answerStats, statsPieces, dayKey, inPeriod, periodStart, periodFromUrl,
} = await import(new URL('texts.js', FRONT).href);

describe('ord', () => {
  test('st / nd / rd / th, with 11-13 (and 111-113) as th', () => {
    const cases = { 1: '1st', 2: '2nd', 3: '3rd', 4: '4th', 11: '11th', 12: '12th', 13: '13th', 21: '21st', 22: '22nd', 23: '23rd',
      101: '101st', 111: '111th', 112: '112th', 113: '113th' };
    for (const [n, want] of Object.entries(cases)) assert.equal(ord(Number(n)), want, n);
  });
});

describe('resultShort', () => {
  const pt = (min_position, mentions_count) => ({ min_position, mentions_count });
  test('ranked → "named Nth", named without a place → "named, not ranked", else "not named"', () => {
    assert.equal(resultShort(pt(3, 1)), 'named 3rd');
    assert.equal(resultShort(pt(1, 2)), 'named 1st');
    assert.equal(resultShort(pt(null, 1)), 'named, not ranked');
    assert.equal(resultShort(pt(null, 0)), 'not named');
    assert.equal(resultShort(pt(0, 0)), 'not named');
  });
  test('0 or a negative min_position is not a place', () => {
    assert.equal(resultShort(pt(0, 1)), 'named, not ranked');
    assert.equal(resultShort(pt(-1, 0)), 'not named');
  });
  test('isNamed follows the same rule', () => {
    assert.deepEqual([pt(3, 1), pt(null, 1), pt(null, 0), pt(0, 0)].map(isNamed), [true, true, false, false]);
  });
  test('no "position" anywhere in the words', () => {
    for (const p of [pt(3, 1), pt(null, 1), pt(null, 0)]) assert.doesNotMatch(resultShort(p), /position/);
    assert.equal(Object.hasOwn(T, 'statusPosition'), false);
  });
});

describe('productName / assistantText', () => {
  test('known providers by product name, others as they come, empty → "AI assistant"', () => {
    assert.equal(productName({ provider: 'openai' }), 'ChatGPT');
    assert.equal(productName({ provider: 'anthropic' }), 'Claude');
    assert.equal(productName({ provider: 'mistral' }), 'Mistral', 'review L3: capitalised, as the matrix\'s small caps show it');
    assert.equal(productName({ provider: 'perplexity' }), 'Perplexity');
    assert.equal(productName({ provider: '' }), 'AI assistant');
    assert.equal(productName({ provider: null }), 'AI assistant');
    assert.equal(productName(null), 'AI assistant');
    assert.equal(productName({ provider: 'toString' }), 'ToString', 'no prototype lookups (capitalised as any unknown provider)');
  });
  test('with a model: "Claude (claude-opus-5-5)"; without: the product alone', () => {
    assert.equal(assistantText({ provider: 'anthropic', model: 'claude-opus-5-5' }), 'Claude (claude-opus-5-5)');
    assert.equal(assistantText({ provider: 'openai', model: ' gpt-4o ' }), 'ChatGPT (gpt-4o)');
    assert.equal(assistantText({ provider: 'openai', model: '' }), 'ChatGPT');
    assert.equal(assistantText({ provider: 'openai' }), 'ChatGPT');
    assert.equal(assistantText({ provider: '', model: null }), 'AI assistant');
  });
});

describe('fmtWhen / zoneName', () => {
  // Expected values come from the same Intl call, not literals: month names depend on ICU ("Sept").
  const fmt = (iso, year) => new Date(iso).toLocaleString('en-GB', {
    day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', ...(year ? { year: 'numeric' } : {}),
  });
  const thisYear = new Date(new Date().getFullYear(), 5, 15, 9, 5).toISOString();
  const lastYear = new Date(new Date().getFullYear() - 1, 11, 28, 10, 0).toISOString();

  test('the year only when asked for or when it is not this year', () => {
    assert.equal(fmtWhen(thisYear), fmt(thisYear, false));
    assert.equal(fmtWhen(thisYear, { year: true }), fmt(thisYear, true));
    assert.equal(fmtWhen(lastYear), fmt(lastYear, true));
    assert.equal(fmtWhen(lastYear, { year: false }), fmt(lastYear, false));
    assert.match(fmtWhen(thisYear), /^\d{1,2} \S+, 09:05$/);
    assert.match(fmtWhen(lastYear), new RegExp(`^28 \\S+ ${new Date().getFullYear() - 1}, 10:00$`));
  });
  test('24-hour clock, no weekday; an invalid date gives ""', () => {
    const late = new Date(new Date().getFullYear(), 2, 3, 0, 7).toISOString();
    assert.match(fmtWhen(late), /, 00:07$/);
    assert.doesNotMatch(fmtWhen(late), /Mon|Tue|Wed|Thu|Fri|Sat|Sun/);
    assert.equal(fmtWhen('not a date'), '');
    assert.equal(fmtWhen(undefined), '');
  });
  test('zoneName is a short zone name or null', () => {
    const z = zoneName('2026-10-20T12:57:00Z');
    assert.ok(z === null || (typeof z === 'string' && z.length > 0), String(z));
    assert.equal(zoneName('not a date'), null);
  });
  test('review V2: zonesOf names each zone of several times once, in time order, so a line never puts a time under another zone', () => {
    const before = process.env.TZ;
    process.env.TZ = 'Europe/London';
    try {
      // The UK clock change of 25 Oct 2026: 16 and 24 Oct are BST, 26 and 29 Oct GMT (API order does not matter).
      assert.equal(zonesOf(['2026-10-29T02:00:00Z', '2026-10-16T02:00:00Z', '2026-10-26T02:00:00Z', '2026-10-24T02:00:00Z']), 'BST/GMT');
      assert.equal(zonesOf(['2026-10-29T02:00:00Z', '2026-10-26T02:00:00Z']), 'GMT');
      assert.equal(T.chartZone(zonesOf(['2026-10-24T02:00:00Z', '2026-10-26T02:00:00Z'])), 'Times are in your time zone (BST/GMT).');
      process.env.TZ = 'Europe/Moscow';
      assert.equal(zonesOf(['2026-10-24T02:00:00Z', '2026-10-26T02:00:00Z']), 'GMT+3');
    } finally {
      if (before === undefined) delete process.env.TZ; else process.env.TZ = before;
    }
    assert.equal(zonesOf([]), null);
    assert.equal(zonesOf(['not a date']), null);
  });
});

describe('popup and point texts', () => {
  test('business wording, the result after the last ": "', () => {
    assert.equal(T.yourResult(resultShort({ min_position: 3, mentions_count: 1 })), 'Your business was named 3rd');
    assert.equal(T.notRankedNote('Claude'), "Claude mentioned your business but didn't give it a place in a list.");
    assert.equal(T.answerFrom('ChatGPT'), 'Answer from ChatGPT');
    assert.equal(T.hotelsNamed + T.count(3), 'Places AI named in this answer, in the order it named them (3)');
    // ТЗ v3 Б/В: the columns' titles, the jump button's screen-reader tail, the note for a mention not found.
    assert.equal(T.fullAnswerTitle, 'Full answer');
    assert.equal(T.showInAnswer, ', show it in the full answer');
    assert.equal(T.notInAnswer, "Couldn't find this in the full answer.");
    for (const gone of ['fullAnswer', 'chartContext']) assert.equal(Object.hasOwn(T, gone), false, `${gone} removed`);
    // ТЗ v6 §4.5 takes the key aboutAnswer again, for another string (an answer under "What AI says about you"): the
    // old "About this answer" toggle stays gone.
    assert.equal(Object.values(T).some((v) => typeof v === 'string' && /about this answer/i.test(v)), false, 'no "About this answer"');
    assert.equal(T.aboutAnswer('ChatGPT', '22 Oct, 01:01'), 'ChatGPT, 22 Oct, 01:01');
    assert.equal(T.pointLabel(3, 4, false, '17 Oct 2026, 09:12', 'GMT+3', 'named 1st'), 'Answer 3 of 4, 17 Oct 2026, 09:12 (GMT+3): named 1st');
    assert.equal(T.pointLabel(4, 4, true, '20 Oct 2026, 15:57', 'GMT+3', 'named 3rd'), 'Answer 4 of 4 (latest), 20 Oct 2026, 15:57 (GMT+3): named 3rd');
  });

  test('ТЗ v3 Г/Д: the strip row and the assistant tabs in the popup', () => {
    assert.equal(T.stripPosition(4, 5, false, '21 Oct, 22:16'), 'Answer 4 of 5 · 21 Oct, 22:16');
    assert.equal(T.stripPosition(5, 5, true, '21 Oct, 22:16'), 'Answer 5 of 5 (latest) · 21 Oct, 22:16');
    assert.equal(T.prevAnswer, 'Previous answer');
    assert.equal(T.nextAnswer, 'Next answer');
    assert.equal(T.stripLabel('Claude'), "Claude's answers to this question");
    assert.equal(T.popupNoAnswers('Claude'), "Claude hasn't answered this question yet.");
  });

  test('ТЗ v3 Е: Save as PDF — the menu, the progress, the failures, the report and the file title', () => {
    assert.deepEqual([T.savePdf, T.pdfThis, T.pdfLast(7), T.pdfAll(5), T.cancel], ['Save as PDF', 'This answer', 'Last 7 answers', 'All 5 answers', 'Cancel']);
    assert.equal(T.pdfPreparing(3, 7), 'Preparing 3 of 7…');
    assert.equal(T.pdfFailed(2, 7, '18 Oct, 09:12; 19 Oct, 21:00'), "2 of 7 answers couldn't be loaded: 18 Oct, 09:12; 19 Oct, 21:00.");
    assert.equal(T.pdfSaveWithout, 'Save without them');
    assert.equal(T.pdfMissing, "This answer couldn't be loaded.");
    assert.equal(T.reportTitle('WOLK'), 'How AI names WOLK');
    assert.deepEqual([T.reportScope('last', 7), T.reportScope('all', 5), T.reportScope('this', 1)], ['Last 7', 'All 5', 'This answer']);
    assert.equal(T.reportAnswerHead(5, 5, '21 Oct 2026, 22:16 (BST)'), 'Answer 5 of 5 · 21 Oct 2026, 22:16 (BST)');
    assert.equal(T.reportRow(5, 9), '5 of 9');
    assert.equal(T.pdfFileTitle('WOLK', 'Claude', 'Last 7', '2026-10-21'), 'WOLK – Claude – Last 7 – 2026-10-21');
    // The title becomes a file name: none of / \ : * ? " < > | survive, whatever the business is called.
    const odd = T.pdfFileTitle('A/B: "C"?', 'Claude', 'All 5', '2026-10-21');
    assert.doesNotMatch(odd, /[/\\:*?"<>|]/);
    assert.equal(odd, 'A B   C   – Claude – All 5 – 2026-10-21');
  });
});

describe('step 4 copy (П3, П5, Р1)', () => {
  const llm = (id, provider, model) => ({ id, active: true, provider, model });
  const gpt = llm(1, 'openai', 'gpt-4o');
  test('orList: "A", "A or B", "A, B or C"', () => {
    assert.deepEqual([[], ['A'], ['A', 'B'], ['A', 'B', 'C'], ['A', 'B', 'C', 'D']].map(orList), ['', 'A', 'A or B', 'A, B or C', 'A, B, C or D']);
  });
  test('otherAssistants: other products once each; the same product by its full name; never the current one', () => {
    const claude = llm(2, 'anthropic', 'claude-opus-5-5');
    assert.deepEqual(otherAssistants(gpt, [gpt]), []);
    assert.deepEqual(otherAssistants(gpt, [gpt, claude]), ['Claude']);
    assert.deepEqual(otherAssistants(gpt, [gpt, claude, llm(5, 'anthropic', 'claude-haiku'), llm(7, 'mistral', 'large')]), ['Claude', 'Mistral']);
    assert.deepEqual(otherAssistants(gpt, [gpt, llm(4, 'openai', 'gpt-4o-mini'), claude]), ['ChatGPT (gpt-4o-mini)', 'Claude']);
    assert.deepEqual(otherAssistants(gpt, [gpt, llm(4, 'openai', 'gpt-4o')]), [], 'a twin of the current one is not suggested');
  });
  test('ТЗ v5 F → 29 Oct 2026: the first entry of an active question is "Asked tonight" (the nightly automation); the other empty states promise no time (review UX10, UX6)', () => {
    // Owner's decisions of 29 Oct 2026: exact words.
    assert.equal(T.askedTonight, 'Asked tonight');
    assert.equal(T.askedTonightBody, 'AI assistants will be asked this question tonight. Answers will appear on the chart tomorrow.');
    // Review F1 (30 Oct 2026): ТЗ v5 F's words stay for a chosen assistant's empty column while another assistant's
    // answers to the question are in memory (the question has been asked: no "Asked tonight").
    assert.equal(T.noDataTitle('ChatGPT'), 'No answers from ChatGPT yet');
    assert.equal(T.noDataBody('ChatGPT'), 'AI check asks ChatGPT this question. Answers appear here as they come in.');
    assert.equal(T.noDataTitleMany('ChatGPT or Gemini'), 'No answers from ChatGPT or Gemini yet');
    assert.equal(T.noDataBodyMany(), 'AI check asks each of them this question. Answers appear here as they come in.');
    assert.equal(T.noDataTry('Claude'), 'Claude has answers to this question.');
    assert.equal(T.noDataTryMany('Claude and Gemini'), 'Claude and Gemini have answers to this question.');
    assert.equal(T.seeWhichAnswered, 'See which questions have answers');
    assert.equal(T.noQuestionsMore, 'Questions are what people ask AI assistants about it. Add one in step 2.');
    assert.equal(T.matrixNote, "No answers yet: this AI assistant hasn't answered this question so far. Answers appear here as they come in.");
    // Review F2/M1 (30 Oct 2026): the matrix keeps its grid when nothing has answers ("Asked tonight" rows).
    for (const k of ['matrixEmpty', 'matrixEmptyMore']) assert.equal(Object.hasOwn(T, k), false, `${k} removed`);
    for (const k of ['noData', 'noDataMany', 'noDataTail']) assert.equal(Object.hasOwn(T, k), false, `${k} removed`);
    for (const v of [T.noDataTry('B'), T.paused, T.pausedNoAnswers, T.pausedLine('12 Oct'), T.pausedNow,
      T.chartNeedsOption, T.noQuestionsFor('X'), T.noQuestionsMore, T.chooseOtherOffer, T.matrixNote, T.noDataTitle('X'), T.noDataBody('X'), T.noDataTitleMany('X or Y'), T.noDataBodyMany()]) {
      assert.doesNotMatch(v, /will appear|soon|shortly|within|minute|hour|daily|every day|week|tomorrow|schedule/i, v);
    }
  });
  test('fixed copy of step 4 and the preview', () => {
    assert.equal(T.chartTitle, 'Answers over time');
    assert.equal(T.chartNeedsOption, 'Nothing to show yet. Start by adding what your business offers.');
    assert.equal(T.noQuestionsFor('Sea view'), 'No questions for \u201cSea view\u201d yet');
    assert.equal(T.chooseOtherOffer, 'Choose something else you offer.');
    assert.equal(T.noQuestions, 'No questions yet');
    assert.equal(T.noOptions, 'Nothing added yet');
    assert.equal(T.addOptions, 'Add what you offer');
    assert.equal(T.loadingAnswers, 'Loading answers\u2026');
    assert.equal(T.couldntLoadAnswers, "Couldn't load the answers");
    assert.equal(T.chartZone('GMT+3'), 'Times are in your time zone (GMT+3).');
    assert.equal(T.chartZone(null), 'Times are your local time.');
    assert.deepEqual([T.latestLabel, T.readLatest], ['Latest answer', 'Read the latest answer']);
    assert.equal(Object.hasOwn(T, 'latestInside'), false, 'ТЗ v5 G 9: the preview\'s second line is gone');
    assert.equal(T.latestCallout(), 'Latest', 'ТЗ v5 G 8: the label at the latest dot has no result');
    assert.equal(T.analyticsIntro, 'Each dot on the chart is one answer: the higher the dot, the higher the AI assistant ranked your business.');
    assert.equal(T.answerTitleShort, 'Answer');
    assert.equal(Object.hasOwn(T, 'chartNeedsQuestion'), false, 'chartNeedsQuestion removed');
  });
  test('standfirstPieces: four templates, odd pieces bold', () => {
    const p = (id, iso, pos, m) => ({ id, created_at: iso, min_position: pos, mentions_count: m });
    const year = new Date().getFullYear();
    const a = p(1, `${year}-09-08T04:29:00Z`, 4, 1), b = p(2, `${year}-09-29T11:02:00Z`, null, 0);
    const c = p(3, `${year}-10-17T06:12:00Z`, 1, 1), d = p(4, `${year}-10-20T12:57:00Z`, 3, 1);
    const w = (x) => fmtWhen(x.created_at);
    const bold = (pieces) => pieces.filter((_, i) => i % 2);
    let s = standfirstPieces([a, b, c, d], gpt, 'Hyatt');
    assert.equal(s.join(''), `ChatGPT named Hyatt in 3 of its 4 answers to this question. Latest answer (${w(d)}): named 3rd. Previous answer (${w(c)}): named 1st.`);
    assert.deepEqual(bold(s), ['3 of its 4', 'named 3rd', 'named 1st']);
    s = standfirstPieces([c, d], gpt, 'Hyatt');
    assert.equal(s.join(''), `ChatGPT named Hyatt in all 2 of its answers to this question. Latest answer (${w(d)}): named 3rd. Previous answer (${w(c)}): named 1st.`);
    assert.deepEqual(bold(s), ['all 2', 'named 3rd', 'named 1st']);
    s = standfirstPieces([b, p(5, `${year}-10-21T08:00:00Z`, null, 0)], llm(2, 'anthropic', 'x'), 'Hyatt');
    assert.equal(s.join(''), `Claude did not name Hyatt in any of its 2 answers to this question. Latest answer: ${fmtWhen(`${year}-10-21T08:00:00Z`)}.`);
    assert.deepEqual(bold(s), ['2']);
    s = standfirstPieces([d], gpt, 'Hyatt');
    assert.equal(s.join(''), `ChatGPT has given one answer to this question so far (${w(d)}): named 3rd. Each new answer adds a dot.`);
    assert.deepEqual(bold(s), ['named 3rd']);
    assert.match(standfirstPieces([p(6, `${year - 1}-12-28T07:00:00Z`, 2, 1), d], gpt, 'H').join(''), new RegExp(`Previous answer \\(28 Dec ${year - 1}, `));
  });
  test('findingPieces: the visible finding is k of n only, odd pieces bold; the latest answer is left to the preview', () => {
    const p = (id, iso, pos, m) => ({ id, created_at: iso, min_position: pos, mentions_count: m });
    const a = p(1, '2026-09-08T04:29:00Z', 4, 1), b = p(2, '2026-09-29T11:02:00Z', null, 0);
    const c = p(3, '2026-10-17T06:12:00Z', 1, 1), d = p(4, '2026-10-20T12:57:00Z', 3, 1);
    const bold = (pieces) => pieces.filter((_, i) => i % 2);
    const cases = [
      [[a, b, c, d], gpt, 'ChatGPT named Hyatt in 3 of its 4 answers to this question.', ['3 of its 4']],
      [[c, d], gpt, 'ChatGPT named Hyatt in all 2 of its answers to this question.', ['all 2']],
      [[b, p(5, '2026-10-21T08:00:00Z', null, 0)], llm(2, 'anthropic', 'x'), 'Claude did not name Hyatt in any of its 2 answers to this question.', ['any of its 2']],
      [[d], gpt, 'ChatGPT has answered this question once so far.', ['once']],
      [[p(6, '2026-10-20T12:57:00Z', null, 1), b], gpt, 'ChatGPT named Hyatt in 1 of its 2 answers to this question.', ['1 of its 2']],
    ];
    for (const [points, model, text, strong] of cases) {
      const s = findingPieces(points, model, 'Hyatt');
      assert.equal(s.join(''), text);
      assert.deepEqual(bold(s), strong);
      assert.doesNotMatch(s.join(''), /Latest|Previous/, 'no latest or previous answer in the visible finding');
    }
    assert.deepEqual(T.chartFindingOne('Gemini'), ['Gemini has answered this question ', 'once', ' so far.']);
  });
});

// Section 8 rows of package D (sign-in, start, new business, offers, errors) and the owner's Р5–Р7, business wording.
describe('end-to-end copy (section 11, Р5–Р7)', () => {
  test('sign-in, start, new business, errors', () => {
    assert.equal(T.signInText, 'Your access link is missing or has expired. Please sign in to get a new one.');
    assert.equal(T.signInAgain, 'Please sign in again to continue.');
    assert.equal(T.chooseHotel, 'Choose a business to see how AI assistants name it');
    assert.equal(T.creating, 'Creating…');
    assert.equal(T.couldntCreate, "Couldn't create the business");
    assert.equal(T.couldntLoad, "Couldn't load this page");
    assert.equal(Object.hasOwn(T, 'somethingWrong'), false, 'somethingWrong removed');
    assert.equal(T.hotelNotFoundHint, 'It may have been removed, or the link is wrong.');
    assert.equal(T.checkField, 'Please check the field');
  });
  test('offers: hints, labels, Р5 button, Р6 errors and counter, duplicates', () => {
    assert.equal(T.offerHint, "Tick 5–8 things people choose you for, in the words they'd use: a product, a service, a dish, an occasion. One line per idea, no repeats.");
    assert.equal(T.offerHintEmpty, "Add 5–8 things people choose you for, one at a time, in the words they'd use: a product, a service, a dish, an occasion."); // review UX12
    assert.equal(T.ownPlaceholder, 'e.g. Free parking');
    assert.deepEqual([T.pickAtLeastOne, T.addAtLeastOne, T.addOption], ['Tick at least one', 'Add at least one', 'Add your own']);
    assert.equal(T.save, 'Save and continue');
    assert.equal(T.saving(1, 3), 'Saving 1 of 3');
    assert.equal(T.selected(2), '2 selected');
    assert.equal(T.selected(2, 0), '2 selected');
    assert.equal(T.selected(2, 1), '2 selected · 1 not saved');
    assert.equal(T.notSaved, 'Not saved yet');
    assert.equal(T.couldntSave('Rooftop bar'), "Couldn't save “Rooftop bar”. Your ticks are kept; press Save and continue to try again.");
    assert.equal(T.couldntRemove('Spa'), "Couldn't remove “Spa”. Your ticks are kept; press Save and continue to try again.");
    assert.equal(T.nameTaken('Dog-friendly'), '“Dog-friendly” is already in the list');
    assert.equal(T.backToAnswers, 'Back to answers');
    assert.equal(T.renameLabel('Spa'), 'Rename Spa');
  });
  test('Р7 path line and document titles', () => {
    assert.deepEqual([T.hotel, T.offerings, T.pathAnswers, T.pathLabel], ['Business', 'What you offer', 'Answers', 'Steps']);
    assert.equal(T.docTitle(T.signIn), 'Sign in · AI check');
    assert.deepEqual([T.yourHotels, T.newHotel, T.offersTitle('The Ned'), T.analyticsDocTitle('The Ned'), T.hotelNotFound].map(T.docTitle), [
      'Your businesses · AI check', 'New business · AI check', 'The Ned — what you offer · AI check',
      'How AI names The Ned · AI check', 'Business not found · AI check',
    ]);
  });
});

// ТЗ v4 4.1/4.2: the statistics from the loaded points, and the note on the chart (2.2).
describe('answerStats and statsPieces (ТЗ v4 4)', () => {
  const p = (iso, pos, m = pos ? 1 : 0) => ({ id: Math.random(), created_at: iso, min_position: pos, mentions_count: m });
  const day = (d, h = 9) => new Date(Date.UTC(2026, 9, d, h)).toISOString();
  const pieces = (pts) => statsPieces(answerStats(pts));
  const inZone = (tz, fn) => {
    const was = process.env.TZ;
    process.env.TZ = tz;
    try { return fn(); } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
  };

  test('no answers → null; nothing to say → no pieces', () => {
    assert.equal(answerStats([]), null);
    assert.equal(answerStats(null), null);
    assert.deepEqual(statsPieces(null), []);
  });
  test('one answer: the numbers, but no line (the finding says "once" and the preview the rest)', () => {
    const s = answerStats([p(day(20), 3)]);
    assert.deepEqual([s.n, s.named, s.notNamed, s.m, s.best, s.usual, s.always, s.days], [1, 1, 0, 1, 3, null, null, 1]);
    assert.deepEqual(statsPieces(s), []);
  });
  test('row A: "Usually 3rd · Best 1st · Answered on 4 different days" (no "Not named in 1 answer": the finding has 3 of 4)', () => {
    const rowA = [p('2026-09-08T04:29:00Z', 4), p('2026-09-29T11:02:00Z', null), p('2026-10-17T06:12:00Z', 1), p('2026-10-20T12:57:00Z', 3)];
    const s = answerStats(rowA);
    assert.deepEqual([s.n, s.named, s.notNamed, s.ranked, s.best, s.usual, s.days], [4, 3, 1, [1, 3, 4], 1, 3, 4]);
    assert.deepEqual(statsPieces(s), ['Usually 3rd', 'Best 1st', 'Answered on 4 different days']);
  });
  test('the owner\'s screenshots: 23.jpg "Usually 1st · Answered on 4 different days", 22.jpg "Answered on 2 different days" (London and Moscow)', () => {
    const s23 = [['2026-10-19T18:07:00Z', 1], ['2026-10-20T10:00:00Z', 1], ['2026-10-21T06:00:00Z', 3], ['2026-10-21T09:30:00Z', 2], ['2026-10-21T14:28:00Z', 1],
      ['2026-10-21T17:00:00Z', 1], ['2026-10-21T19:30:00Z', 2], ['2026-10-21T21:45:00Z', 2], ['2026-10-22T00:01:00Z', 1]].map(([iso, pos]) => p(iso, pos));
    const s22 = ['2026-10-21T14:29:00Z', '2026-10-21T15:21:00Z', '2026-10-21T15:52:00Z', '2026-10-21T19:37:00Z', '2026-10-22T00:02:00Z'].map((iso) => p(iso, null));
    for (const tz of ['Europe/London', 'Europe/Moscow']) {
      inZone(tz, () => {
        assert.deepEqual(pieces(s23), ['Usually 1st', 'Answered on 4 different days'], tz);
        assert.deepEqual(pieces(s22), ['Answered on 2 different days'], `${tz}: k = 0 has no "Not named" (the finding says "any of its 5")`);
      });
    }
  });
  test('all on one day → "All on 22 Oct" (the year only when it is not this year)', () => {
    const year = new Date().getFullYear();
    const d1 = new Date(year, 9, 22, 9).toISOString(), d2 = new Date(year, 9, 22, 18).toISOString();
    const s = answerStats([p(d1, 2), p(d2, 1)]);
    assert.equal(s.days, 1);
    assert.equal(s.onlyDay, '22 Oct');
    assert.deepEqual(statsPieces(s), ['Best 1st', 'All on 22 Oct']);
    const old = answerStats([p(new Date(year - 1, 9, 22, 9).toISOString(), 2), p(new Date(year - 1, 9, 22, 18).toISOString(), 2)]);
    assert.equal(old.onlyDay, `22 Oct ${year - 1}`, 'another year shows it');
    // 20 Oct of two years: two days, not one.
    assert.equal(answerStats([p(new Date(year - 1, 9, 20, 9).toISOString(), 2), p(new Date(year, 9, 20, 9).toISOString(), 2)]).days, 2);
  });
  test('two places → only "Best"; [1,2,3,4] (two middle places, 2nd and 3rd) → no usual place, "Best 1st" (review F3)', () => {
    assert.deepEqual(pieces([p(day(1), 4), p(day(2), 2)]), ['Best 2nd', 'Answered on 2 different days']);
    assert.deepEqual(pieces([p(day(1), 4), p(day(2), 2), p(day(3), 3), p(day(4), 1)]), ['Best 1st', 'Answered on 4 different days']);
    assert.equal(answerStats([p(day(1), 4), p(day(2), 2), p(day(3), 3), p(day(4), 1)]).usual, null);
    // An odd count, or an even one whose middle places agree: the median, a place really given.
    assert.equal(answerStats([p(day(1), 4), p(day(2), 2), p(day(3), 3)]).usual, 3);
    assert.deepEqual(pieces([p(day(1), 1), p(day(2), 2), p(day(3), 2), p(day(4), 5)]), ['Usually 2nd', 'Best 1st', 'Answered on 4 different days']);
  });
  test('review F3: [1, 1, 9, 9] with the latest two 9th is not "Usually 1st" (nor "Usually 9th"): Best only', () => {
    const split = [p(day(1), 1), p(day(2), 1), p(day(3), 9), p(day(4), 9)];
    assert.equal(answerStats(split).usual, null);
    assert.deepEqual(pieces(split), ['Best 1st', 'Answered on 4 different days']);
  });
  test('review F3: "Usually" only when the business had a place in more than half of all answers', () => {
    // 3 of 10 ranked (2nd, 3rd, 1st), 7 not named: no usual place, the best one only.
    const sparse = [p(day(1), 2), p(day(2), 3), p(day(3), 1), ...Array.from({ length: 7 }, (_, i) => p(day(4 + i), null))];
    assert.equal(answerStats(sparse).usual, null);
    assert.deepEqual(pieces(sparse), ['Best 1st', 'Answered on 10 different days']);
    // Half exactly (3 of 6) is not more than half; 4 of 6 is.
    const half = [p(day(1), 2), p(day(2), 2), p(day(3), 2), p(day(4), null), p(day(5), null), p(day(6), null)];
    assert.deepEqual(pieces(half), ['Best 2nd', 'Answered on 6 different days']);
    assert.deepEqual(pieces([...half.slice(0, 3), p(day(4), 3), p(day(5), null), p(day(6), null)]), ['Usually 2nd', 'Answered on 6 different days']);
  });
  test('review V7: every answer at the same place → "Always 1st" (not "Usually"), with no "Best"', () => {
    const all1 = Array.from({ length: 8 }, (_, i) => p(day(14 + i), 1));
    assert.equal(answerStats(all1).always, 1);
    assert.deepEqual(pieces(all1), ['Always 1st', 'Answered on 8 different days']);
    assert.deepEqual(pieces([p(day(1), 3), p(day(2), 3)]), ['Always 3rd', 'Answered on 2 different days']);
    // One answer without the place: not "always" any more.
    assert.deepEqual(pieces([...all1.slice(0, 7), p(day(30), null)]), ['Usually 1st', 'Answered on 8 different days']);
    assert.deepEqual(pieces([...all1.slice(0, 7), p(day(30), null, 1)]), ['Usually 1st', 'Answered on 8 different days'], 'named without a place');
  });
  test('best = usual → only "Usually"', () => {
    assert.deepEqual(pieces([p(day(1), 1), p(day(2), 1), p(day(3), 5)]), ['Usually 1st', 'Answered on 3 different days']);
  });
  test('named but never given a place → "Never given a place", also with some not named (no "Not named in x")', () => {
    assert.deepEqual(pieces([p(day(1), null, 2), p(day(2), null, 1)]), ['Never given a place', 'Answered on 2 different days']);
    assert.deepEqual(pieces([p(day(1), null, 2), p(day(2), null, 0), p(day(3), null, 0)]), ['Never given a place', 'Answered on 3 different days']);
  });
  test('min_position 0, null, NaN, negative or Infinity is no place (the chart\'s rule)', () => {
    const s = answerStats([p(day(1), 0, 1), p(day(2), null, 0), p(day(3), NaN, 0), p(day(4), -2, 0), p(day(5), Infinity, 0), p(day(6), 3)]);
    assert.deepEqual([s.named, s.notNamed, s.ranked], [2, 4, [3]]);
    assert.ok([p(day(1), 0, 1), p(day(6), 3)].every(isNamed));
  });
  test('k = 0: no "Not named" piece (the finding already says it), only the days', () => {
    assert.deepEqual(pieces([p(day(1), null), p(day(2), null)]), ['Answered on 2 different days']);
  });
  test('days are local dates: 23:30Z is the same day in London and the next one in Moscow', () => {
    const pts = [p('2026-10-20T10:00:00Z', 1), p('2026-10-20T22:30:00Z', 1)];
    assert.equal(inZone('Europe/London', () => answerStats(pts).days), 1, 'London (BST): 23:30 on the 20th');
    assert.equal(inZone('Europe/Moscow', () => answerStats(pts).days), 2, 'Moscow: 01:30 on the 21st');
    assert.equal(inZone('Europe/Moscow', () => dayKey(new Date('2026-10-20T22:30:00Z'))), '2026-10-21');
  });
  test('copy: no "Not named in x answers" anywhere (review V6/A1); the cover says k of n in plain words (V5/F5)', () => {
    assert.equal(Object.hasOwn(T, 'statsNotNamed'), false);
    assert.equal(T.statsAlways('1st'), 'Always 1st');
    assert.deepEqual([T.reportSummary, T.reportNamedOf(4, 7)], ['Summary', 'Named in 4 of 7']);
    assert.equal(T.reportNamedOf(0, 5), 'Not named in any of 5');
    assert.equal(T.reportNamedOf(10, 10), 'Named in all 10');
  });
});

describe('guideLines and guideSr (ТЗ v4 2.2, ТЗ v5 G 7)', () => {
  test('k = 0: which businesses were named (no name, nothing bold); k ≥ 1: the full answer and who else', () => {
    assert.deepEqual(guideLines(0, 5, false), [{ text: 'Click a dot to see which', strong: false }, { text: 'businesses were named.', strong: false }]);
    assert.deepEqual(guideLines(3, 9, false), [{ text: 'Click a dot to see the full answer', strong: false }, { text: 'and who else was named.', strong: false }]);
    assert.equal(guideLines.length, 3, 'guideLines(k, n, touch): no name');
    for (const k of ['guideNotNamed', 'guideYourBusiness', 'guideSeeWho']) assert.equal(Object.hasOwn(T, k), false, `${k} removed`);
  });
  test('one answer says "the dot"; touch says Tap', () => {
    assert.equal(guideLines(1, 1, false)[0].text, 'Click the dot to see the full answer');
    assert.equal(guideLines(0, 1, true)[0].text, 'Tap the dot to see which');
    assert.equal(guideLines(2, 4, true)[0].text, 'Tap a dot to see the full answer');
  });
  test('screen readers: one sentence, no click or tap, no name', () => {
    assert.equal(guideSr(0), 'Open an answer to see which businesses were named.');
    assert.equal(guideSr(4), 'Open an answer to read it in full and see who else was named.');
    for (const s of [guideSr(0), guideSr(1)]) assert.doesNotMatch(s, /click|tap|wasn't/i);
  });
  test('the old hint is gone', () => {
    assert.equal(Object.hasOwn(T, 'chartHintClick') || Object.hasOwn(T, 'chartHintTap'), false);
  });
});

describe('calendar copy (ТЗ v4 3)', () => {
  test('the position, the calendar, a day, its times', () => {
    assert.equal(T.posChoose, ', choose a day');
    assert.deepEqual([T.calLabel, T.calPrev, T.calNext], ['Choose a day', 'Previous month', 'Next month']);
    assert.deepEqual(T.calWeekdays, ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
    assert.deepEqual(T.calWeekdaysLong, ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);
    assert.equal(T.calDay('Tuesday 21 October', 3), 'Tuesday 21 October: 3 answers');
    assert.equal(T.calDay('Tuesday 21 October', 1), 'Tuesday 21 October: 1 answer');
    assert.equal(T.calTimesTitle('21 Oct', 3), '21 Oct · 3 answers');
    assert.equal(T.calTime('16:35', 'named 2nd'), '16:35 · named 2nd');
  });
});

// ТЗ v5 B: the period over the chart, in the browser only.
describe('the period (ТЗ v5 B)', () => {
  const p = (id, iso, pos = 1, m = 1) => ({ id, created_at: iso, min_position: pos, mentions_count: m });
  const gpt5 = { id: 1, provider: 'openai', model: 'gpt-4o', active: true };
  // Review F5: local calendar days in the viewer's zone (Europe/London here): today and the 6 days before it.
  const inZone = (zone, fn) => {
    const was = process.env.TZ;
    process.env.TZ = zone;
    try { return fn(); } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
  };
  test('inPeriod (review F5): today and the days before it from local midnight, the edge included; the order kept; no days = every point (a copy)', () => inZone('Europe/London', () => {
    const now = Date.parse('2026-10-22T12:00:00Z'); // Thursday 22 Oct, 13:00 BST
    // 7 days: from Friday 16 Oct 00:00 BST (15 Oct 23:00Z).
    const edge = p(1, '2026-10-15T23:00:00Z'), before = p(2, '2026-10-15T22:59:59.999Z'), mid = p(3, '2026-10-20T00:00:00Z'), last = p(4, '2026-10-22T12:00:00Z');
    const all = [before, edge, mid, last];
    assert.deepEqual(inPeriod(all, 7, now).map((x) => x.id), [1, 3, 4], 'local midnight six days back is in, a millisecond earlier is out');
    assert.deepEqual(inPeriod(all, 30, now).map((x) => x.id), [2, 1, 3, 4]);
    assert.equal(new Date(periodStart(30, now)).toISOString(), '2026-09-22T23:00:00.000Z', '30 days: from 23 Sept 00:00 BST');
    const copy = inPeriod(all, null, now);
    assert.deepEqual(copy, all);
    assert.notEqual(copy, all, 'a new array');
    assert.deepEqual(inPeriod(null, 7, now), []);
    assert.deepEqual(inPeriod([p(5, 'not a date')], 7, now), [], 'a broken date is never in a period');
  }));
  test('review F5: an assistant answering daily has at most 7 days "in the last 7 days" (was 8 with a rolling 168 h)', () => inZone('Europe/London', () => {
    const now = Date.parse('2026-10-22T12:00:00Z');
    const daily = [15, 16, 17, 18, 19, 20, 21].map((d) => p(d, `2026-10-${d}T13:00:00Z`)).concat(p(40, '2026-10-22T09:00:00Z'));
    const week = inPeriod(daily, 7, now);
    assert.deepEqual(week.map((x) => x.id), [16, 17, 18, 19, 20, 21, 40]);
    assert.equal(answerStats(week).days, 7);
    assert.equal(findingPieces(week, gpt5, 'WOLK', 7).join(''), 'ChatGPT named WOLK in all 7 of its answers to this question in the last 7 days.');
  }));
  test('review F5: across the change from BST to GMT the period still starts at local midnight', () => inZone('Europe/London', () => {
    const now = Date.parse('2026-11-01T00:30:00Z'); // Sunday 1 Nov, 00:30 GMT; summer time ended on 25 Oct
    assert.equal(new Date(periodStart(7, now)).toISOString(), '2026-10-26T00:00:00.000Z', '7 days: from Monday 26 Oct 00:00 GMT');
    assert.equal(new Date(periodStart(30, now)).toISOString(), '2026-10-02T23:00:00.000Z', '30 days: from 3 Oct 00:00 BST');
    const pts = [p(1, '2026-10-25T00:00:00Z'), p(2, '2026-10-25T23:59:59Z'), p(3, '2026-10-26T00:00:00Z'), p(4, '2026-11-01T00:10:00Z')];
    assert.deepEqual(inPeriod(pts, 7, now).map((x) => x.id), [3, 4], 'Sunday 25 Oct is the eighth day back');
    assert.deepEqual(inPeriod(pts, 1, now).map((x) => x.id), [4], 'one day: today since midnight');
  }));
  test('periodFromUrl: "7" and "30"; anything else is all answers (null)', () => {
    for (const [v, want] of [['7', 7], ['30', 30], [null, null], ['', null], ['14', null], ['7 ', null], ['all', null], ['07', null]]) assert.equal(periodFromUrl(v), want, String(v));
  });
  test('texts: the segments, the tail, the empty period, the PDF scope', () => {
    assert.deepEqual([T.period, T.period7, T.period30, T.periodAll], ['Period', '7 days', '30 days', 'All']);
    assert.equal(T.inLast(7), ' in the last 7 days');
    assert.equal(T.inLast(null), '');
    assert.equal(T.emptyPeriod(7), 'No answers in the last 7 days.');
    assert.equal(T.emptyPeriodLatest('12 Oct'), 'The latest answer is from 12 Oct.');
    assert.equal(T.showAll, 'Show all answers');
    assert.equal(T.reportPeriodScope('All 5', 7), 'All 5 · last 7 days');
    assert.equal(T.reportPeriodScope('All 5', null), 'All 5');
  });
  test('findingPieces and standfirstPieces say the period after "this question"; one answer says "in the last 7 days" for "so far"', () => {
    const a = p(1, '2026-10-17T06:12:00Z', 1, 1), b = p(2, '2026-10-18T06:12:00Z', null, 0), c = p(3, '2026-10-20T12:57:00Z', 3, 1);
    assert.equal(findingPieces([a, b, c], gpt5, 'WOLK', 7).join(''), 'ChatGPT named WOLK in 2 of its 3 answers to this question in the last 7 days.');
    assert.equal(findingPieces([a, c], gpt5, 'WOLK', 30).join(''), 'ChatGPT named WOLK in all 2 of its answers to this question in the last 30 days.');
    assert.equal(findingPieces([b, b], gpt5, 'WOLK', 7).join(''), 'ChatGPT did not name WOLK in any of its 2 answers to this question in the last 7 days.');
    assert.deepEqual(findingPieces([c], gpt5, 'WOLK', 7), ['ChatGPT has answered this question ', 'once', ' in the last 7 days.']);
    assert.equal(findingPieces([a, b, c], gpt5, 'WOLK').join(''), 'ChatGPT named WOLK in 2 of its 3 answers to this question.', 'all answers: as before');
    assert.match(standfirstPieces([a, b, c], gpt5, 'WOLK', 7).join(''), /^ChatGPT named WOLK in 2 of its 3 answers to this question in the last 7 days\. Latest answer \(/);
    assert.match(standfirstPieces([c], gpt5, 'WOLK', 7).join(''), /^ChatGPT has given one answer to this question in the last 7 days \(/);
    assert.match(standfirstPieces([c], gpt5, 'WOLK').join(''), /^ChatGPT has given one answer to this question so far \(/);
    assert.match(standfirstPieces([b, b], gpt5, 'WOLK', 30, 'ChatGPT (gpt-4o)').join(''), /^ChatGPT \(gpt-4o\) did not name WOLK in any of its 2 answers to this question in the last 30 days\./, 'the name as the page says it');
  });
  test('ТЗ v5 A texts: the hint, the last one stays, the table, a point of several series', () => {
    assert.equal(T.assistantHint, 'Choose one or more');
    assert.equal(T.keepOne, 'At least one AI assistant stays selected.');
    assert.equal(T.compareCaption('WOLK', T.inLast(30)), 'How often each AI assistant named WOLK in the last 30 days');
    assert.deepEqual(T.compareCols, ['AI assistant', 'Named', 'Place', 'Latest answer']);
    assert.equal(T.compareReadLabel('Claude'), "Read Claude's latest answer");
    assert.equal(T.compareNoAnswersPeriod(7), 'No answers in the last 7 days');
    assert.equal(T.pointLabelOf('Claude', 3, 5, false, '21 Oct 2026, 16:52', 'BST', 'not named'), 'Claude, answer 3 of 5, 21 Oct 2026, 16:52 (BST): not named');
    assert.equal(T.pointLabelOf('ChatGPT', 10, 10, true, '22 Oct 2026, 01:01', 'BST', 'named 1st'), 'ChatGPT, answer 10 of 10 (latest), 22 Oct 2026, 01:01 (BST): named 1st');
  });
});

// ТЗ v5 C/D: the matrix's cells and the competitors' rows, from the same rules as the statistics.
describe('the matrix and who else gets named (ТЗ v5 C, D)', async () => {
  const { andList, oursOf, rankedMentions, rivalRows, cellPieces } = await import(new URL('texts.js', FRONT).href);
  const pt = (id, at, min_position, mentions_count) => ({ id, created_at: at, min_position, mentions_count });
  const m = (position, title, id = null) => ({ position, context: `${title}.`, recognized: { id, title } });
  const day = (d, h = 9) => `2026-10-${String(d).padStart(2, '0')}T${String(h).padStart(2, '0')}:00:00Z`;

  test('texts: the matrix (C.2) and the competitors (D.2–D.4), as the spec writes them', () => {
    assert.equal(T.compareAll, 'Compare all questions');
    assert.equal(T.matrixCaption('WOLK'), 'How often each AI assistant named WOLK, by question');
    assert.equal(T.matrixScopeLast(7), 'Last 7 days');
    assert.equal(T.loadingOf(2, 6), 'Loading 2 of 6…');
    assert.equal(T.loadedOf(4, 6), 'Loaded 4 of 6.');
    assert.equal(T.couldntLoadSome(2, 6), "2 of 6 couldn't be loaded.");
    assert.deepEqual([T.cellNamed(3, 5), T.cellNamed(5, 5), T.cellNamed(0, 5), T.cellNamed(1, 1), T.cellNamed(0, 1)],
      ['Named in 3 of 5', 'Named in all 5', 'Not named in any of 5', 'Named in its only answer', 'Not named in its only answer']);
    assert.equal(T.cellLabel('Where?', 'ChatGPT', 'named in 3 of 5, best 1st'), '“Where?”, ChatGPT: named in 3 of 5, best 1st. Show on the chart');
    assert.equal(T.matrixNote, "No answers yet: this AI assistant hasn't answered this question so far. Answers appear here as they come in.");
    assert.doesNotMatch(T.matrixNote, /\b(soon|hour|day|daily|week|minute|schedule)/i, 'ТЗ v5 F: no promise of when');
    assert.equal(T.rivalsFrom(andList([T.rivalsPart(10, 10, 'ChatGPT'), T.rivalsPart(5, 5, 'Claude')]), T.inLast(7)),
      'From all 10 ChatGPT answers and all 5 Claude answers in the last 7 days');
    assert.equal(T.rivalsPart(14, 30, 'ChatGPT'), 'the latest 14 of 30 ChatGPT answers');
    assert.equal(T.rivalsPart(1, 1, 'Claude'), '1 Claude answer');
    assert.equal(T.rivalsLoading(3, 15), 'Loading 3 of 15 answers…');
    assert.equal(T.rivalsLoaded(6, 15), 'Loaded 6 of 15 answers.');
    assert.equal(T.rivalsFailed(2, 15, '21 Oct, 15:29; 21 Oct, 19:37'), "2 of 15 answers couldn't be loaded: 21 Oct, 15:29; 21 Oct, 19:37.");
    assert.equal(Object.hasOwn(T, 'basedOn'), false, 'review M4: one scope line, no "Based on"');
    assert.equal(T.rivalsPart(10, 10, 'ChatGPT', 8), '8 of 10 ChatGPT answers', 'review M4: what could be read');
    assert.equal(T.rivalsPart(14, 30, 'ChatGPT', 12), '12 of the latest 14 ChatGPT answers');
    assert.equal(T.rivalsPhone(4, 5), 'In 4 of 5 answers');
    assert.equal(T.rivalsAnswer('22 Oct, 01:01', '2nd'), '22 Oct, 01:01 · 2nd', 'review L5: date and place, under the assistant');
    assert.equal(T.rivalsGroup('ChatGPT', 10), 'ChatGPT · 10');
    assert.equal(T.rivalsUsualNone, 'No business was ranked in more than half of these answers.');
    assert.equal(T.matrixLeast('Where?', 'ChatGPT', 3, 6), 'Named least: “Where?” with ChatGPT, 3 of 6.');
    assert.equal(T.matrixCurrentNote, 'Shaded: shown on the page now.');
    assert.deepEqual([andList([]), andList(['A']), andList(['A', 'B']), andList(['A', 'B', 'C'])], ['', 'A', 'A and B', 'A, B and C']);
  });

  test('cellPieces: k of n, then the place by the statistics\' rule (no days); none when never named; "Not ranked" when named without a place', () => {
    const named = [pt(1, day(17), 2, 1), pt(2, day(18), null, 0), pt(3, day(19), 1, 1), pt(4, day(20), null, 0), pt(5, day(21), 2, 1)];
    assert.deepEqual(cellPieces(named), { k: 3, n: 5, named: 'Named in 3 of 5', place: 'Usually 2nd · Best 1st' });
    assert.deepEqual(cellPieces([pt(1, day(17), 1, 1), pt(2, day(18), 1, 1)]), { k: 2, n: 2, named: 'Named in all 2', place: 'Always 1st' });
    assert.deepEqual(cellPieces([pt(1, day(17), 3, 1), pt(2, day(18), null, 0)]), { k: 1, n: 2, named: 'Named in 1 of 2', place: 'Best 3rd' });
    assert.deepEqual(cellPieces([pt(1, day(17), null, 0), pt(2, day(18), null, 0)]), { k: 0, n: 2, named: 'Not named in any of 2', place: null });
    assert.deepEqual(cellPieces([pt(1, day(17), null, 2), pt(2, day(18), null, 0)]), { k: 1, n: 2, named: 'Named in 1 of 2', place: 'Not ranked' });
    assert.deepEqual(cellPieces([pt(1, day(17), 4, 1)]), { k: 1, n: 1, named: 'Named in its only answer', place: 'Best 4th' });
    assert.deepEqual(cellPieces([pt(1, day(17), null, 0)]), { k: 0, n: 1, named: 'Not named in its only answer', place: null });
    assert.equal(cellPieces([]), null);
  });

  test('oursOf and rankedMentions moved to texts.js keep the popup\'s rule', () => {
    const r = { mentions: [m(2, 'Pret', 9), m(1, 'WOLK', 70), m(null, 'Konditor', 8)] };
    const ms = rankedMentions(r);
    assert.deepEqual(ms.map((x) => x.recognized.title), ['WOLK', 'Pret', 'Konditor']);
    const ours = oursOf(pt(1, day(17), 1, 1), ms, { title: 'WOLK' });
    assert.deepEqual(ms.map(ours), [true, false, false]);
    assert.deepEqual(ms.map(oursOf(pt(1, day(17), null, 0), ms, { title: 'WOLK' })), [false, false, false], 'not named: nobody marked');
    assert.deepEqual(rankedMentions({ mentions: 'x' }), []);
  });

  test('rivalRows: one row per business (recognized.id, else the spelling), x of N, usual and best by the statistics\' rule, sorted; the owner\'s row always there', () => {
    const P = { title: 'WOLK' };
    const a = (id, d, ourPos, mentions, llm = 1) => ({ p: pt(id, day(d), ourPos, ourPos ? 1 : 0), r: { mentions }, llm });
    const answers = [
      a(1, 17, 2, [m(1, "Gail's Bakery", 501), m(2, 'WOLK', 70), m(null, 'Pret', 502)]),
      a(2, 18, 1, [m(1, 'WOLK', 70), m(2, "Gail's Bakery", 501), m(3, 'Crosstown', 503)]),
      a(3, 19, null, [m(1, "Gail's", 501), m(2, 'Crosstown', 503)], 2),
      a(4, 20, 3, [m(1, "Gail's Bakery", 501), m(2, 'Crosstown', 503), m(3, 'WOLK', 70), m(4, 'Crosstown', 503)], 2),
      a(5, 21, null, [m(1, 'Bread Ahead'), m(2, 'bread ahead'), m(null, 'Pret', 502)], 2),
    ];
    const { n, rows } = rivalRows(answers, P);
    assert.equal(n, 5);
    const view = rows.map((r) => [r.title, r.ours, r.x, r.usual, r.best]);
    assert.deepEqual(view, [
      ["GAIL's Bakery", false, 4, 1, 1], // 1, 2, 1, 1 → m 4 > 2.5, median 1
      ['WOLK', true, 3, 2, 1], // 2, 1, 3 → m 3 > 2.5, median 2; the same x as Crosstown, a better best
      ['Crosstown', false, 3, 2, 2], // 3, 2, 2 (its best in answer 4 is 2): usual 2nd
      ['Pret A Manger', false, 2, null, null], // never ranked
      ['Bread Ahead', false, 1, null, 1], // two spellings, one key; most frequent first-met spelling
    ]);
    const gails = rows[0];
    assert.deepEqual([...gails.byLlm].map(([k, v]) => [k, v.x, v.n]), [[1, 2, 2], [2, 2, 3]]);
    assert.deepEqual(gails.hits.map((h) => [h.p.id, h.pos]), [[4, 1], [3, 1], [2, 2], [1, 1]], 'newest first, its best place in each');
    assert.deepEqual(rows[2].hits.map((h) => [h.p.id, h.pos]), [[4, 2], [3, 2], [2, 3]]);
    // Never named: the owner's row is still there, with 0, last of the ranked ones.
    const none = rivalRows([a(1, 17, null, [m(1, 'Pret', 502)])], P).rows;
    assert.deepEqual(none.map((r) => [r.title, r.ours, r.x, r.best]), [['Pret A Manger', false, 1, 1], ['WOLK', true, 0, null]]);
    // An unmarked mention with the owner's key joins the owner's row (one row, not two).
    const merged = rivalRows([a(1, 17, 1, [m(1, 'WOLK', 70)]), { p: pt(2, day(18), null, 0), r: { mentions: [m(2, 'Wolk Cafe', 70)] }, llm: 1 }], P).rows;
    assert.deepEqual(merged.map((r) => [r.title, r.ours, r.x, r.best]), [['WOLK', true, 2, 1]]);
    // "Usually" needs places in more than half of the answers and at least three.
    const thin = rivalRows([1, 2, 3, 4, 5, 6].map((i) => a(i, 10 + i, null, i <= 3 ? [m(1, 'Pret', 502)] : [])), P).rows;
    assert.deepEqual(thin.map((r) => [r.title, r.x, r.usual, r.best]), [['Pret A Manger', 3, null, 1], ['WOLK', 0, null, null]], '3 of 6 is not more than half');
    // Review F15 (b): ranked in exactly 2 of 3 answers is more than half, but fewer than three: no "usually".
    const two = rivalRows([1, 2, 3].map((i) => a(i, 10 + i, null, i <= 2 ? [m(1, 'Pret', 502)] : [])), P).rows;
    assert.deepEqual(two.map((r) => [r.title, r.x, r.m, r.usual, r.best]), [['Pret A Manger', 2, 2, null, 1], ['WOLK', 0, 0, null, null]], '2 of 3: m < 3');
    const three = rivalRows([1, 2, 3, 4].map((i) => a(i, 10 + i, null, i <= 3 ? [m(2, 'Pret', 502)] : [])), P).rows;
    assert.deepEqual(three.map((r) => [r.title, r.usual]), [['Pret A Manger', 2], ['WOLK', null]], '3 of 4: usual 2nd');
    assert.deepEqual(rivalRows([], P), { n: 0, rows: [{ key: 'ours', title: 'WOLK', ours: true, x: 0, n: 0, m: 0, usual: null, best: null, byLlm: new Map(), hits: [], quotes: [], postcode: '', map: null, alsoWritten: [] }], hidden: 0 });
  });
});

describe('copy and search in the answer popup (ТЗ v5 E)', async () => {
  const { answerLines, plainAnswer, summaryText, findMatches, foldFind } = await import(new URL('texts.js', FRONT).href);

  test('texts: E.1 and E.2 as the spec writes them', () => {
    // Build 55-39 P2 (owner's questions 4 and 15/16, 13 Nov 2026): the left column's "Copy summary" is "Copy list" ("List
    // copied."); "Copy original answer" once the answer has follow-ups, "Copy reply" ("Reply copied.") on each reply.
    // "Summary copied." stays for "Summary of AI answers" (its Copy text).
    assert.deepEqual([T.copyList, T.copyAnswer, T.copyOriginal, T.copyReply, T.copied, T.copiedAnswer, T.copiedList, T.copiedReply, T.copiedSummary],
      ['Copy list', 'Copy answer', 'Copy original answer', 'Copy reply', 'Copied', 'Answer copied.', 'List copied.', 'Reply copied.', 'Summary copied.']);
    assert.equal(T.copySummary, undefined, 'the popup\'s "Copy summary" is gone');
    assert.equal(T.copyFailAnswer, "Couldn't copy. The answer is selected, so you can copy it yourself.");
    assert.equal(T.copyFailSummary, "Couldn't copy. The summary is selected below, so you can copy it yourself.");
    assert.deepEqual([T.summaryOurs, T.summaryNotRanked], [' (your business)', ' (not ranked)']);
    assert.deepEqual([T.findLabel, T.findPlaceholder, T.findCount(2, 5), T.findNone, T.findPrev, T.findNext],
      ['Search the full answer', 'Search', '2 of 5', 'No matches', 'Previous match', 'Next match']);
    assert.deepEqual([T.findTotal(5), T.findTotal(1), T.findShort], ['5 matches', '1 match', 'Type 2 or more letters'], 'review L1');
  });

  test('answerLines: the lines as shown (blank lines counted on the line before, heading marks dropped, bullets, bold parts)', () => {
    const lines = answerLines('## Best\n\n- **Gail’s** Bakery\n  * nested **a** and **b**\n\n\n1. Plain **unclosed\n\n');
    assert.deepEqual(lines.map((l) => [l.text, l.head, l.gap]), [
      ['Best', true, 1], ['• Gail’s Bakery', false, 0], ['  • nested a and b', false, 2], ['1. Plain **unclosed', false, 2],
    ]);
    assert.deepEqual(lines[1].parts, ['• ', 'Gail’s', ' Bakery'], 'odd parts are bold');
    assert.deepEqual(answerLines(null), []);
  });

  // Build 55-37 (owner's decision 78, second step): the copy follows the Markdown view the popup draws (mdView's line
  // mode): one blank line between blocks (the AI's runs of blank lines are not copied as such), "-" then "*" is two
  // lists (CommonMark), a list stays one list across its blank lines. Tables, numbers and nesting: unit/popup-md.test.js.
  test('plainAnswer: the text as drawn — a line per line, one blank line between blocks, ** and # gone, bullets as •; nothing trailing', () => {
    assert.equal(plainAnswer('# Hi\n\n- **A** b\n- c\n\n\nd\n\n'), 'Hi\n\n• A b\n• c\n\nd');
    assert.equal(plainAnswer('# Hi\n\n- **A** b\n* c\n\n\nd\n\n'), 'Hi\n\n• A b\n\n• c\n\nd', 'two lists, parted as blocks');
    assert.equal(plainAnswer('- a\n\n\n- b'), '• a\n• b', 'one list across its blank lines');
    assert.equal(plainAnswer('\n\none line'), 'one line', 'blank lines before the first line are not shown');
    assert.equal(plainAnswer(''), '');
    assert.equal(plainAnswer(undefined), '');
  });

  test('summaryText: the popup\'s head and list as plain text (spec E.1)', () => {
    const iso = '2026-10-22T00:01:00Z';
    const when = `${fmtWhen(iso, { year: true })} (${zoneName(iso) || T.localTime})`;
    const base = {
      place: { id: 12, title: 'WOLK' }, offering: { id: 5, title: 'cheesecake' }, question: { id: 31, text: 'Old wording?' },
      llm: { id: 1, provider: 'openai', model: 'gpt-4o' },
    };
    const r = {
      created_at: iso, question: { text: 'Where can I get the best cheesecake in London?' },
      mentions: [
        { position: null, context: 'Handy.', recognized: { id: 502, title: 'Pret' } },
        { position: 2, context: 'Light, airy.', recognized: { id: 501, title: "Gail's Bakery" } },
        { position: 1, context: 'Creamy Basque cheesecake …', recognized: { id: 70, title: 'WOLK' } },
      ],
    };
    assert.equal(summaryText({ ...base, p: { id: 1, created_at: iso, min_position: 1, mentions_count: 1 }, r }), [
      'WOLK · cheesecake',
      '“Where can I get the best cheesecake in London?”',
      `ChatGPT (gpt-4o) · ${when}`,
      'Your business was named 1st',
      '',
      'Places AI named in this answer, in the order it named them (3)',
      '1. WOLK (your business)',
      '   “Creamy Basque cheesecake …”',
      "2. Gail's Bakery",
      '   “Light, airy.”',
      '– Pret (not ranked)',
      '   “Handy.”',
    ].join('\n'));
    // Named without a place: the popup's note under the result; the owner's unranked row says both.
    const unranked = { ...r, mentions: [{ position: null, context: '', recognized: { id: 70, title: 'WOLK' } }] };
    assert.equal(summaryText({ ...base, llm: { id: 2, provider: 'anthropic', model: '' }, p: { id: 2, created_at: iso, min_position: null, mentions_count: 1 }, r: unranked }), [
      'WOLK · cheesecake', '“Where can I get the best cheesecake in London?”', `Claude · ${when}`,
      'Your business was named, not ranked', "Claude mentioned your business but didn't give it a place in a list.", '',
      'Places AI named in this answer, in the order it named them (1)', '– WOLK (your business) (not ranked)',
    ].join('\n'));
    // No mentions; no question in the detail (the page's), the point's time when the detail has none.
    assert.equal(summaryText({ ...base, p: { id: 3, created_at: iso, min_position: null, mentions_count: 0 }, r: { mentions: [] } }), [
      'WOLK · cheesecake', '“Old wording?”', `ChatGPT (gpt-4o) · ${when}`, 'Your business was not named', '', 'No businesses named in this answer',
    ].join('\n'));
  });

  // tz-1.3.0 §D.3: the answer's findings after the result (and the not-ranked note), before the list.
  test('summaryText with findings: "Findings" and one "– " line per finding after the result, further lines indented by two spaces; none: nothing added', async () => {
    const { findingsOf } = await import(new URL('texts.js', FRONT).href);
    const iso = '2026-10-22T00:01:00Z';
    const when = `${fmtWhen(iso, { year: true })} (${zoneName(iso) || T.localTime})`;
    const base = { place: { id: 12, title: 'WOLK' }, offering: { id: 5, title: 'cheesecake' }, question: { id: 31, text: 'Q?' }, llm: { id: 1, provider: 'openai', model: 'gpt-4o' } };
    const r = {
      created_at: iso,
      findings: [
        { id: 2, created_at: iso, text: 'So this is something missed here I suppose ...', updated_at: iso },
        { id: 3, created_at: iso, text: 'В ответе не сказано про сырники.\nСтоит добавить.\n\nИ ещё одно.  ', updated_at: iso },
      ],
      mentions: [{ position: null, context: '', recognized: { id: 70, title: 'WOLK' } }],
    };
    assert.deepEqual(findingsOf(r), r.findings.map((f) => f.text), 'kept exactly as they came');
    assert.equal(summaryText({ ...base, p: { id: 1, created_at: iso, min_position: null, mentions_count: 1 }, r }), [
      'WOLK · cheesecake', '“Q?”', `ChatGPT (gpt-4o) · ${when}`,
      'Your business was named, not ranked', "ChatGPT mentioned your business but didn't give it a place in a list.",
      '',
      'Findings',
      '– So this is something missed here I suppose ...',
      '– В ответе не сказано про сырники.',
      '  Стоит добавить.',
      '',
      '  И ещё одно.',
      '',
      'Places AI named in this answer, in the order it named them (1)', '– WOLK (your business) (not ranked)',
    ].join('\n'));
    const none = summaryText({ ...base, p: { id: 1, created_at: iso, min_position: null, mentions_count: 1 }, r: { ...r, findings: [] } });
    assert.ok(!none.includes('Findings'));
    assert.equal(none, summaryText({ ...base, p: { id: 1, created_at: iso, min_position: null, mentions_count: 1 }, r: { ...r, findings: undefined } }));
  });

  test('findMatches: from two characters, any case, typographic quotes and dashes as plain ones, within a line, in order', () => {
    const lines = ['Gail’s Bakery is “airy” — not Basque.', "• Gail's Bakery: a basque slice", 'BASQUE-ish basquebasque'];
    assert.deepEqual(findMatches(lines, 'basque'), [
      { line: 0, start: 30, end: 36 }, { line: 1, start: 19, end: 25 }, { line: 2, start: 0, end: 6 }, { line: 2, start: 11, end: 17 }, { line: 2, start: 17, end: 23 },
    ]);
    assert.deepEqual(findMatches(lines, "gail's").map((m) => m.line), [0, 1], 'a straight quote finds a typographic one');
    assert.deepEqual(findMatches(lines, '"airy" - not').map((m) => [m.line, m.start, m.end]), [[0, 17, 29]], 'quotes and dashes');
    assert.deepEqual(findMatches(lines, 'b'), [], 'one character finds nothing');
    assert.deepEqual(findMatches(lines, '  b '), [], 'spaces around do not count');
    assert.deepEqual(findMatches(lines, ''), []);
    assert.deepEqual(findMatches(['aaaa'], 'aa').length, 2, 'matches do not overlap');
    assert.deepEqual(findMatches(['Ünïcode İstanbul'], 'istanbul'), [], 'a letter whose lower case is longer stays as it is');
    assert.deepEqual(findMatches(['Ünïcode İstanbul'], 'ünï'), [{ line: 0, start: 0, end: 3 }]);
    assert.equal(foldFind('İ’—'), "İ'-", 'one character for one');
    // Review F13: the query is literal text, never a pattern.
    const marks = ['St. John is in Soho (by the river). Try c++? Gail’s (Soho) too.', "Gail's (Soho) and Gail's (Soho)"];
    assert.deepEqual(findMatches(marks, 'st.').map((m) => [m.line, m.start]), [[0, 0]], '"." matches a dot only');
    assert.deepEqual(findMatches(marks, '.*').length, 0, '".*" is two characters, not "anything"');
    assert.doesNotThrow(() => findMatches(marks, '( '));
    assert.deepEqual(findMatches(marks, '(b').map((m) => [m.line, m.start]), [[0, 20]], 'an open bracket does not throw');
    assert.deepEqual(findMatches(marks, 'c++?').map((m) => [m.line, m.start]), [[0, 40]]);
    assert.deepEqual(findMatches(marks, "Gail's (Soho)").map((m) => [m.line, m.start]), [[0, 45], [1, 0], [1, 18]], 'its literal occurrences only');
    assert.deepEqual(findMatches(['a[b]c a|b \\d $^'], '[b]').map((m) => m.start), [1]);
    assert.deepEqual(findMatches(['a[b]c a|b \\d $^'], '$^').map((m) => m.start), [13]);
    for (const s of lines) assert.equal(foldFind(s).length, s.length);
  });
});

describe('tz-1.3.0 §D: findings and the language of API texts', async () => {
  const { findingsOf, langOf } = await import(new URL('texts.js', FRONT).href);
  test('T.findingsTitle', () => assert.equal(T.findingsTitle, 'Findings'));
  test('findingsOf: objects with a non-blank text string, in API order, texts unchanged; anything else: []', () => {
    const ok = { id: 1, created_at: 'x', text: '  Missed: the terrace.\n', updated_at: 'x' };
    assert.deepEqual(findingsOf({ findings: [ok, { text: 'B' }] }), ['  Missed: the terrace.\n', 'B']);
    assert.deepEqual(findingsOf({ findings: [null, 'text', 7, [], { text: null }, { text: 3 }, { text: '' }, { text: ' \n ' }, {}, { text: 'kept' }] }), ['kept']);
    for (const r of [null, undefined, {}, { findings: null }, { findings: {} }, { findings: 'a' }, { findings: [] }]) assert.deepEqual(findingsOf(r), [], JSON.stringify(r));
  });
  test('langOf: "ru" when Cyrillic letters outnumber Latin ones, else null', () => {
    assert.equal(langOf("Об этом сказанно: 'Эти отели предлагают не только красивый вид'"), 'ru');
    assert.equal(langOf("Об этом сказано: 'The Ned has a rooftop pool with views of St Paul's.'"), null, 'a Russian lead-in to a longer English quote');
    assert.equal(langOf('Swissôtel Resort Sochi Kamelia упоминается как расположенный рядом с Ривьерой'), 'ru');
    assert.equal(langOf('So this is something missed here I suppose ...'), null);
    assert.equal(langOf(''), null);
    assert.equal(langOf(null), null);
    assert.equal(langOf('12 345 — …'), null, 'no letters');
  });
});

// tz-1.3.0 §B.3: the questions editor refuses a duplicate within the offer before any request.
describe('tz-1.3.0 §B.3: questionKey (duplicate questions)', async () => {
  const { questionKey, T: TT } = await import(new URL('texts.js', FRONT).href);
  test('trimmed, spaces collapsed, lower case, trailing ? . ! dropped; nothing else changes', () => {
    assert.equal(questionKey('  Is it   quiet at night?  '), 'is it quiet at night');
    assert.equal(questionKey('IS IT QUIET AT NIGHT!?'), 'is it quiet at night');
    assert.equal(questionKey('Is it quiet at night. '), 'is it quiet at night');
    assert.equal(questionKey('Is it quiet at night'), questionKey('is it quiet at night???'));
    assert.notEqual(questionKey('Is it quiet, at night?'), questionKey('Is it quiet at night?'), 'inner punctuation stays');
    assert.notEqual(questionKey('Dog-friendly rooms?'), questionKey('Dog friendly rooms?'));
    assert.equal(questionKey('Где тихо ночью?'), 'где тихо ночью');
    assert.equal(questionKey('?'), '');
    for (const v of [null, undefined, '', '   ']) assert.equal(questionKey(v), '');
    assert.equal(questionKey(42), '42');
  });
  test('the editor\'s and "Paused" words (tz-1.3.0 §B.2; owner\'s decision (1) of 5 Nov 2026 replaces §C.5 "Not asked yet")', () => {
    // Build 55-52 brought back notAskedYet with a new meaning (a question with a time of day or set days).
    for (const k of ['notAskedTitle', 'notAskedBody', 'notAskedTail']) assert.equal(Object.hasOwn(TT, k), false, `${k} removed`);
    assert.equal(TT.paused, 'Paused');
    assert.equal(TT.pausedNoAnswers, "AI check isn't asking this question now. No answers yet.");
    assert.equal(TT.pausedLine('12 Oct'), "Paused: AI check isn't asking this question now. Answers up to 12 Oct.");
    assert.equal(TT.pausedNow, "Paused: AI check isn't asking this question now.");
    assert.equal(TT.editQuestions, 'Edit questions');
    assert.equal(TT.addQuestion, 'Add a question');
    // Owner's decisions of 29 Oct 2026: a new question is created active and asked by the nightly automation.
    // Build 55-52 (contract 1.8.1): a question may have a time of day.
    assert.equal(TT.qeIntro('Spa'), 'The questions AI check asks AI assistants about “Spa”. A new question is asked from tonight, or in the time of day you choose; answers appear on the chart after it is asked.');
    assert.equal(TT.qeFixedSettings, 'Language and time of day can’t be changed after a question is added.');
    assert.equal(TT.qeDeleteMore, 'Answers already collected for it may no longer be shown.');
    // Review C3: L1 hedged until backend question 36; L2/F3 true for a new and for a switched-off question; UX-F8, UX-F9.
    assert.equal(TT.qeEditHint, 'Answers already collected may stay with this question, though they were given to the earlier wording.');
    assert.equal(TT.qeAdded, 'Question added. AI assistants will be asked it tonight.');
    assert.equal(TT.qeAddedIdle, 'Question added. It is marked “Paused” for now.', 'a created question that came back inactive');
    assert.equal(TT.askedTonight, 'Asked tonight');
    assert.equal(TT.qeTaken, 'This question is already in the list');
    assert.equal(TT.qeWaitOther, "Saving a change to another offer's questions…");
    assert.doesNotMatch(TT.pausedLine('1 Oct'), /hasn't asked|never/, 'never claims it was never asked');
    assert.equal(TT.qeEditLabel('Q?'), 'Edit “Q?”');
    assert.equal(TT.qeDeleteLabel('Q?'), 'Delete “Q?”');
    // Only the words of the owner's decisions of 29 Oct 2026 name a time (tonight, the next day / tomorrow).
    const timed = ['qeIntro', 'qeAdded', 'askedTonight', 'askedTonightBody'];
    for (const k of Object.keys(TT).filter((x) => /^(qe|paused|askedTonight)/.test(x))) {
      const v = typeof TT[k] === 'function' ? TT[k]('x') : TT[k];
      assert.doesNotMatch(v, /\b(hotel|guest)s?\b/i, k);
      if (timed.includes(k)) assert.match(v, /\btonight\b/i, `${k}: says when`);
      // "time of day" (contract 1.8.1) and the UTC hours of a chosen one name no promise.
      else assert.doesNotMatch(v.replace(/times? of day/gi, ''), /\b(soon|within|hours?|days?|tomorrow|tonight|weekly)\b/i, `${k}: no time is promised`);
    }
  });
});
