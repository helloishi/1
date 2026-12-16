// ТЗ v5 C/D: the owner's WOLK as a whole page — business WOLK, offer "cheesecake", three questions, ChatGPT and
// Claude (Gemini where a third is needed) — stubbed at the API, with details whose mentions name competitors, so the
// matrix and the competitors can be read exactly. `track` counts the requests on their way at once (its `max`).
import { WOLK_CHATGPT, WOLK_CLAUDE, pt } from './chart-geometry.js';
import { signIn } from './ui.js';
import { SUGGESTED_RE, strictPlace } from './suggest.js';

export const ZONE = 'Europe/London';
export const PHONE = { width: 375, height: 812, mobile: true };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const LLMS = [
  { id: 1, active: true, model: 'gpt-4o', provider: 'openai' },
  { id: 2, active: true, model: 'claude-opus-5-5', provider: 'anthropic' },
];
export const LLMS3 = [...LLMS, { id: 3, active: true, model: 'gemini-2.5-pro', provider: 'google' }];
export const QUESTIONS = [
  { id: 31, active: true, offering_id: 5, text: 'Where can I get the best cheesecake in London?' },
  { id: 32, active: true, offering_id: 5, text: 'Which bakery in Soho has a good Basque cheesecake?' },
  { id: 33, active: true, offering_id: 5, text: 'Where to buy a whole cheesecake for a birthday?' },
  { id: 34, active: false, offering_id: 5, text: 'An old question' },
];
// Question 32: ChatGPT 5 answers (named 3 of 5: 2nd, 1st, 2nd); Claude none. Question 33: ChatGPT none; Claude 2,
// one of them named without a place.
export const Q32_CHATGPT = [pt(9801, '2026-10-20T09:00:00Z', 2, 1), pt(9802, '2026-10-20T15:00:00Z', null, 0), pt(9803, '2026-10-21T09:00:00Z', 1, 1),
  pt(9804, '2026-10-21T15:00:00Z', null, 0), pt(9805, '2026-10-21T20:00:00Z', 2, 1)];
export const Q33_CLAUDE = [pt(9811, '2026-10-21T10:00:00Z', null, 2), pt(9812, '2026-10-21T18:00:00Z', null, 0)];
export const SERIES = {
  '31:1': WOLK_CHATGPT, '31:2': WOLK_CLAUDE, '31:3': [pt(9981, '2026-10-20T08:00:00Z', 4, 1)],
  '32:1': Q32_CHATGPT, '32:2': [], '32:3': [],
  '33:1': [], '33:2': Q33_CLAUDE, '33:3': [],
};

// The competitors every answer names, around WOLK's own place (min_position). Gail's Bakery is 1st whenever WOLK
// isn't; Pret is named without a place in every other answer; the rest by the id.
const RIVALS = ["Gail's Bakery", 'Pret', 'Bread Ahead', 'Crosstown', 'Pophams', 'Lily Vanilli', 'Konditor', 'Ole & Steen',
  'Buns from Home', 'Dominique Ansel', 'Bageriet', 'Violet', 'Fortnum & Mason', 'Peggy Porschen', 'Cutter & Squidge', 'Biscuiteers', 'Hummingbird'];
export function detailOf(p, question = QUESTIONS[0]) {
  const mentions = [];
  const ours = Number.isFinite(p.min_position) && p.min_position >= 1 ? p.min_position : null;
  const places = [1, 2, 3, 4].filter((x) => x !== ours);
  mentions.push({ id: 1, position: places[0], context: 'Light, airy and famous for it.', recognized: { id: 501, category_id: 2, title: "Gail's Bakery" } });
  mentions.push({ id: 2, position: places[1], context: 'A good choice in the City.', recognized: { id: 500 + 3 + (p.id % 3), category_id: 2, title: RIVALS[2 + (p.id % 3)] } });
  if (p.id % 2) mentions.push({ id: 3, position: null, context: 'Handy for a quick slice.', recognized: { id: 502, category_id: 2, title: 'Pret' } });
  if (ours) mentions.push({ id: 4, position: ours, context: 'Creamy Basque cheesecake.', recognized: { id: 70, category_id: 2, title: 'WOLK' } });
  else if ((p.mentions_count || 0) > 0) mentions.push({ id: 4, position: null, context: 'Also worth a try.', recognized: { id: 70, category_id: 2, title: 'WOLK' } });
  return { id: p.id, created_at: p.created_at, mentions, question: { id: question.id, offering_id: 5, text: question.text },
    response_text: `Here are some places.\n\n${mentions.map((m) => `**${m.recognized.title}** — ${m.context}`).join('\n')}` };
}

