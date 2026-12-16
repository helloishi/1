// Screen helpers shared by the e2e suites: request log queries, response stubs, the offers screen
// and the analytics screen. Everything that runs in the page is a self-contained function.
import { makeJwt, uniq } from './fixture.js';

export const API_PREFIX = '/api/v2';
export const BOOM = { status: 500, body: { error: 'boom' } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Polls a Node-side condition (e.g. on page.requests).
export async function until(fn, message = 'condition', timeout = 10000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await fn()) return;
    await sleep(50);
  }
  throw new Error(`timed out waiting for: ${message}`);
}

// ------------------------------------------------------------------ requests

// API calls from the page log: [{method, path, query, url}], path without the /api/v2 prefix.
export function apiCalls(page, method, pathRe) {
  return page.requests
    .filter((r) => r.url.includes(`${API_PREFIX}/`))
    .map((r) => {
      const u = new URL(r.url);
      return { method: r.method, path: u.pathname.slice(API_PREFIX.length), query: Object.fromEntries(u.searchParams), url: r.url };
    })
    .filter((r) => (!method || r.method === method) && (!pathRe || pathRe.test(r.path)));
}

// Offerings writes the page sent, as "POST /offerings", "PATCH /offerings/7", "DELETE /offerings/7".
export const offeringWrites = (page) => apiCalls(page, null, /^\/offerings(\/\d+)?$/)
  .filter((r) => r.method !== 'GET').map((r) => `${r.method} ${r.path}`);

// GET /analytics_data.json queries (chart loads), oldest first.
export const chartQueries = (page) => apiCalls(page, 'GET', /^\/analytics_data\.json$/).map((r) => r.query);

// The first `times` matching requests with this method get `response`; the rest pass through.
// `response` may be a function (request) → response, e.g. to apply the request first and fail after.
export async function failTimes(page, re, method, times, response = BOOM) {
  let left = times;
  await page.route(re, async (req) => {
    if (req.method !== method || left <= 0) return null;
    left -= 1;
    return typeof response === 'function' ? response(req) : response;
  });
}
export const failOnce = (page, re, method, response = BOOM) => failTimes(page, re, method, 1, response);

// Holds matching requests for `ms` before letting them through (slow server for one call).
export async function delay(page, re, ms, { times = 1 } = {}) {
  let left = times;
  await page.route(re, async () => {
    if (left <= 0) return null;
    left -= 1;
    await sleep(ms);
    return null;
  });
}

// ------------------------------------------------------------------ questions editor

// Contract 2.0.0 c:351-356 (question: ":language_id, *обязательно"), GET /api/v2/languages (c:244, sample c:590):
// the mock serves the sample's two languages (English, French), so the Add form chooses none in advance (build
// 55-52) and Add sends nothing until one is chosen. Picks one by its title in #qe-lang, as a user would (waits for
// the list), and checks the select took it. The choice lasts while the editor stays open.
export async function chooseLanguage(page, title = 'English') {
  await page.waitFor((l) => {
    const s = document.querySelector('#qe-lang');
    return !!s && !s.disabled && [...s.options].some((o) => o.textContent === l);
  }, { message: `language "${title}" not offered in #qe-lang` }, title);
  await page.evaluate((l) => {
    const s = document.querySelector('#qe-lang');
    s.value = [...s.options].find((o) => o.textContent === l).value;
    s.dispatchEvent(new Event('change', { bubbles: true }));
  }, title);
  await page.waitFor((l) => document.querySelector('#qe-lang')?.selectedOptions[0]?.textContent === l,
    { message: `language "${title}" not chosen` }, title);
}

// ------------------------------------------------------------------ offers screen

// New place form: picks a category by its label (waits for the list to load) and checks the radio took it.
export async function pickCategory(page, label = 'Hotel') {
  await page.clickText(label, { within: '#category-group label.check-row' });
  await page.waitFor((l) => [...document.querySelectorAll('#category-group label.check-row')]
    .some((row) => row.innerText.trim() === l && row.querySelector('input[type=radio]').checked),
  { message: `category "${label}" not checked` }, label);
}

