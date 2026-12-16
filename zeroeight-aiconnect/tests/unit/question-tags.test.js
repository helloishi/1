// Owner's decision 84 revised (11 Nov 2026, evening, after the backend's answer 99), package P14 of build 55-36;
// contract c:199-203 (tags), c:794-802 (tags embedded in the GET /questions rows). The pure rules of step 2's tag
// line (texts.js questionTags: one tag per id, in the order they first appear, blank titles and odd shapes left out,
// the title as sent; hasTag: by id), its words, the source rules that carry the decision (no GET /tags, a group of
// toggles) and its styles. The screen: e2e/question-tags.test.js. The sample is read verbatim from the contract text by
// line number, so a change of the text fails here first. FRONT_DIR points the checks at another copy (a mutant or a
// deployed build), as in static.test.js.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, questionTags, hasTag } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');

// The contract text, always the repository's copy. lines(a, b) is lines a to b.
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');
const lines = (a, b) => C.slice(a - 1, b).join('\n');
// The body of the rule whose selector is exactly `sel` (comments out), inside `css` or a part of it.
const ruleBody = (sel, from = css) => {
  const esc = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[{}\\n])\\s*${esc}\\s*\\{([^{}]*)\\}`).exec(from)?.[1] ?? null;
};
// The @media blocks whose prelude is exactly `prelude` (each one's text, braces balanced), joined.
const mediaBlocks = (prelude) => {
  const out = [];
  for (let at = css.indexOf(`@media ${prelude} {`); at >= 0; at = css.indexOf(`@media ${prelude} {`, at + 1)) {
    let depth = 0;
    for (let i = css.indexOf('{', at); i < css.length; i++) {
      if (css[i] === '{') depth += 1;
      else if (css[i] === '}' && --depth === 0) { out.push(css.slice(at, i + 1)); break; }
    }
  }
  return out.join('\n');
};

const q = (id, tags) => ({ id, active: true, offering_id: 1, own: true, tags, text: `Question ${id}` });
const tag = (id, title) => ({ id, comments: '', created_at: '2026-11-03T07:12:24.866Z', title, updated_at: '2026-11-03T07:12:24.866Z' });

describe('decision 84 revised: questionTags and hasTag (texts.js)', () => {
  test('the golden sample of GET /questions (c:788-897) fed verbatim: one tag, "Ru" (id 1), on question 1; questions 2 and 7 (1.6.0, a geo question) have none (the tags\' lines keep their tabs, c:795-802)', () => {
    assert.equal(C[786], '/api/v2/questions', 'c:787 is the sample label');
    assert.match(C[793], /^\s*"tags": \[$/, 'c:794');
    assert.ok(C.slice(794, 802).every((l) => l.includes('\t')), 'c:795-802 are indented with tabs (mixed with spaces)');
    assert.match(C[798], /^\s*"title": "Ru",$/, 'c:799');
    assert.match(C[827], /^\s*"tags": \[\],$/, 'c:828');
    const sample = JSON.parse(lines(788, 897));
    assert.deepEqual(questionTags(sample), [{ id: 1, title: 'Ru' }]);
    assert.deepEqual(sample.map((x) => hasTag(x, 1)), [true, false, false]);
    assert.match(C[885], /^\s*"tags": \[\],$/, 'c:886: question 7\'s tags');
    assert.deepEqual(questionTags([sample[1]]), [], 'no tag, no line');
  });

  test('one per id, in the order they first appear (question by question, each one\'s tags in API order); the first title of an id is kept; hasTag goes by id whatever title its copy has', () => {
    const qs = [q(1, [tag(2, 'short')]), q(2, [tag(1, 'long'), tag(2, 'short')]), q(3, []), q(4, [tag(1, 'Ru'), tag(5, 'Brand')])];
    assert.deepEqual(questionTags(qs), [{ id: 2, title: 'short' }, { id: 1, title: 'long' }, { id: 5, title: 'Brand' }]);
    assert.deepEqual(qs.filter((x) => hasTag(x, 1)).map((x) => x.id), [2, 4], 'tag 1 on question 4 is called "Ru" there');
    assert.deepEqual(qs.filter((x) => hasTag(x, 2)).map((x) => x.id), [1, 2]);
    assert.deepEqual(qs.filter((x) => hasTag(x, 9)).map((x) => x.id), []);
    // The order of the list given (step 2's: active first, then paused) decides, not the ids.
    assert.deepEqual(questionTags([qs[3], qs[0]]).map((t) => t.id), [1, 5, 2]);
    // Only the two keys, whatever else the record has (dates; a blank comment — fix round A of 55-39: a filled one adds
    // `comment`, see the next test).
    assert.deepEqual(Object.keys(questionTags(qs)[0]), ['id', 'title']);
  });

  test('fix round A of 55-39 (the spec\'s tags function: "If the product owner fills in a tag\'s comments, the comment shows under that line while the tag is pressed"; c:199-203, c:797): a filled comments string (any copy of the id, the first that has one) becomes `comment`, as sent; blank, null, absent or not a string adds no key', () => {
    const withNote = (id, title, comments) => ({ ...tag(id, title), comments });
    const qs = [q(1, [withNote(2, 'short', 'Short questions, one line'), withNote(1, 'long', '  ')]), q(2, [withNote(1, '', 'From a blank copy'), withNote(5, 'Brand', null)]),
      q(3, [withNote(2, 'short', 'A later copy'), withNote(6, 'Ru', 'Вопросы на русском'), withNote(7, 'n', 42), { id: 8, title: 'none' }])];
    assert.deepEqual(questionTags(qs), [
      { id: 2, title: 'short', comment: 'Short questions, one line' }, { id: 1, title: 'long', comment: 'From a blank copy' }, { id: 5, title: 'Brand' },
      { id: 6, title: 'Ru', comment: 'Вопросы на русском' }, { id: 7, title: 'n' }, { id: 8, title: 'none' },
    ]);
    // The contract's samples (c:797 and the GET /tags sample) have "" everywhere: no comment.
    assert.deepEqual(questionTags(JSON.parse(lines(788, 897))), [{ id: 1, title: 'Ru' }]);
  });

  test('left out: a tag that is not a record, has no integer id, or whose title is not a string with a letter or a sign; a blank copy is skipped so a later copy of that id shows; the title as sent (spaces, case, Russian)', () => {
    const odd = [null, undefined, 'Ru', 1, [], [tag(3, 'Array')], { title: 'No id' }, tag('5', 'String id'), tag(2.5, 'Float'), tag(NaN, 'NaN'),
      tag(6, null), tag(7, 42), tag(8, ['x']), tag(9, ''), tag(10, ' \t\n '), tag(11, '  Spaced  out '), tag(9, 'Nine'), tag(12, 'Для семьи'), tag(0, '0')];
    assert.deepEqual(questionTags([q(1, odd)]), [{ id: 11, title: '  Spaced  out ' }, { id: 9, title: 'Nine' }, { id: 12, title: 'Для семьи' }, { id: 0, title: '0' }]);
    assert.equal(hasTag(q(1, odd), 10), true, 'a question carries a blank-titled tag by id (it is just never drawn)');
  });

  test('anything but a list of questions with lists of tags: no tags; hasTag false for a non-record, a non-list or a non-integer id', () => {
    for (const v of [null, undefined, {}, 'x', 1, [null], ['q'], [{ id: 1 }], [q(1, null)], [q(1, 'Ru')], [q(1, { 0: tag(1, 'x') })], [[tag(1, 'x')]]]) {
      assert.deepEqual(questionTags(v), [], JSON.stringify(v) ?? String(v));
    }
    const one = q(1, [tag(1, 'long')]);
    assert.equal(hasTag(one, 1), true);
    for (const id of ['1', 1.5, null, undefined, NaN]) assert.equal(hasTag(one, id), false, String(id));
    for (const x of [null, 'x', [], q(1, null), q(1, 'long'), q(1, [null, 'x', { id: '1' }])]) assert.equal(hasTag(x, 1), false, JSON.stringify(x));
  });
});

describe('decision 84 revised: words, source rules and styles', () => {
  test('the words: the tag line\'s group is named "Filter questions by tag" (build 55-39 P4: now its visible label too)', () => {
    assert.equal(T.tagFilter, 'Filter questions by tag');
  });

  test('app.js: tags come with GET /questions only (no /tags path anywhere); the line is a group of toggles named by T.tagFilter, drawn from questionTags, a tag filtering with hasTag', () => {
    assert.doesNotMatch(app, /['"`/]tags(\.json)?['"`?]/, 'no GET /tags');
    assert.match(app, /questionTags\(all\)/);
    // Build 55-39 P4 (function "tags", option A): the group is named by the visible label; "All" first, then each tag
    // with its count (tagCount), its title's lang from langOf.
    assert.match(app, /h\('p', \{ class: 'q-tags-label', id: 'tags-label' \}, T\.tagFilter\)/);
    assert.match(app, /h\('div', \{ class: 'q-tags', role: 'group', 'aria-labelledby': 'tags-label' \}/);
    assert.match(app, /tagChip\('all', T\.tagAll, all\.length, \(\) => pressTag\(null\)\),\s*tags\.map\(\(t\) => tagChip\(t\.id, t\.title, tagCount\(all, t\.id\), \(\) => pressTag\(t\.id\), langOf\(t\.title\)\)\)/);
    assert.match(app, /type: 'button', class: key === 'all' \? 'q-tag q-tag-all' : 'q-tag', 'aria-pressed': 'false', 'data-focus': `tag-\$\{key\}`, lang, onclick,/);
    // 55-52: the tag is one of three filters (tag, language, time of day); the list is filtered through them together.
    assert.match(app, /all\.filter\(\(q\) => passesQuestionFilters\(q, filtersNow\(\)\)\)/);
    assert.match(app, /const filtersNow = \(\) => \(\{ tag: tagFilter\?\.tag \?\? null,/);
  });

  test('styles.css: a quiet chip line that wraps (never the accent nor .tag), 32px chips, 44px on a phone, the pressed one in ink, hover tint only where a pointer hovers, a print rule for the pressed one', () => {
    assert.match(ruleBody('.q-tags'), /display:\s*flex;[^}]*flex-wrap:\s*wrap/);
    assert.match(ruleBody('.q-tags-label') ?? '', /color:\s*var\(--ink-3\);[^}]*font:\s*400 13px\/18px/, 'build 55-39 P4: the visible label, 13/18 ink-3');
    const chip = ruleBody('.q-tag');
    assert.ok(chip, '.q-tag is styled');
    assert.match(chip, /min-height:\s*32px/);
    assert.match(chip, /max-width:\s*100%/);
    assert.match(chip, /overflow-wrap:\s*anywhere/);
    assert.match(chip, /color:\s*var\(--ink-2\)/);
    assert.doesNotMatch(chip, /accent/);
    assert.match(ruleBody('.q-tag[aria-pressed="true"]'), /background:\s*var\(--ink\);[^}]*color:\s*var\(--paper\)/);
    assert.match(ruleBody('.q-tag:focus-visible'), /outline:\s*2px solid var\(--ink\)/);
    assert.match(ruleBody('.q-tag, .q-tags-more', mediaBlocks('(pointer: coarse), (max-width: 599px)')), /min-height:\s*var\(--tap\)/, '44px (48 with a coarse pointer) on a phone');
    assert.ok(ruleBody('.q-tag:hover', mediaBlocks('(hover: hover)')), 'the hover tint under (hover: hover)');
    assert.equal(css.split('.q-tag:hover').length - 1, 1, 'and nowhere else');
    const print = mediaBlocks('print');
    assert.match(ruleBody('.q-tag[aria-pressed="true"]', print) ?? '', /background:\s*none;[^}]*color:\s*var\(--ink\);[^}]*font-weight:\s*600/);
    // Its own classes: .tag is the accent "Your business" label, .matrix-tag the matrix's "Paused".
    assert.doesNotMatch(css, /\.q-tags?\b[^{]*\.tag\b|\.tag\b[^{]*\.q-tags?\b/, 'no rule mixes .q-tag and .tag');
  });

  test('review of P14 (12 Nov 2026): a tag press updates step 2 in place (the tags stay, their aria-pressed set; only the list drawn again); step 4\'s question line shows from 960px while the chosen question is filtered out; the pressed tag in 600 (forced colours)', () => {
    const press = /const pressTag = \(id\) => \{([\s\S]*?)\n {4}\};/.exec(app)?.[1] ?? '';
    assert.ok(press, 'pressTag found');
    assert.doesNotMatch(press, /drawQuestions\(\)/, 'the column is not drawn again');
    // Build 55-39 P4: the chips' pressed state (All while no tag is) and the status line in place (syncTags).
    // 55-52: a press goes through refilter(), which syncs the chips, the facets and the state line, then redraws the list.
    assert.match(press, /tagFilter = id == null \|\| tagFilter\?\.tag === id \? null : \{ offering: sel\.offering\?\.id, tag: id, title \};\s*refilter\(\);/);
    const refilter = /const refilter = \(\) => \{([\s\S]*?)\n {4}\};/.exec(app)?.[1] ?? '';
    assert.match(refilter, /syncTags\(\);\s*syncFacets\(\);\s*syncFilterState\(\);/);
    const sync = /const syncTags = \(box = [^\n]*\n([\s\S]*?)\n {4}\};/.exec(app)?.[1] ?? '';
    assert.match(sync, /b\.setAttribute\('aria-pressed', String\(on\)\)/);
    assert.match(sync, /querySelector\('\.q-tag-all'\)\.setAttribute\('aria-pressed', String\(!tagFilter\)\)/);
    assert.match(refilter, /querySelector\('\.q-lists'\)\?\.replaceWith\(questionList\(/); // 55-68: the lists' box
    assert.match(refilter, /syncUnlisted\(\)/);
    assert.match(app, /const unlisted = \(\) => !!sel\.question && !passesQuestionFilters\(sel\.question, filtersNow\(\)\);/);
    assert.match(app, /chart\.classList\.toggle\('is-unlisted', unlisted\(\)\);/);
    assert.match(app, /syncTonight\(\);[^\n]*\n\s*syncUnlisted\(\);/, 'every chart drawing');
    assert.match(ruleBody('.is-unlisted .chart-question', mediaBlocks('(min-width: 960px)')) ?? '', /display:\s*-webkit-box/);
    assert.match(ruleBody('.q-tag[aria-pressed="true"]'), /font-weight:\s*600/);
  });
});