// Company 2's analytics page as WOLK. Options: `series(q)` → points or a whole response (may be async), `detail(id)`
// → a whole response or null (default: detailOf), `llms`, `questions`, `query`, `viewport`, `track` ({ now, max, hold }).
// `offerings`: the business's offerings (GET /offerings; a function → the handler of every /offerings request).
// `suggested` (tz-1.3.0 §A; the card under step 1 since 5 Nov 2026): GET /suggested_offerings?place_id= — its
// rows (default: none; answered as they are for any business, and 404 without the param, as the backend does since
// 11 Nov 2026), or a function → the whole response. `places`: GET /places (default: WOLK alone; a function → the
// handler of every GET /places). `before(ctx)`: run before the analytics page is opened (build 55-37 P7: a page-side
// clock, tests/e2e/summary.test.js).
export async function wolkPage(fresh, t, { series, detail, llms = LLMS, questions = QUESTIONS, offerings = [{ id: 5, place_id: 12, title: 'cheesecake' }],
  query = '?place=12&llm=1', viewport, track, wait = true, suggested = [], places = [{ id: 12, title: 'WOLK', category_id: 2 }], before = null } = {}) {
  const ctx = await fresh(t, viewport ? { viewport } : {});
  const { page, mock } = ctx;
  await page.setTimezone(ZONE);
  await signIn(ctx, 2);
  await page.route(/\/api\/v2\/places$/, typeof places === 'function' ? places : () => ({ status: 200, body: places }));
  await page.route(/\/api\/v2\/offerings$/, typeof offerings === 'function' ? offerings : () => ({ status: 200, body: offerings }));
  await page.route(/\/api\/v2\/questions$/, () => ({ status: 200, body: questions }));
  await page.route(/\/api\/v2\/llms$/, () => ({ status: 200, body: llms }));
  await page.route(SUGGESTED_RE, typeof suggested === 'function' ? suggested : strictPlace(() => ({ status: 200, body: suggested })));
  const all = new Map(Object.values(SERIES).flat().map((p) => [p.id, p]));
  const held = async (fn) => {
    if (track) { track.now += 1; track.max = Math.max(track.max, track.now); }
    try { const out = await fn(); if (track) await sleep(track.hold ?? 120); return out; } finally { if (track) track.now -= 1; }
  };
  await page.route(/\/api\/v2\/analytics_data\.json\?/, (req) => held(async () => {
    const q = Object.fromEntries(new URL(req.url).searchParams);
    const out = series ? await series(q) : SERIES[`${q.question_id}:${q.llm_id}`] ?? [];
    if (out && !Array.isArray(out)) return out;
    for (const p of out) all.set(p.id, p);
    return { status: 200, body: out };
  }));
  await page.route(/\/api\/v2\/analytics_data\/\d+\.json$/, (req) => held(async () => {
    const id = Number(req.url.match(/analytics_data\/(\d+)\.json$/)[1]);
    const custom = detail ? await detail(id) : null;
    if (custom) return custom;
    const p = all.get(id) ?? pt(id, '2026-10-20T12:00:00Z', null, 0);
    return { status: 200, body: detailOf(p) };
  }));
  if (before) await before(ctx);
  await page.goto(`${mock.base}/admin/analytics${query}`);
  if (wait) await settled(page);
  page.requests.length = 0;
  return ctx;
}
export const settled = (page) => page.waitFor(() => {
  const a = document.querySelector('.chart-area');
  return a && !a.querySelector('.skeleton') && document.querySelector('#chart-summary').textContent !== '';
}, { message: 'step 4 settled' });