// Signs in by link and waits until the landing screen has loaded: with exactly one business that is its analytics
// (Р3), with more the start list, with none the new business form. The request log is cleared after, so a test
// sees only the traffic of what it opens next (and a chart query of the landing page is not counted as its own).
export async function signIn(ctx, companyOrToken) {
  const token = await ctx.login(companyOrToken);
  await ctx.page.waitFor(() => {
    const p = location.pathname;
    const chart = document.querySelector('.chart-area');
    if (p === '/admin/analytics') return !!document.querySelector('.error-block') || (!!chart && !chart.querySelector('.skeleton'));
    if (p === '/admin/') return !!document.querySelector('ul.list, .error-block');
    if (p === '/admin/hotels/new') return !!document.querySelector('form.form, .error-block');
    return false;
  }, { message: 'the sign-in landing did not load' });
  ctx.page.requests.length = 0;
  return token;
}

export const OFFERS_PATH = /^\/admin\/hotels\/\d+\/offers$/;
export const ANALYTICS_PATH = /^\/admin\/analytics$/;

// Fresh mock + company-1 hotel with `saved` offerings, signed in and on its offers screen. The company has this one
// business, so the sign-in link opens its analytics first (Р3).
export async function offersSetup(fresh, t, { env = {}, saved = [] } = {}) {
  const ctx = await fresh(t, { env });
  const { mock, page, login } = ctx;
  const token = makeJwt(1);
  const place = await mock.seedPlace(token, uniq('Offers Hotel'), saved);
  await login(token);
  await page.waitForPath(ANALYTICS_PATH);
  await page.goto(`${mock.base}/admin/hotels/${place.id}/offers`);
  await page.waitFor(() => document.querySelector('.own-form:not(.own-rename) input') && !document.querySelector('.skeleton'),
    { message: 'offers screen not rendered' });
  return { ...ctx, token, place, ...offersDriver(page, mock, token, place) };
}

export function offersDriver(page, mock, token, place) {
  const s = {
    server: () => mock.offeringsOf(token, place.id),
    titles: async () => (await s.server()).map((o) => o.title).sort(),
    // Titles on screen in order, with their tick.
    rows: () => page.evaluate(() => [...document.querySelectorAll('label.check-row')]
      .map((l) => ({ title: l.querySelector('.check-title').textContent, ticked: l.querySelector('input.check').checked }))),
    checked: async () => (await s.rows()).filter((r) => r.ticked).map((r) => r.title).sort(),
    tick: (title) => page.evaluate((t) => {
      const row = [...document.querySelectorAll('label.check-row')].find((l) => l.querySelector('.check-title').textContent === t);
      if (!row) throw new Error(`no row "${t}"`);
      row.querySelector('input.check').click();
    }, title),
    typeAdd: (title) => page.type('.own-form:not(.own-rename) input', title),
    add: async (title) => {
      await s.typeAdd(title);
      await page.click('.own-form:not(.own-rename) button[type=submit]');
      await page.waitFor(() => document.querySelector('.own-form:not(.own-rename) input').value === '', { message: 'Add field not cleared' });
    },
    openRename: async (title) => {
      await page.evaluate((t) => {
        const row = [...document.querySelectorAll('label.check-row')].find((l) => l.querySelector('.check-title').textContent === t);
        if (!row) throw new Error(`no row "${t}"`);
        row.querySelector('.row-action').click();
      }, title);
      await page.waitFor(() => document.querySelector('.own-rename input'), { message: 'rename field not open' });
    },
    // Types into the open Rename field without confirming it.
    setRename: (to) => page.evaluate((v) => { document.querySelector('.own-rename input').value = v; }, to),
    // Types into the open Rename field and presses Done.
    submitRename: async (to) => {
      await s.setRename(to);
      await page.click('.own-rename button[type=submit]');
    },
    renameOpen: () => page.evaluate(() => !!document.querySelector('.own-rename')),
    rename: async (from, to) => {
      await s.openRename(from);
      await s.submitRename(to);
      await page.waitFor(() => !document.querySelector('.own-rename'), { message: 'rename field not closed' });
    },
    saveButton: () => page.evaluate(() => {
      const b = document.querySelector('.actions button.button');
      return { text: b.textContent, disabled: b.disabled };
    }),
    save: () => page.click('.actions button.button'),
    error: () => page.evaluate(() => document.querySelector('.actions .field-error').innerText.trim()),
    hint: () => page.evaluate(() => document.querySelector('.actions .field-hint').innerText.trim()),
    counter: () => page.evaluate(() => document.querySelector('.actions .counter').textContent),
    waitSaveError: (text) => page.waitFor((t) => {
      const b = document.querySelector('.actions button.button');
      return document.querySelector('.actions .field-error')?.innerText.trim() === t && b && b.textContent === 'Save and continue';
    }, { message: `save error "${text}" not shown` }, text),
    waitAnalytics: () => page.waitForPath(ANALYTICS_PATH),
  };
  return s;
}

