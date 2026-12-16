// ТЗ v6 §3–§4 (owner's decisions 3 and 4 of 23 Oct 2026): "Map ↗" after every named business in the answer popup
// and in "Who else gets named" (a plain link to a Google Maps search, title + the postcode of its quote; the page asks
// nothing); and under the table of "Who else gets named" "What AI says about you" (from the details already read).
// tz-1.3.0 §A (owner's decision A of 28 Oct 2026): "Ideas for what you offer" (a word count) was replaced by "Suggested
// from AI answers"; owner's decision (2) of 5 Nov 2026 moved it out of the dialog to a card under step 1
// (tests/e2e/suggest-card.test.js): the dialog asks for no suggestions any more.
// Data: the owner's WOLK (tests/e2e/wolk.js) with quotes that carry postcodes (25.jpg) and a few shared words.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { apiCalls, readDialog, until } from './ui.js';
import { wolkPage, detailOf, SERIES, PHONE } from './wolk.js';
import { suggestStub } from './suggest.js';

const ALL = new Map(Object.values(SERIES).flat().map((p) => [p.id, p]));
const lineText = (d) => `Here are some places.\n\n${d.mentions.map((m) => `**${m.recognized.title}** — ${m.context}`).join('\n')}`;
// WOLK's answers, with Gail's Bakery's address in every quote, "Basque cheesecake by the slice." for the second
// business in the two latest ChatGPT answers, and the owner's own quote as `ours(id, quote)` says.
function v6Detail({ ours = null } = {}) {
  return (id) => {
    const p = ALL.get(id);
    if (!p) return null;
    const d = detailOf(p);
    for (const m of d.mentions) {
      if (m.recognized.id === 501) m.context = 'Light, airy and famous for it. 1 Station Parade, TW9 3PS.';
      if (m.id === 2 && (id === 9979 || id === 9978)) m.context = 'Basque cheesecake by the slice.';
      if (m.recognized.id === 70 && ours) m.context = ours(id, m.context);
    }
    d.response_text = lineText(d);
    return { status: 200, body: d };
  };
}
const MAPS = 'https://www.google.com/maps/search/?api=1&query=';
// Every request since the log was cleared stays under /api/v2 or /admin (never Google).
const outside = (page) => page.requests.map((r) => new URL(r.url)).filter((u) => !/^\/(api\/v2|admin)\//.test(u.pathname) || /google/.test(u.host)).map((u) => u.href);
const apiCount = (page) => page.requests.filter((r) => r.url.includes('/api/')).length;
const links = (page, scope) => page.evaluate((sel) => [...document.querySelectorAll(`${sel} a.map-link`)].map((a) => ({
  text: a.textContent, href: a.getAttribute('href'), target: a.getAttribute('target'), rel: a.getAttribute('rel'), label: a.getAttribute('aria-label'),
})), scope);

const open = async (page) => {
  await page.click('.who-else');
  await page.waitFor(() => document.querySelector('dialog.rivals-dialog')?.open, { message: 'rivals open' });
};
const done = (page) => page.waitFor(() => {
  const d = document.querySelector('dialog.rivals-dialog');
  return d && !d.querySelector('.sheet-cancel') && (d.querySelector('table.rivals, .rivals-none, .sheet-progress-actions button'));
}, { message: 'rivals settled', timeout: 20000 });
const readExtra = (page) => page.evaluate(() => {
  const d = document.querySelector('dialog.rivals-dialog');
  const about = d.querySelector('section[aria-labelledby="rivals-about-title"]');
  return {
    titles: [...d.querySelectorAll('.rivals-extra h3')].map((h3) => [h3.id, h3.textContent]),
    about: about && {
      intro: about.querySelector('.sheet-note')?.textContent ?? null,
      notice: about.querySelector('.notice')?.textContent ?? null,
      groups: [...about.querySelectorAll('.about-group')].map((g) => [g.querySelector('.about-quote').textContent, g.querySelector('.about-said').textContent]),
      labels: [...about.querySelectorAll('.about-answer')].map((b) => b.getAttribute('aria-label')),
      rule: about.querySelector('.about-quote') ? getComputedStyle(about.querySelector('.about-quote')).borderLeftColor : null,
    },
    focus: document.activeElement === d ? 'dialog' : document.activeElement?.textContent ?? null,
    open: !!d.open,
  };
});
const suggestGets = (page) => apiCalls(page, 'GET', /^\/suggested_offerings$/).length;

const accent = (page) => page.evaluate(() => { const e = document.createElement('div'); e.style.color = 'var(--accent)'; document.body.append(e); const c = getComputedStyle(e).color; e.remove(); return c; });
e2eSuite('e2e: map links, what AI says about you; no suggestions in the dialog (ТЗ v6 §3–§4, 5 Nov 2026)', (fresh) => {
  test('§3 popup: "Map ↗" on every business, yours too; exact href (postcode from its own quote), new tab, noopener noreferrer, its name; on top of the name\'s target; the name still shows the mention; nothing requested outside; no link in the PDF', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: v6Detail({ ours: (id, q) => (id === 9979 ? `${q} 24 Hill Street, TW9 1TW.` : q) }) });
    await page.click('#latest-action');
    const d = await readDialog(page);
    assert.deepEqual(d.mentions.map((m) => m.title), ['WOLK', "Gail's Bakery", 'Crosstown', 'Pret']);
    assert.deepEqual(await links(page, 'dialog.answer-dialog ol.mentions'), [
      { text: 'Map ↗', href: `${MAPS}WOLK%20TW9%201TW`, target: '_blank', rel: 'noopener noreferrer', label: 'Open WOLK in Google Maps (new tab)' },
      { text: 'Map ↗', href: `${MAPS}Gail's%20Bakery%20TW9%203PS`, target: '_blank', rel: 'noopener noreferrer', label: "Open Gail's Bakery in Google Maps (new tab)" },
      // Owner, 24 Oct 2026: no postcode → the question's place ("…cheesecake in London?"); "in the City" is no place.
      { text: 'Map ↗', href: `${MAPS}Crosstown%20London`, target: '_blank', rel: 'noopener noreferrer', label: 'Open Crosstown in Google Maps (new tab)' },
      { text: 'Map ↗', href: `${MAPS}Pret%20London`, target: '_blank', rel: 'noopener noreferrer', label: 'Open Pret in Google Maps (new tab)' },
    ]);
    const geo = await page.evaluate(() => [...document.querySelectorAll('dialog.answer-dialog ol.mentions > li')].map((li) => {
      const a = li.querySelector('a.map-link'), r = a.getBoundingClientRect(), title = li.querySelector('.mention-title').getBoundingClientRect();
      return {
        top: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === a,
        h: Math.round(r.height), titleH: Math.round(title.height),
        right: Math.round(title.right - r.right), arrow: a.querySelector('.map-arrow').getAttribute('aria-hidden'),
        wrap: getComputedStyle(a).whiteSpace,
      };
    }));
    for (const g of geo) assert.deepEqual(g, { ...g, top: true, h: 32, titleH: 22, right: 0, arrow: 'true', wrap: 'nowrap' }, JSON.stringify(g));
    // A press on the rest of the title row still shows where the AI named the business.
    await page.click('dialog.answer-dialog ol.mentions > li:nth-child(2) .mention-jump');
    await page.waitFor(() => document.querySelectorAll('dialog.answer-dialog .answer-line.is-hit').length > 0, { message: 'the mention highlighted' });
    assert.equal(await page.evaluate(() => document.querySelector('dialog.answer-dialog .answer-line.is-hit').textContent), "Gail's Bakery — Light, airy and famous for it. 1 Station Parade, TW9 3PS.");
    assert.deepEqual(outside(page), [], 'nothing outside /api/v2 and /admin');
    // The PDF of this answer: plain text, no link (the postcode is in the printed quote).
    await page.evaluate(() => {
      window.prints = [];
      window.print = () => { const r = document.getElementById('print-report'); window.prints.push({ a: r.querySelectorAll('a').length, text: r.textContent }); };
    });
    await page.click('dialog .pdf-button');
    await page.waitFor(() => !document.querySelector('#pdf-menu').hidden, { message: 'PDF menu' });
    await page.clickText('This answer', { within: '#pdf-menu button' });
    await page.waitFor(() => window.prints.length >= 1, { message: 'printed' });
    const [printed] = await page.evaluate(() => window.prints);
    assert.equal(printed.a, 0);
    assert.match(printed.text, /TW9 3PS/);
    assert.doesNotMatch(printed.text, /Map ↗|google/);
    assert.deepEqual(outside(page), []);
    assertNoJsErrors(page);
  });

  test('§3 competitors: a link after each business named in these answers (its most frequent postcode); none on your row when it was never named; nothing requested', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page } = await wolkPage(fresh, t, { detail: v6Detail({ ours: (id, q) => (id === 9979 ? `${q} 24 Hill Street, TW9 1TW.` : q) }) });
    await open(page);
    await done(page);
    const rows = await page.evaluate(() => [...document.querySelectorAll('dialog.rivals-dialog tr.rival-row')].map((tr) => [tr.querySelector('.rival-name, .rival-name-text').textContent,
      tr.querySelector('th a.map-link')?.getAttribute('href') ?? null]));
    assert.deepEqual(rows, [
      ["GAIL's Bakery", `${MAPS}GAIL's%20Bakery%20TW9%203PS`],
      ['WOLK', `${MAPS}WOLK%20TW9%201TW`],
      ['Pret A Manger', `${MAPS}Pret%20A%20Manger%20London`],
      ['Crosstown', `${MAPS}Crosstown%20London`],
      ['Bread Ahead', `${MAPS}Bread%20Ahead%20London`],
      ['Pophams', `${MAPS}Pophams%20London`],
    ]);
    const l = await links(page, 'dialog.rivals-dialog');
    assert.ok(l.every((x) => x.target === '_blank' && x.rel === 'noopener noreferrer' && /^Open .+ in Google Maps \(new tab\)$/.test(x.label)));
    assert.deepEqual(outside(page), []);
    // Claude alone: WOLK never named, no link on its row; the others keep theirs.
    ({ page } = await wolkPage(fresh, t, { query: '?place=12&llm=2', detail: v6Detail() }));
    await open(page);
    await done(page);
    const claude = await page.evaluate(() => [...document.querySelectorAll('dialog.rivals-dialog tr.rival-row')].map((tr) => [tr.querySelector('.rival-name, .rival-name-text').textContent, !!tr.querySelector('a.map-link')]));
    assert.deepEqual(claude.at(-1), ['WOLK', false]);
    assert.ok(claude.slice(0, -1).every(([, has]) => has));
    assertNoJsErrors(page);
  });

  test('§4.3 "What AI says about you": near-exact quotes joined, "Said in 8 answers: …", "4 more" opens the rest; an answer opens over the dialog from memory; the accent rule; no suggestions after it (5 Nov 2026)', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { detail: v6Detail({ ours: (id, q) => (id === 9978 ? 'Creamy Basque cheesecake' : id === 9977 ? 'Riverside terrace with views of the Thames.' : q) }) });
    await open(page);
    await done(page);
    assert.deepEqual(apiCount(page), apiCalls(page, 'GET', /^\/analytics_data\/\d+\.json$/).length, 'the details the table needs only (no suggestions since 5 Nov 2026)');
    const r = await readExtra(page);
    assert.deepEqual(r.titles, [['rivals-about-title', 'What AI says about you']]);
    assert.equal(r.about.intro, "In the AI's own words, from these answers.");
    assert.deepEqual(r.about.groups, [
      ['Creamy Basque cheesecake.', 'Said in 8 answers: 22 Oct, 01:01 · 21 Oct, 22:45 · 21 Oct, 18:00 · 21 Oct, 15:28 · 4 more'],
      ['Riverside terrace with views of the Thames.', 'Said in 1 answer: 21 Oct, 20:30'],
    ]);
    assert.equal(r.about.labels[0], "Open ChatGPT's answer of 22 Oct, 01:01");
    assert.equal(r.about.rule, await accent(page), 'the owner\'s quotes on the accent');
    // "4 more": the rest in place, the focus on the first of them.
    page.requests.length = 0;
    await page.click('.about-more');
    const more = await page.evaluate(() => [document.querySelector('.about-group .about-said').textContent, document.activeElement?.textContent, !!document.querySelector('.about-more')]);
    assert.deepEqual(more, ['Said in 8 answers: 22 Oct, 01:01 · 21 Oct, 22:45 · 21 Oct, 18:00 · 21 Oct, 15:28 · 21 Oct, 10:30 · 21 Oct, 07:00 · 20 Oct, 11:00 · 19 Oct, 19:30', '21 Oct, 10:30', false]);
    // An answer: the popup over the dialog, its detail from memory; Esc back to the button.
    await page.press('Enter');
    const d = await readDialog(page);
    // Its detail from memory. The one request is the follow-up list, read once per question on the popup's first
    // opening (build 55-39: owner's decision 1 of 13 Nov 2026, "Earlier follow-ups load as soon as the popup opens").
    await until(() => apiCount(page) >= 1, 'the follow-up list read');
    assert.deepEqual(apiCalls(page).map((c) => `${c.method} ${c.path}?${new URLSearchParams(c.query)}`), ['GET /responses?question_id=31'],
      'from memory; only the follow-up list is read');
    assert.equal(await page.evaluate(() => document.querySelector('#answer-pos .pos-text').textContent), 'Answer 5 of 10 · 21 Oct, 10:30');
    assert.match(d.text, /Creamy Basque cheesecake/);
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.answer-dialog'), { message: 'popup closed' });
    assert.equal(await page.evaluate(() => [document.activeElement?.textContent, !!document.querySelector('dialog.rivals-dialog')?.open].join()), '21 Oct, 10:30,true');
    assert.deepEqual(outside(page), []);
    assertNoJsErrors(page);
  });

  test('§4.3 empty states: never named → "AI didn\'t name WOLK…"; named without a quote → "AI named WOLK in 9 of 10 answers but said nothing more about it."; two assistants: "ChatGPT, 22 Oct, 01:01"', { timeout: TEST_TIMEOUT }, async (t) => {
    let { page } = await wolkPage(fresh, t, { query: '?place=12&llm=2', detail: v6Detail() });
    await open(page);
    await done(page);
    assert.deepEqual((await readExtra(page)).about, { intro: null, notice: "AI didn't name WOLK in these answers.", groups: [], labels: [], rule: null });
    ({ page } = await wolkPage(fresh, t, { detail: v6Detail({ ours: () => '' }) }));
    await open(page);
    await done(page);
    assert.equal((await readExtra(page)).about.notice, 'AI named WOLK in 9 of 10 answers but said nothing more about it.');
    ({ page } = await wolkPage(fresh, t, { query: '?place=12&llm=1,2', detail: v6Detail() }));
    await open(page);
    await done(page);
    const two = await readExtra(page);
    assert.equal(two.about.groups[0][1], 'Said in 9 answers: ChatGPT, 22 Oct, 01:01 · ChatGPT, 21 Oct, 22:45 · ChatGPT, 21 Oct, 20:30 · ChatGPT, 21 Oct, 18:00 · 5 more');
    assertNoJsErrors(page);
  });

  // ---- Owner's decision (2) of 5 Nov 2026: "Suggested from AI answers" is no longer in "Who else gets named".
  test('5 Nov 2026: "Who else gets named" asks for no suggestions and shows none (the card under step 1 has them; the page asked once on load)', { timeout: TEST_TIMEOUT }, async (t) => {
    const stub = suggestStub();
    const { page } = await wolkPage(fresh, t, { suggested: stub.handler });
    assert.equal(stub.gets, 1, 'the page\'s load');
    assert.deepEqual(stub.places, [12], 'for the business on screen (?place_id=, 11 Nov 2026)');
    await open(page);
    await done(page);
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.rivals-dialog'), { message: 'closed' });
    await open(page);
    await done(page);
    assert.equal(stub.gets, 1, 'no GET on a press');
    assert.equal(suggestGets(page), 0);
    assert.deepEqual(await page.evaluate(() => [...document.querySelector('dialog.rivals-dialog .sheet-body').children].map((c) => c.className)), ['rivals-area']);
    assert.equal(await page.evaluate(() => document.querySelectorAll('dialog.rivals-dialog .suggest-item, dialog.rivals-dialog .rivals-suggest, #rivals-suggest-title').length), 0);
    assert.deepEqual((await readExtra(page)).titles, [['rivals-about-title', 'What AI says about you']]);
    assertNoJsErrors(page);
  });

  test('§3 phone 375: the map link stays in the business\'s cell (44px); no sideways scroll', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE, detail: v6Detail() });
    await open(page);
    await done(page);
    const r = await page.evaluate(() => {
      const d = document.querySelector('dialog.rivals-dialog');
      const a = d.querySelector('tr.rival-row a.map-link');
      return { wide: d.scrollWidth <= d.clientWidth && document.documentElement.scrollWidth <= 375, link: [a.closest('th')?.className, Math.round(a.getBoundingClientRect().height)] };
    });
    assert.deepEqual(r, { wide: true, link: ['rival-business', 44] });
    assertNoJsErrors(page);
  });

  // Owner, 24 Oct 2026 (27.jpg): the search carries where the answer puts the business. The staging answer to "Best
  // breakfast in Richmond, London", verbatim lines, in every answer read; WOLK at its own place.
  test('owner 24 Oct: the map query is the most precise place the answer gives (intro district, "in Terrace Gardens", the question), in the popup and in "Who else gets named"; the accessible name unchanged; nothing requested', { timeout: TEST_TIMEOUT }, async (t) => {
    const BREAKFAST = [
      'Assuming you mean Richmond town centre (TW9), my picks depend on what you want:',
      '',
      '• Best all-round breakfast/brunch: **Antipodea Richmond** — Australian-style brunch…',
      '• Best setting/view: **Hollyhock Café** in Terrace Gardens — relaxed vegetarian café with Thames/river views…',
      '• Best classic no-frills full English: a local Richmond café rather than a brunch spot — **Café Tarte** or **The Tea Box** are good cosy options; check hours.',
    ].join('\n');
    const NAMED = [['Antipodea Richmond', 'Australian-style brunch…'], ['Hollyhock Café', 'relaxed vegetarian café with Thames/river views…'],
      ['Café Tarte', 'Café Tarte or The Tea Box are good cosy options; check hours.'], ['The Tea Box', 'Café Tarte or The Tea Box are good cosy options; check hours.']];
    const detail = (id) => {
      const p = ALL.get(id);
      if (!p) return null;
      const ours = Number.isFinite(p.min_position) && p.min_position >= 1 ? p.min_position : null;
      const places = [1, 2, 3, 4, 5].filter((x) => x !== ours);
      const mentions = NAMED.map(([title, context], i) => ({ id: i + 1, position: places[i], context, recognized: { id: 600 + i, category_id: 2, title } }));
      if (ours) mentions.push({ id: 9, position: ours, context: 'Creamy Basque cheesecake.', recognized: { id: 70, category_id: 2, title: 'WOLK' } });
      return { status: 200, body: { id, created_at: p.created_at, mentions, question: { id: 31, offering_id: 5, text: 'Best breakfast in Richmond, London' },
        response_text: `${BREAKFAST}${ours ? '\n• Best cheesecake: **WOLK** — Creamy Basque cheesecake.' : ''}` } };
    };
    const WANT = {
      // Final review F1: the intro's "(TW9)" is the AI's guess for the whole answer (Hollyhock is TW10): places only.
      'Antipodea Richmond': `${MAPS}Antipodea%20Richmond%20London`,
      'Hollyhock Café': `${MAPS}Hollyhock%20Caf%C3%A9%20Terrace%20Gardens%20Richmond`,
      'Café Tarte': `${MAPS}Caf%C3%A9%20Tarte%20Richmond%20London`,
      'The Tea Box': `${MAPS}The%20Tea%20Box%20Richmond%20London`,
      WOLK: `${MAPS}WOLK%20Richmond%20London`,
    };
    const byName = (list) => Object.fromEntries(list.map((x) => [x.label.replace(/^Open (.+) in Google Maps \(new tab\)$/, '$1'), x.href]));
    const { page } = await wolkPage(fresh, t, { detail });
    await page.click('#latest-action');
    await readDialog(page);
    const popup = await links(page, 'dialog.answer-dialog ol.mentions');
    assert.deepEqual(byName(popup), WANT);
    assert.ok(popup.every((x) => x.text === 'Map ↗' && x.target === '_blank' && x.rel === 'noopener noreferrer'));
    assert.deepEqual(outside(page), []);
    await page.press('Escape');
    await page.waitFor(() => !document.querySelector('dialog.answer-dialog')?.open, { message: 'popup closed' });
    await open(page);
    await done(page);
    const rivals = await links(page, 'dialog.rivals-dialog');
    assert.deepEqual(byName(rivals), WANT, 'the same query: every answer read gives it');
    assert.deepEqual(outside(page), [], 'nothing outside /api/v2 and /admin');
    assertNoJsErrors(page);
  });

  test('review v6 F6 / F7: "Map ↗" is one run of text (one underline); a postcode in a quote never breaks (span.postcode, nowrap); the text is unchanged', { timeout: TEST_TIMEOUT }, async (t) => {
    const { page } = await wolkPage(fresh, t, { viewport: PHONE, detail: v6Detail() });
    await page.click('#latest-action');
    await readDialog(page);
    const r = await page.evaluate(() => {
      const a = document.querySelector('dialog.answer-dialog a.map-link');
      const q = [...document.querySelectorAll('dialog.answer-dialog .mention-context')].find((b) => b.querySelector('.postcode'));
      const pc = q.querySelector('.postcode');
      const rects = [...a.getClientRects()].length;
      // inline-block (a flex item where its row is a flex box: "block"), never a flex box of its own pieces
      return { display: /flex/.test(getComputedStyle(a).display) ? 'flex' : 'one box', arrowDisplay: getComputedStyle(a.querySelector('.map-arrow')).display, rects,
        text: a.textContent, pc: pc.textContent, wrap: getComputedStyle(pc).whiteSpace, quote: q.textContent };
    });
    assert.deepEqual(r, { display: 'one box', arrowDisplay: 'inline', rects: 1, text: 'Map ↗', pc: 'TW9 3PS', wrap: 'nowrap', quote: 'Light, airy and famous for it. 1 Station Parade, TW9 3PS.' });
    assertNoJsErrors(page);
  });
});
