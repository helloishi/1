// tz-1.3.0 §A: "Suggested from AI answers" (GET /suggested_offerings?place_id=) as the e2e suites read it: on the
// offers screen (section.suggest) and, since 5 Nov 2026, in the card under step 1 of the analytics page
// (section.suggest-card). A fixture for WOLK (place 12), the request's matcher and a counting stub.
import assert from 'node:assert/strict';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// tz-1.3.0 §A: a "Suggested from AI answers" section (`sel`), everything it shows.
export const readSuggest = (page, sel) => page.evaluate((s) => {
  const sec = document.querySelector(s);
  if (!sec) return null;
  const ae = document.activeElement;
  return {
    head: [sec.querySelector('h2, h3').tagName, sec.querySelector('h2, h3').textContent],
    intro: sec.querySelector('.suggest-intro')?.textContent ?? null,
    notice: sec.querySelector('.notice')?.textContent ?? null,
    loading: sec.querySelector('.loading-line')?.textContent ?? null,
    error: sec.querySelector('.error-block p')?.textContent ?? null,
    errorDetail: sec.querySelector('.error-block .error-detail')?.textContent ?? null,
    titles: [...sec.querySelectorAll('li.suggest-item .suggest-title')].map((x) => x.textContent),
    quotes: [...sec.querySelectorAll('li.suggest-item')].map((li) => { const q = li.querySelector('blockquote.suggest-quote'); return q ? [q.textContent, q.getAttribute('lang')] : null; }),
    buttons: [...sec.querySelectorAll('li.suggest-item')].map((li) => {
      const b = li.querySelector('button.suggest-add');
      return b ? [b.textContent, b.getAttribute('aria-disabled'), b.getAttribute('aria-label')] : null;
    }),
    errors: [...sec.querySelectorAll('li.suggest-item')].map((li) => { const e = li.querySelector('.suggest-error'); return e.hidden ? null : e.textContent; }),
    more: sec.querySelector('.suggest-more')?.textContent ?? null,
    status: sec.querySelector('.suggest-status')?.textContent ?? null,
    statusRole: sec.querySelector('.suggest-status')?.getAttribute('role') ?? null,
    focus: ae?.closest?.('li.suggest-item') ? [ae.closest('li.suggest-item').querySelector('.suggest-title').textContent, ae.textContent] : ae?.textContent ?? null,
  };
}, sel);
// The Add button of the suggestion titled `title`, as a selector (by its row's place in the list).
export const addBtn = async (page, title, sel) => {
  const i = await page.evaluate((w, s) => [...document.querySelectorAll(`${s} li.suggest-item`)].findIndex((li) => li.querySelector('.suggest-title').textContent === w), title, sel);
  assert.ok(i >= 0, `suggestion ${title}`);
  return `${sel} li.suggest-item:nth-child(${i + 1}) button.suggest-add`;
};
// A row of GET /suggested_offerings for WOLK (place 12), as the contract writes one (contract 1.3.0, c:290-422; 1.7.0 c:740-872).
export const sug = (id, title, argumentation, day, extra = {}) => ({
  id, base_response_id: 9970 + id, offering_id: null, place_id: 12, prompt_id: 3, response_id: 9990 + id,
  argumentation, comments: null, created_at: `2026-10-${day}T09:00:00Z`, title, updated_at: `2026-10-${day}T09:00:00Z`, ...extra,
});
export const RU = 'Об этом сказанно: «баскский чизкейк продают кусочками на вынос».';
export const SUGGESTED = [
  sug(1, 'Basque cheesecake by the slice', RU, 22),
  sug(2, 'Whole cakes to order', 'Guests mention whole cheesecakes made to order for birthdays.', 21),
  sug(3, 'CHEESECAKE', 'Об этом сказано: cheesecake.', 23), // the offer "cheesecake" in another case: hidden
  sug(4, 'Gluten-free slices', 'Mentioned once.', 23, { offering_id: 5 }), // linked to an offering: hidden
  sug(5, 'Takeaway', 'Said about another business.', 23, { place_id: 99 }), // another business: hidden
  sug(6, 'Coffee', 'ChatGPT says the coffee comes from a local roaster.', 20),
  sug(7, 'Late opening', 'Open until 11pm on Fridays, says one answer.', 19),
  sug(8, ' whole cakes  to order', 'An older line.', 18), // an older row of the same title: hidden
  sug(9, null, 'No title.', 23), // a null title (the schema allows it): skipped
  sug(10, 'Delivery', '', 17), // no argumentation: no quote
];
export const SHOWN = ['Basque cheesecake by the slice', 'Whole cakes to order', 'Coffee', 'Late opening', 'Delivery'];
// GET /suggested_offerings?place_id=<the business> (c:740). Backend's answer to question 85 (relayed by the owner,
// 11 Nov 2026): the param is required, strictly ("without it 500 or 404"). The stubs match the path with or without a
// query, so a request without it reaches them (and gets the 404 the backend gives) instead of the mock.
export const SUGGESTED_RE = /\/api\/v2\/suggested_offerings(\?[^#]*)?$/;
// The business a request asked for: its ?place_id= as a number, else null (none, blank or not an integer).
export const askedPlace = (req) => {
  const v = new URL(req.url).searchParams.get('place_id');
  return v != null && /^\d+$/.test(v) ? Number(v) : null;
};
// What the backend answers without ?place_id (11 Nov 2026: "without it 500 or 404").
export const NO_PLACE = { status: 404, body: { error: 'Not Found' } };
// A route handler as strict as the backend: no ?place_id → NO_PLACE, else handler(req).
export const strictPlace = (handler) => (req) => (askedPlace(req) == null ? NO_PLACE : handler(req));
// GET /suggested_offerings counted (and held `hold` ms; `gate` a promise to wait for), its answer `body` — with
// `perPlace` only the rows of the business asked (a stub that serves several businesses answers per place_id).
// `places`: the place_id of every GET, in order (null for one sent without it, answered NO_PLACE as the backend does).
export function suggestStub({ body = SUGGESTED, hold = 0, track = null, answer = null, perPlace = false } = {}) {
  const s = { gets: 0, gate: null, places: [] };
  s.handler = async (req) => {
    s.gets += 1;
    const pid = askedPlace(req);
    s.places.push(pid);
    if (pid == null) return NO_PLACE;
    if (track) { track.now += 1; track.max = Math.max(track.max, track.now); }
    try {
      if (hold) await sleep(hold);
      if (s.gate) await s.gate;
      const custom = answer ? await answer(req, s.gets) : null;
      if (custom) return custom;
      return { status: 200, body: perPlace && Array.isArray(body) ? body.filter((x) => x?.place_id === pid) : body };
    } finally { if (track) track.now -= 1; }
  };
  return s;
}