// ------------------------------------------------------------------ analytics screen

// Everything the analytics screen shows, in one read.
export function readAnalytics(page) {
  return page.evaluate(() => {
    // Owner's decision (1) of 5 Nov 2026: a paused question reads as its text (.q-text) with paused: true ("Paused");
    // owner's decisions of 29 Oct 2026: an active one known to have no answers with tonight: true ("Asked tonight").
    const switches = (root) => (root ? [...root.querySelectorAll('button.switch')] : [])
      .map((b) => ({ text: (b.querySelector('.q-text') || b).textContent.trim(), pressed: b.getAttribute('aria-pressed'),
        ...(b.querySelector('.q-status-paused') ? { paused: true } : {}),
        ...(b.querySelector('.q-status-tonight') ? { tonight: true } : {}) }));
    const col = (title) => [...document.querySelectorAll('.analytics section.col')]
      .find((c) => c.querySelector('.col-title')?.textContent === title) || null;
    const select = document.querySelector('.analytics-head select');
    const chart = document.querySelector('.chart-area');
    const offerCol = col('What you offer');
    const link = offerCol?.querySelector('a.col-link');
    return {
      h1: document.querySelector('main h1')?.textContent ?? null,
      hotelName: document.querySelector('.analytics-head .hotel-name')?.textContent ?? null,
      select: select ? { value: select.value, options: [...select.options].map((o) => `${o.value}:${o.textContent}`) } : null,
      offerings: switches(offerCol),
      offeringsText: offerCol?.innerText ?? null,
      offersLink: link ? { text: link.textContent, href: link.getAttribute('href'), cls: link.className } : null,
      questions: switches(col('Questions')),
      questionsText: col('Questions')?.innerText ?? null,
      llms: switches(document.querySelector('.llm-bar')),
      llmText: document.querySelector('.col-chart')?.innerText ?? null,
      sel: Object.fromEntries(new URLSearchParams(location.search)),
      search: location.search,
      chartQuestion: chart?.querySelector('.chart-question')?.textContent ?? null,
      chartText: chart?.innerText ?? null,
      loading: !!chart?.querySelector('.skeleton'),
      hasChart: !!chart?.querySelector('svg.chart'),
      error: chart?.querySelector('.error-block p')?.textContent ?? null,
      points: [...document.querySelectorAll('svg.chart g.pt')].map((g) => ({
        cls: g.classList.contains('pt-named') ? 'named' : g.classList.contains('pt-not') ? 'not' : g.getAttribute('class'),
        label: g.getAttribute('aria-label'),
        role: g.getAttribute('role'),
        tabindex: g.getAttribute('tabindex'),
      })),
    };
  });
}

// Waits until the chart area settled (chart, notice, error or nothing to load) for the address `sel`.
export async function waitChart(page, sel = null) {
  await page.waitFor((want) => {
    const chart = document.querySelector('.chart-area');
    if (!chart || chart.querySelector('.skeleton')) return false;
    if (want) {
      const now = Object.fromEntries(new URLSearchParams(location.search));
      if (Object.entries(want).some(([k, v]) => now[k] !== String(v))) return false;
    }
    return true;
  }, { message: `chart not settled for ${JSON.stringify(sel)}` }, sel);
  return readAnalytics(page);
}

// ТЗ v5 A.1: the assistant tabs are toggles, so a switch to another assistant is two presses: the new one on (one
// request, or none from memory), then every other one off (none). The same requests as one press of a 55-22 tab.
export async function switchLlm(page, id) {
  await page.click(`[data-focus="llm-${id}"]`);
  const others = await page.evaluate((want) => [...document.querySelectorAll('.llm-bar .switch-tab[aria-pressed="true"]')]
    .map((b) => b.dataset.focus).filter((f) => f !== `llm-${want}`), id);
  for (const f of others) await page.click(`[data-focus="${f}"]`);
}

export const pressedText = (list) => list.filter((s) => s.pressed === 'true').map((s) => s.text);

// 1st 2nd 3rd 4th … 11th 12th 13th … 21st: the page's ord(), written out again so a broken one fails.
export const ordinal = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th'}`;

// The result word of a point label: the text after the last ": " ("Answer 3 of 7, 20 Oct 2026, 15:57 (GMT+3): named 3rd").
export const statusOf = (label) => label.slice(label.lastIndexOf(': ') + 2);

// Points as the page should draw them: time order by created_at, then id; class and status words.
export function expectedPoints(apiPoints) {
  return [...apiPoints].sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id).map((p) => {
    const ranked = Number.isFinite(p.min_position) && p.min_position >= 1;
    const status = ranked ? `named ${ordinal(p.min_position)}` : p.mentions_count > 0 ? 'named, not ranked' : 'not named';
    return { id: p.id, cls: ranked || p.mentions_count > 0 ? 'named' : 'not', status, point: p };
  });
}

// The product name the page shows for an llm record (same table as texts.js PROVIDERS).
export const productOf = (llm) => ({ openai: 'ChatGPT', anthropic: 'Claude', google: 'Gemini' })[llm?.provider] || llm?.provider || 'AI assistant';

// Clicks the i-th chart point (chronological order) with a real mouse click.
// The point is found by its answer id, so a redraw between finding it and clicking it (a resize) doesn't lose it.
export async function clickPoint(page, i) {
  const id = await page.waitFor((n) => document.querySelectorAll('svg.chart g.pt')[n]?.dataset.id || null,
    { message: `no point ${i}` }, i);
  await page.click(`svg.chart g.pt[data-id="${id}"]`);
}

// Waits for the answer popup to finish loading and reads it.
export async function readDialog(page) {
  await page.waitFor(() => {
    const d = document.querySelector('dialog.answer-dialog');
    return d && d.open && !d.querySelector('.skeleton');
  }, { message: 'answer dialog not loaded' });
  return page.evaluate(() => {
    const d = document.querySelector('dialog.answer-dialog');
    const one = (q) => d.querySelector(q)?.textContent ?? null;
    return {
      open: d.open,
      modal: d.matches(':modal'),
      head: one('#answer-title'),
      labelledBy: d.getAttribute('aria-labelledby'),
      // ТЗ v3 Б.3: "business · offer · “question”" (quotes drawn by CSS). ТЗ v5 G 15: no "assistant · time" line.
      headline: [one('.answer-headline .headline-what')],
      question: one('.answer-headline .q'),
      // ТЗ v5 G 14: the assistant is said once on screen: the pressed tab ("Claude · claude-opus-5-5") with two or more
      // assistants, else the title ("Answer from ChatGPT (gpt-4o)"); read here as "Claude (claude-opus-5-5)".
      assistant: (() => {
        const tab = d.querySelector('.popup-tabs .switch-tab[aria-pressed="true"]');
        if (tab) { const [p, m] = tab.textContent.split(' · '); return m ? `${p} (${m})` : p; }
        const t = one('#answer-title');
        return t && t.startsWith('Answer from ') ? t.slice('Answer from '.length) : null;
      })(),
      // ТЗ v5 G 15: the time once, in the position, its zone read after it by screen readers ("… · 22 Oct, 01:01 BST").
      when: d.querySelector('#answer-pos .pos-text') ? `${one('#answer-pos .pos-text')}${(one('#answer-pos .pos-zone') ?? '').split(',')[0]}` : null,
      ours: one('.dialog-ours'),
      note: one('.not-ranked-note'),
      listTitle: one('#answer-list-title'),
      textTitle: one('#answer-text-title'),
      // tz-1.3.0 §D: the answer's findings, verbatim, at the top of the left column (no section when there are none).
      findingsTitle: d.querySelector('section.answer-findings:not([hidden])') ? one('#answer-findings-title') : null,
      findings: [...d.querySelectorAll('section.answer-findings:not([hidden]) ul.findings > li')].map((li) => li.textContent),
      findingsLang: [...d.querySelectorAll('section.answer-findings:not([hidden]) ul.findings > li')].map((li) => li.getAttribute('lang')),
      findingsBeforeList: (() => {
        const f = d.querySelector('section.answer-findings:not([hidden])');
        const head = d.querySelector('#answer-list-title');
        return f && head ? !!(f.compareDocumentPosition(head) & Node.DOCUMENT_POSITION_FOLLOWING) : null;
      })(),
      mentions: [...d.querySelectorAll('ol.mentions > li')].map((li) => ({
        pos: li.querySelector('.mention-pos')?.textContent,
        // The name: the jump button's own text (its sr-only tail left out), or the plain name without a full answer.
        title: (li.querySelector('.mention-jump') || li.querySelector('.mention-name'))?.firstChild?.textContent ?? '',
        tag: li.querySelector('.mention-title .tag')?.textContent ?? null,
        ours: li.classList.contains('mention-ours'),
        context: li.querySelector('.mention-context')?.textContent ?? null,
      })),
      jumps: d.querySelectorAll('ol.mentions .mention-jump').length,
      // As read: a line per line, a blank line between blocks. Since build 55-37 (owner's decision 78, second step) the
      // text is drawn from its Markdown (mdView, line mode), so the numbers of a numbered list are its markers (li
      // value, `listNumbers`), not text; compare with readAs(response_text). Copy answer writes them (plainAnswer).
      fullText: d.querySelector('.answer-col-text .answer-text')?.innerText ?? null,
      listNumbers: [...d.querySelectorAll('.answer-col-text .answer-text ol')].map((ol) => [...ol.children].map((li) => li.value)),
      error: one('.error-block p'),
      text: d.innerText,
    };
  });
}

// The popup's full answer as read out (innerText) since build 55-37 (owner's decision 78, second step), for the light
// Markdown of the tests' answers (paragraphs, **bold** and "1." lists parted by blank lines): no ** and no "N. " before
// a numbered item (the list draws it, readDialog's listNumbers); the blank lines between blocks as they are.
export const readAs = (src) => String(src).replaceAll('**', '').replace(/^\d+\. /gm, '').trim();
// The numbers of the "N. " items of such an answer, as the drawn lists hold them (one list across its blank lines).
export const itemNumbers = (src) => {
  const out = [];
  let last = null;
  for (const line of String(src).split('\n')) {
    const m = /^(\d+)\. /.exec(line);
    if (m) { if (last === null) out.push([]); out.at(-1).push(Number(m[1])); last = m[1]; }
    else if (line.trim()) last = null;
  }
  return out;
};

export const dialogGone = (page) => page.waitFor(() => !document.querySelector('dialog.answer-dialog'), { message: 'dialog still open' });
