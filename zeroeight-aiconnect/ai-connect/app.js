import {
  T, ord, isNamed, noneRanked, resultShort, productName, assistantText, fmtWhen, zoneName, standfirstPieces,
  findingPieces, findMention, dayKey, dayOf, guideLines, guideSr, answerStats, statsPieces, inPeriod, periodFromUrl,
  andList, orList, zonesOf, rankedMentions, oursOf, rivalRows, answerPlaces, cellPieces, plainAnswer, summaryText, findMatches,
  mentionMap, postcodePieces, mapsUrl, aboutQuotes, suggestionsFor, titleKey, findingsOf, langOf, questionKey,
  readOnlyQuestion, websiteInput, mdBlocks, answeredReply, whyBecausePath, questionTags, hasTag,
  mdPlain, summariesPath, summaryListPath, summaryRows, summaryById, finishedSummary, latestSummary, createdSummaryId,
  responseRows, responseListPath, continueChatPath, followUps, followUpReply, followUpCounts, finishedSummaries, whyReplies,
  otherThreads, existingOfferingPath, weightedOfferingPath, offeringResponseListPath, offerReplies,
  // Build 55-41, step 3: texts.js's pointsPath (GET /points) as pointListPath; app.js's own pointsPath is the chart's.
  questionPoint, askedPoint, askedFromText, pointMapsUrl, placePoints, summaryLlm, pointsPath as pointListPath,
  siteHost, markParts, notOwnerRefusal, tagCount,
  WEB_OFFERINGS, webOfferingsPath, webOfferingsFor, webCountPieces, webListedLine, webSourceShown,
  // Build 55-44, step 2 (contract 1.7.0): the facts item of the Insights menu (factsBlock).
  FACTS, factsPath, factPath, factCheckingsPath, factCheckingPath, factBody, factVerdictBody, factAssistants, factsAwaiting,
  factsMark, factUnchanged, factAfterWrite, checkingAfterVerdict, FACTS_PLACE, factRowWaiting, factsTally, factIdea,
  // Build 55-55: "This week: 5 to check", the allergen line, "Your confirmed facts", website ↔ facts.
  weekOrder, weekBatch, weekCanMore, dietWords, shortText, confirmedFacts, siteChecks,
  // Build 55-67: "the assistants disagree" and "prices in this answer" (front only).
  factsDisagree, priceCheck,
  LONDON_MAP,
  // Build 55-52 (contract 1.8.1): a question's language, time of day and days; step 2's filters; the Add body.
  questionLanguage, questionDayphase, questionWdays, dayShort, dayPlural, whenAsked, questionFacets, passesQuestionFilters,
  questionCreateBody, languageOf, dayphaseOf, questionTextLang,
} from './texts.js';
import { readToken, clearToken, acceptToken } from './auth.js';
import { api, ApiError, fieldError, anyError, setAuthLostHandler } from './api.js';
import { h, svg, replace, skeleton } from './dom.js';

const BASE = '/admin';

const root = document.getElementById('app');

// ---------------------------------------------------------------- routing

const routes = [
  [/^\/admin\/?$/, () => startScreen],
  [/^\/admin\/hotels\/new\/?$/, () => newHotelScreen],
  [/^\/admin\/hotels\/(\d+)\/offers\/?$/, () => offersScreen],
  [/^\/admin\/analytics\/?$/, () => analyticsScreen],
];

export const paths = {
  start: () => `${BASE}/`,
  newHotel: () => `${BASE}/hotels/new`,
  offers: (id) => `${BASE}/hotels/${id}/offers`,
  // LONDON_MAP (temporary): the London map's own page, a separate frontend in /admin/london/ (not a route here).
  londonMap: () => `${BASE}/london/`,
  // `llm`: one id, or several (ТЗ v5 A: "llm=1,2", in the order given); `period`: 7 or 30 (ТЗ v5 B), none for all.
  analytics: (sel = {}) => {
    const q = new URLSearchParams();
    for (const key of ['place', 'offering', 'question', 'llm', 'period']) {
      const v = Array.isArray(sel[key]) ? (sel[key].length ? sel[key].join(',') : null) : sel[key];
      if (v != null) q.set(key, v);
    }
    // The ids are integers: the comma between them is left as it is ("llm=1,2", not "llm=1%2C2").
    const s = q.toString().replace(/%2C/g, ',');
    return `${BASE}/analytics${s ? `?${s}` : ''}`;
  },
};

let generation = 0;
let cleanups = [];
let justAuthorized = false;
let noHotels = false; // set by the start screen; hides "Back to start" on the new-hotel form
// Review C-6: the start screen's GET /places (the token check right after /authorized), handed to the analytics
// screen that Р3 opens next, so that screen doesn't ask for the same list again. In memory, taken once.
let handedPlaces = null;
let routed = false; // set by navigate() and popstate: the next screen, once rendered, puts the focus on its h1 (§9)

function navigate(path, { replace: replaceHistory = false } = {}) {
  if (replaceHistory) history.replaceState(null, '', path);
  else history.pushState(null, '', path);
  routed = true;
  render();
}

function teardown() {
  generation += 1;
  cleanups.forEach((fn) => fn());
  cleanups = [];
}

function render() {
  teardown();
  const myGen = generation;
  const path = location.pathname;
  document.title = T.brand; // while a screen loads; each screen names itself once it has its data

  if (path === `${BASE}/authorized` || path === `${BASE}/authorized/`) return authorize();
  if (!readToken()) return signInScreen(false);

  const ctx = {
    alive: () => myGen === generation,
    onCleanup: (fn) => cleanups.push(fn),
  };

  for (const [re, screen] of routes) {
    const m = path.match(re);
    if (!m) continue;
    const id = m[1] ? Number(m[1]) : null;
    // A 22-digit id would reach the API as "1e+21": treat any unsafe number as an unknown hotel.
    if (m[1] && !Number.isSafeInteger(id)) return notFound(shell({ deep: true }));
    return screen()(ctx, id);
  }
  navigate(paths.start(), { replace: true });
}

function authorize() {
  const token = new URLSearchParams(location.search).get('token');
  // Drop the token from the address bar before anything else, so it stays out of history and Referer.
  history.replaceState(null, '', paths.start());
  if (!acceptToken(token)) {
    clearToken();
    return signInScreen(false);
  }
  justAuthorized = true;
  render(); // the start screen's GET /places doubles as the token check
}

setAuthLostHandler((expired) => {
  teardown();
  signInScreen(expired && !justAuthorized);
});

// In-app links: same-origin /admin paths go through history, everything else is native.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-nav]');
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  navigate(a.getAttribute('href'));
});
window.addEventListener('popstate', () => { routed = true; render(); });

// ---------------------------------------------------------------- layout

function navLink(href, text, cls) {
  return h('a', { href, 'data-nav': true, class: cls }, text);
}

function signOutForm() {
  const csrf = document.querySelector('meta[name="csrf-token"]')?.content;
  return h('form', {
    method: 'post',
    action: '/users/sign_out',
    class: 'signout',
    onsubmit: () => clearToken(), // cookie goes first, then the form submits natively
  },
  h('input', { type: 'hidden', name: '_method', value: 'delete', autocomplete: 'off' }),
  csrf && !csrf.startsWith('__') ? h('input', { type: 'hidden', name: 'authenticity_token', value: csrf, autocomplete: 'off' }) : null,
  h('button', { type: 'submit', class: 'link' }, T.signOut));
}

// LONDON_MAP (temporary, the owner's staging test of 19 Nov 2026): "Map ↗" to the London map, a separate frontend.
// A plain link into a new tab, so this page keeps its state; no data-nav, since the router doesn't own that page.
// One text run, so ".header .link" (inline-flex) keeps the space before the arrow and one underline; screen readers
// hear the aria-label, which says "new tab" instead of the arrow.
// L-2m (owner, 6 Dec 2026): the map opens seen by the business on screen: `?as={place id}`, read from this page's own
// address (the analytics `place=`, the offers screen's /hotels/{id}/offers) at the moment of the click, so a business
// changed on the page after the header was drawn is the one sent. No business on screen: the plain map.
function currentPlaceId() {
  const fromQuery = new URLSearchParams(location.search).get('place');
  if (fromQuery && /^\d+$/.test(fromQuery)) return fromQuery;
  const offers = location.pathname.match(/\/hotels\/(\d+)\/offers/);
  return offers ? offers[1] : null;
}

function londonMapHref() {
  const place = currentPlaceId();
  return place ? `${paths.londonMap()}?as=${place}` : paths.londonMap();
}

function londonMapLink() {
  const link = h('a', {
    href: londonMapHref(), class: 'link header-map', target: '_blank', rel: 'noopener noreferrer',
    'aria-label': T.londonMapLabel,
  }, T.londonMap);
  const refresh = () => { link.href = londonMapHref(); };
  for (const type of ['pointerdown', 'click', 'auxclick', 'contextmenu']) link.addEventListener(type, refresh);
  return link;
}

// Renders header + main for a screen and returns main. `wide` is for the analytics page.
function shell({ deep = false, wide = false } = {}) {
  const main = h('main', { class: 'main' });
  root.classList.toggle('app-wide', wide);
  root.classList.remove('signin-root');
  replace(root,
    h('header', { class: 'header' },
      h('span', { class: 'brand' }, T.brandHead),
      h('nav', { class: 'header-nav' },
        deep ? navLink(paths.start(), T.backToStart, 'link') : null,
        LONDON_MAP ? londonMapLink() : null,
        signOutForm())),
    main);
  window.scrollTo(0, 0);
  return main;
}

const footer = (...children) => h('div', { class: 'footer' }, children);

const setTitle = (screen) => { document.title = T.docTitle(screen); };

// §9: after a route change the new screen's h1 takes the focus, once, after the screen's final render (never on a
// re-render inside a screen). A screen with its own first field passes it: that field wins, route change or not.
function settleFocus(field) {
  const wanted = routed;
  routed = false;
  if (field) return field.focus();
  const h1 = wanted ? root.querySelector('main h1') : null;
  if (!h1) return;
  h1.tabIndex = -1;
  h1.focus({ preventScroll: true });
}

// Р7: the steps before the chart, the current one marked. Words only: no links, no arrows (the "·" comes from CSS).
function pathLine(current) {
  return h('ol', { class: 'path', 'aria-label': T.pathLabel },
    [T.hotel, T.offerings, T.pathAnswers].map((step, i) => h('li', {
      class: i === current ? 'path-step path-current' : 'path-step', 'aria-current': i === current ? 'step' : null,
    }, step)));
}

// One retry button per error. `err` (an ApiError) adds the network line: status 0 means the request never
// reached the server, so "try again" alone wouldn't tell the owner what to check. `onRetry(refocus)`: refocus is
// true when the button held the focus; the retry removes the button, so its handler puts the focus somewhere stable.
function errorBlock(text, buttonText, onRetry, err) {
  const button = h('button', { type: 'button', class: 'button button-secondary',
    onclick: () => onRetry(document.activeElement === button) }, buttonText);
  return h('div', { class: 'error-block', role: 'alert' },
    h('p', null, text),
    err?.status === 0 ? h('p', { class: 'error-detail' }, T.checkConnection) : null,
    button);
}
const focusRetry = (block) => block.querySelector('button')?.focus({ preventScroll: true });

function showLoadError(main, retry, err) {
  replace(main, errorBlock(T.couldntLoad, T.tryAgain, () => retry(), err));
}

function notFound(main) {
  replace(main,
    h('h1', null, T.hotelNotFound),
    h('p', { class: 'muted' }, T.hotelNotFoundHint),
    h('p', null, navLink(paths.start(), T.backToStart, 'link')));
  setTitle(T.hotelNotFound);
  settleFocus();
}

// Shared catch for screen loaders. Auth errors are already handled globally.
function handleLoadError(ctx, main, err, retry) {
  if (!ctx.alive() || !(err instanceof ApiError) || err.isAuth) {
    if (!(err instanceof ApiError)) console.error(err);
    return;
  }
  if (err.status === 404 && /^\/places\/\d+$/.test(err.path)) return notFound(main);
  showLoadError(main, retry, err);
}

const list = (data) => (Array.isArray(data) ? data : []);
// API records go into request paths and switches only with an integer id.
const records = (data) => list(data).filter((o) => o && Number.isInteger(o.id));
const text = (v) => (v == null ? '' : String(v));
// A notice's lines read as one text (#chart-summary): a full stop after each line but the last that has none.
const sentences = (lines) => lines.filter(Boolean)
  .map((line, i, all) => (i < all.length - 1 && !/[.!?…]$/.test(line) ? `${line}.` : line)).join(' ');
// Answers in time order (Г1): valid ids and dates only, created_at, then id, so two answers with the same time keep
// one order everywhere (the chart, the popup's strip); the latest is the last one.
const timeline = (data) => records(data).filter((p) => Number.isFinite(Date.parse(p.created_at)))
  .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id);
const llmLabel = (llm) => {
  const name = text(llm.provider).trim() ? productName(llm) : '';
  return [name, text(llm.model).trim()].filter(Boolean).join(' · ') || `${T.assistant} ${llm.id}`;
};
// The tab's content: the same text as llmLabel, in two halves that CSS keeps whole, so a tab may wrap only after the
// "·" ("Claude ·" / "claude-opus-5-5"). Review M1/UX1: on a phone step 3 shows the product only ("Claude"): the "·"
// and the model are hidden there but stay in the accessible name.
// Owner's decision of 9 Nov 2026: a black-and-white letter in a circle before each assistant's name, in our style (no
// brand logos): the product's first letter, or its first two where another of `all` starts with the same one
// ("Ch" / "Cl"). Hidden from screen readers and out of the text (the name follows).
const markName = (llm) => (text(llm.provider).trim() ? productName(llm) : '') || text(llm.model).trim() || 'AI';
const llmMark = (llm, all) => {
  const name = markName(llm);
  const first = name.charAt(0).toUpperCase();
  const clash = all.some((o) => o.id !== llm.id && markName(o).charAt(0).toUpperCase() === first);
  // Drawn by CSS from data-mark: the tab's text (copied, read, searched) stays the assistant's name alone.
  return h('span', { class: 'llm-mark', 'data-mark': clash ? first + name.charAt(1).toLowerCase() : first, 'aria-hidden': 'true' });
};
const llmTab = (llm, all = [llm]) => {
  const label = llmLabel(llm);
  const cut = label.indexOf(' · ');
  return [llmMark(llm, all), cut < 0 ? label
    : [h('span', { class: 'tab-part' }, label.slice(0, cut), h('span', { class: 'tab-dot' }, ' ·')), ' ',
      h('span', { class: 'tab-part tab-model' }, label.slice(cut + 3))]];
};
const categoryLabel = (c) => text(c.title).trim() || text(c.code).trim() || `${T.category} ${c.id}`;

// Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "website"; owner's question 10): the website marker,
// a 14px line globe (viewBox 16: a circle r 6.25, a meridian ellipse rx 2.75, the equator; a 1.25 stroke in currentColor,
// ink-3 by CSS, never the accent) drawn as inline SVG, hidden from screen readers and always paired with words.
const globe = () => svg('svg', { class: 'globe', width: 14, height: 14, viewBox: '0 0 16 16', 'aria-hidden': 'true', focusable: 'false' },
  svg('circle', { cx: 8, cy: 8, r: 6.25 }),
  svg('ellipse', { cx: 8, cy: 8, rx: 2.75, ry: 6.25 }),
  svg('line', { x1: 1.75, y1: 8, x2: 14.25, y2: 8 }));
// The globe and the host (siteHost: no scheme, no "www.", no trailing "/"), a status, never a link (decision 82):
// screen readers hear "Website: petershamhotel.co.uk". No website (null, '', a blank string, no key): nothing at all.
// GET /places already carries website_url (c:595-602), so it costs no request. Fix round B of 55-39: a comma (not a
// word) before "Website: " for readers only, so the start list's link reads "The Ned, Website: the-ned.example", not
// one name "The Ned Website".
const siteMark = (place, cls) => {
  const host = siteHost(place?.website_url);
  return host ? h('span', { class: `site-mark ${cls}` }, globe(),
    h('span', { class: 'site-host' }, h('span', { class: 'sr-only' }, ', ', T.siteMarkSay), host)) : null;
};

// ---------------------------------------------------------------- screens

// The brand on its own (no Sign out: nobody is signed in), one line of text, the button right under it.
// 55-70 (owner, 14 Dec 2026: "a nicer sign-in in our design"): one calm card on a soft page — the brand, the serif
// headline, one line, one pill button, a quiet note saying where the button goes. The password is typed on the
// backend's own /users/sign_in page (c:27-28), never here: the page stores nothing but the JWT (c:16).
function signInScreen(expired) {
  root.classList.remove('app-wide');
  root.classList.add('signin-root');
  replace(root,
    h('main', { class: 'main main-center signin' },
      h('div', { class: 'signin-card' },
        h('header', { class: 'header signin-head' }, h('span', { class: 'brand' }, T.brandHead)),
        h('h1', null, expired ? T.sessionExpired : T.notSignedIn),
        h('p', { class: 'muted' }, expired ? T.signInAgain : T.signInText),
        footer(h('a', { href: '/users/sign_in', class: 'button' }, T.signIn)),
        h('p', { class: 'signin-note' }, T.signInNote)),
      h('p', { class: 'signin-foot' }, T.signInFoot)));
  setTitle(T.signIn);
  settleFocus();
}

async function startScreen(ctx) {
  const main = shell();
  replace(main, skeleton(3));

  let places;
  try {
    ({ data: places } = await api('GET', '/places'));
  } catch (err) {
    // Right after sign-in or later, the same page and the same retry (the token check runs again).
    return handleLoadError(ctx, main, err, render);
  }
  if (!ctx.alive()) return;
  const fromSignIn = justAuthorized;
  justAuthorized = false;
  places = records(places);
  noHotels = places.length === 0;
  if (noHotels) return navigate(paths.newHotel(), { replace: true });
  // Р3: with one business, the sign-in link opens its answers. Only right after /authorized: "Back to start" and
  // later visits show the list, so there is no loop.
  if (fromSignIn && places.length === 1) {
    handedPlaces = places;
    return navigate(paths.analytics({ place: places[0].id }), { replace: true });
  }

  replace(main,
    pathLine(0),
    h('h1', null, T.yourHotels),
    h('p', { class: 'muted' }, T.chooseHotel),
    h('ul', { class: 'list' },
      places.map((place) => h('li', null,
        h('a', { href: paths.analytics({ place: place.id }), 'data-nav': true, class: 'row' },
          // Build 55-39 P4 (owner's question 10): the website marker after the name (on a phone on its own line).
          h('span', { class: 'row-name' }, h('span', { class: 'row-title' }, place.title), siteMark(place, 'row-site')),
          h('span', { class: 'row-arrow', 'aria-hidden': 'true' }, '→'))))),
    // Secondary: the screen's task is choosing a business, so the rows lead and this is the other way on.
    footer(navLink(paths.newHotel(), T.addAnotherHotel, 'button button-secondary')));
  setTitle(T.yourHotels);
  settleFocus();
}

// New place: GET /categories, then POST /places {title, category_id, notes} (contract 1.2.0), plus website_url
// when one is typed (c:293, since contract 1.5.0; owner's decision 82 of 11 Nov 2026).
async function newHotelScreen(ctx) {
  const main = shell({ deep: !noHotels });
  replace(main, skeleton(1, 'skeleton-title'), skeleton(4), footer(h('button', { class: 'button', disabled: true }, T.continue)));

  let data;
  try {
    ({ data } = await api('GET', '/categories.json'));
  } catch (err) {
    return handleLoadError(ctx, main, err, render);
  }
  if (!ctx.alive()) return;
  // The id is sent as category_id: safe integers only, the first of duplicate ids wins. API order is kept.
  const seen = new Set();
  const categories = records(data).filter((c) => Number.isSafeInteger(c.id) && !seen.has(c.id) && seen.add(c.id));
  if (!categories.length) return replace(main, errorBlock(T.noCategories, T.tryAgain, () => render()));

  const single = categories.length === 1;
  let selected = single ? categories[0].id : null;
  let busy = false;
  let refocus = false; // the failed POST's Try again held the focus: a new failure gives it to the new Try again

  const input = h('input', {
    type: 'text', id: 'hotel-title', name: 'title', class: 'input',
    placeholder: single ? T.namePlaceholder(categoryLabel(categories[0])) : null, autocomplete: 'off',
    'aria-describedby': 'hotel-error hotel-hint',
  });
  const error = h('div', { id: 'hotel-error', class: 'field-error', role: 'alert' });
  const categoryError = h('div', { id: 'category-error', class: 'field-error', role: 'alert' });
  // Owner's decision 82 (11 Nov 2026): the website, optional (Continue still needs the name and the category only).
  // Sent only when something is typed; "hyatt.com" goes as "https://hyatt.com", shown so in the field first;
  // anything that is not an http(s) address is refused under the field and nothing is sent (websiteInput).
  // Build 55-39 P4 (function "website"): the placeholder, and the hint under the field (13/18 ink-2); no icon inside it.
  const site = h('input', {
    type: 'url', id: 'place-website', name: 'website_url', class: 'input', autocomplete: 'url', spellcheck: 'false',
    placeholder: T.websitePlaceholder, 'aria-describedby': 'website-error website-hint',
  });
  const siteError = h('div', { id: 'website-error', class: 'field-error', role: 'alert' });
  // Fix round A of 55-39 (function "website": "Invalid: … with a 1px #A3161A border"): aria-invalid (styles.css draws
  // the red border) while the error line says the address is invalid (the page's check or the backend's 422).
  const siteInvalid = (on) => (on ? site.setAttribute('aria-invalid', 'true') : site.removeAttribute('aria-invalid'));
  site.addEventListener('input', () => { siteError.textContent = ''; siteInvalid(false); });
  const button = h('button', { type: 'submit', class: 'button', disabled: true }, T.continue);
  const sync = () => { button.disabled = busy || selected == null || input.value.trim() === ''; };
  input.addEventListener('input', () => { error.textContent = ''; sync(); });

  const radios = categories.map((c) => {
    const label = categoryLabel(c);
    return h('input', {
      type: 'radio', class: 'check', name: 'category_id', id: `category-${c.id}`, value: String(c.id),
      checked: c.id === selected,
      onchange: () => {
        selected = c.id;
        categoryError.textContent = '';
        input.placeholder = T.namePlaceholder(label);
        sync();
      },
    });
  });
  const group = h('fieldset', { class: 'group', id: 'category-group', 'aria-describedby': 'category-error' },
    h('legend', null, T.category),
    categories.map((c, i) => h('label', { for: `category-${c.id}`, class: 'check-row' },
      h('span', { class: 'check-title' }, categoryLabel(c)), radios[i])));

  const setBusy = (value) => {
    busy = value;
    input.disabled = value;
    site.disabled = value;
    group.disabled = value;
    button.textContent = value ? T.creating : T.continue;
    sync();
  };

  // 422: the Rails hash goes field by field (bare messages, so the field name is put in front); the staging
  // list shape holds full messages, each routed by subject: "categor" under the categories, "website" or "url" under
  // the website (decision 82: website_url, c:293), the rest under the name.
  const showInvalid = (err) => {
    const onCategory = [], onName = [], onSite = [];
    const errors = err.body?.errors;
    if (Array.isArray(errors)) {
      for (const m of errors) {
        if (typeof m === 'string' && m.trim()) (/categor/i.test(m) ? onCategory : /website|url/i.test(m) ? onSite : onName).push(m.trim());
      }
    } else {
      const c = fieldError(err, 'category_id') || fieldError(err, 'category');
      const n = fieldError(err, 'title');
      const w = fieldError(err, 'website_url');
      if (c) onCategory.push(`${T.category} ${c}`);
      if (n) onName.push(`${T.nameLabel} ${n}`);
      if (w) onSite.push(`${T.website} ${w}`);
    }
    // Review C-2: a message on another key ("base", "user"…) or a bare {"error": "…"} is shown as the server put it;
    // the general words only when the body has nothing readable.
    if (!onCategory.length && !onName.length && !onSite.length) onName.push(anyError(err) || T.checkField);
    const join = (msgs) => (msgs.length > 1 ? msgs.map((m) => m.replace(/\.$/, '')).join('. ') : msgs[0] || '');
    categoryError.textContent = join(onCategory);
    error.textContent = join(onName);
    siteError.textContent = join(onSite);
    siteInvalid(onSite.length > 0);
    if (onCategory.length) (radios.find((r) => r.checked) || radios[0]).focus();
    else if (onName.length) input.focus();
    else site.focus();
  };

  const form = h('form', { class: 'form', novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    const title = input.value.trim();
    if (!title || selected == null || busy) return;
    error.textContent = '';
    categoryError.textContent = '';
    siteError.textContent = '';
    siteInvalid(false);
    const website = websiteInput(site.value);
    if (website == null) {
      siteError.textContent = T.websiteInvalid;
      siteInvalid(true);
      return site.focus();
    }
    if (website !== site.value) site.value = website; // the field shows what is sent, before it is sent
    setBusy(true);
    try {
      // c:289-293: website_url only when typed (an empty field sends no key, as before 1.5.0).
      const body = { title, category_id: selected, notes: '', ...(website ? { website_url: website } : {}) };
      const { data: place } = await api('POST', '/places', { place: body });
      noHotels = false;
      if (ctx.alive()) navigate(paths.offers(place.id));
    } catch (err) {
      if (!ctx.alive() || err.isAuth) return;
      setBusy(false);
      const focusAgain = refocus;
      refocus = false;
      if (err.status === 422) return showInvalid(err);
      // Not a load: the business wasn't created. One retry, the same POST with the same body.
      const block = errorBlock(T.couldntCreate, T.tryAgain, (had) => { refocus = had; form.requestSubmit(); }, err);
      replace(error, block);
      if (focusAgain) focusRetry(block);
    }
  } },
  pathLine(0),
  h('h1', null, T.whatChecking),
  group,
  categoryError,
  h('label', { for: 'hotel-title', class: 'field-label' }, T.nameLabel),
  input,
  error,
  h('p', { id: 'hotel-hint', class: 'muted' }, T.placeHint),
  h('label', { for: 'place-website', class: 'field-label' }, T.websiteOptional),
  site,
  siteError,
  h('p', { id: 'website-hint', class: 'field-hint website-hint' }, T.websiteHint),
  footer(button));

  replace(main, form);
  setTitle(T.newHotel);
  // With a choice to make, no autofocus: a phone keyboard would cover the categories (the h1 takes it instead).
  settleFocus(single ? input : null);
}

// The business's offerings: free titles (contract 1.2.0: offering = title + place_id), saved one request
// at a time on "Save and continue": POST new, PATCH renamed, DELETE unticked. Then the analytics page opens.
// Contract 1.5.0, owner's decision 82 (11 Nov 2026): the business's website under its name, saved on its own.
async function offersScreen(ctx, placeId) {
  const main = shell({ deep: true });
  replace(main, skeleton(1, 'skeleton-title'), skeleton(4), footer(h('button', { class: 'button', disabled: true }, T.save)));

  let place, offerings;
  const both = Promise.all([
    api('GET', `/places/${placeId}`),
    api('GET', '/offerings'),
  ]);
  // tz-1.3.0 §A.4: the suggestions' failure never stops the screen (it is shown in their section). 11 Nov 2026: they are
  // asked for this business (?place_id=, required) once GET /places/:id has shown it is one of the user's: an id
  // typed into the address is never sent to them (another company's id is refused as unauthorised, which signs out).
  const suggested = both.then(() => api('GET', suggestedPath(placeId))).then((r) => ({ data: r.data }), (err) => ({ err }));
  // Build 55-41, step 3 (contract 1.6.0: GET /points, c:231, no params shown, rows as c:556-590; judgement call 55-41):
  // ONE GET /points per opening of the screen, sent once GET /places/:id has shown the business is the user's (as the
  // suggestions' read). Its points whose place_id is this business (c:107) are its map points, drawn under the
  // website when the read comes (below); the screen never waits for it (no skeleton, nothing held), and a failure, or no
  // point of this business, shows nothing (401 / 403 sign out in api.js, as everywhere). Never on hover or focus. GET
  // /districts and GET /point_categories (c:202, c:229) are not called: each point embeds its district and category
  // (c:563-587) and the page has nothing to choose from them (open backend question: what the page should use them for).
  const pointsRead = both.then(() => api('GET', pointListPath()).then((r) => r.data, (err) => {
    if (!(err instanceof ApiError)) console.error(err);
    return null;
  }), () => null);
  try {
    [place, offerings] = (await both).map((r) => r.data);
  } catch (err) {
    return handleLoadError(ctx, main, err, render);
  }
  if (!ctx.alive()) return;
  // GET /offerings returns the company's offerings (no filter in the contract): keep this business's only.
  const ofPlace = (data) => list(data).filter((o) => o.place_id === placeId && Number.isInteger(o.id));

  // One record per option: `id`/`savedTitle` are the server copy, `title`/`ticked` what the screen shows.
  const items = ofPlace(offerings).map((o) => ({ id: o.id, savedTitle: o.title, title: o.title, ticked: true }));
  const hadSaved = items.length > 0; // "Back to answers" only when there is a chart to go back to
  let busy = false;
  let pending = false; // a save failed: the next press resumes it (even with nothing ticked: removes may be left)
  let unknown = null; // the step whose failure left the server unread (the re-read failed too): read it before resuming
  let failed = false; // a save failed on this visit: unsaved rows say so (Р6)
  let editing = null; // { item, input, error } while an option is being renamed
  // tz-1.3.0 §A.4: "Suggested from AI answers" (set up below): its POST and the GET after it hold Save, and Save holds
  // its Add buttons; one write at a time on the screen.
  const adds = newAdds();
  let suggest = null;
  let suggestReading = false;
  // Review F4: titles a suggestion's Add created whose record the screen hasn't seen (no record in the reply and the
  // GET /offerings after it failed): taken until a GET /offerings is reconciled, so no second POST makes a twin.
  const unreadAdds = new Set();
  const suggestBusy = () => suggestReading || [...adds.map.values()].includes('adding');
  // Owner's decision 82: the website's PATCH and the GET after it (set up below) are one more write of the screen.
  let siteBusy = false;
  let paintSite = () => {};

  // Р6: after a failed save the server list updates only the server copy (ids, saved titles); the ticks and the
  // titles stay as the owner left them. Match by id, then options without one by their exact title; records not on
  // screen (added elsewhere) join as saved and ticked.
  const reconcile = (data) => {
    unreadAdds.clear();
    const rest = [...ofPlace(data)];
    for (const item of items) {
      if (item.id == null) continue;
      const o = rest.find((x) => x.id === item.id);
      if (o) {
        rest.splice(rest.indexOf(o), 1);
        // Renamed elsewhere meanwhile and not here: show the server's title, so Save doesn't PATCH it back.
        if (item.title === item.savedTitle) item.title = o.title;
        item.savedTitle = o.title;
      } else {
        Object.assign(item, { id: null, savedTitle: null });
      }
    }
    for (const item of items) {
      if (item.id != null) continue;
      const o = rest.find((x) => x.title === item.title);
      if (!o) continue;
      rest.splice(rest.indexOf(o), 1);
      Object.assign(item, { id: o.id, savedTitle: o.title });
    }
    for (const o of rest) items.push({ id: o.id, savedTitle: o.title, title: o.title, ticked: true });
  };
  // What the next save would still have to send for this row.
  const unsaved = (item) => (item.ticked && item.id == null) || (!item.ticked && item.id != null)
    || (item.id != null && item.title !== item.savedTitle);

  // Renames and adds go first, removes last: if a write fails, nothing the owner kept has been deleted yet.
  const plan = () => {
    const writes = [], removes = [];
    for (const item of items) {
      const onServer = item.id != null;
      if (item.ticked && !onServer) writes.push({ kind: 'add', item, title: item.title });
      else if (!item.ticked && onServer) removes.push({ kind: 'remove', item });
      else if (onServer && item.title !== item.savedTitle) writes.push({ kind: 'rename', item, title: item.title });
    }
    return [...writes, ...removes];
  };

  // Each step checks the record first, so a step already applied (seen on re-read) is skipped.
  const applyStep = async (step) => {
    const { item } = step;
    if (step.kind === 'add') {
      if (item.id != null) return;
      const { data } = await api('POST', '/offerings', { offering: { title: step.title, place_id: placeId } });
      Object.assign(item, { id: Number.isInteger(data?.id) ? data.id : null, savedTitle: step.title, ticked: true });
    } else if (step.kind === 'remove') {
      // Already gone (e.g. removed in another tab) counts as done.
      if (item.id != null) await api('DELETE', `/offerings/${item.id}`).catch((err) => { if (err.status !== 404) throw err; });
      Object.assign(item, { id: null, savedTitle: null, ticked: false });
    } else if (step.kind === 'rename') {
      // Gone from the server since (seen on re-read): created under the new title, the tick is kept.
      if (item.id == null) return applyStep({ kind: 'add', item, title: step.title });
      if (item.savedTitle === step.title) return;
      try {
        await api('PATCH', `/offerings/${item.id}`, { offering: { title: step.title, place_id: placeId } });
        Object.assign(item, { savedTitle: step.title, title: step.title, ticked: true });
      } catch (err) {
        if (err.status !== 404) throw err;
        // Removed elsewhere meanwhile: create it under the new title.
        Object.assign(item, { id: null, savedTitle: null });
        await applyStep({ kind: 'add', item, title: step.title });
      }
    }
  };

  const rows = []; // { item, box, edit, mark }
  const counter = h('p', { class: 'counter', 'aria-live': 'polite' });
  const hint = h('p', { class: 'field-hint' });
  const error = h('div', { class: 'field-error', role: 'alert' });
  const button = h('button', { type: 'button', class: 'button' }, T.save);
  const itemRows = h('div', { class: 'own-list' });
  const addInput = h('input', { type: 'text', id: 'add-own', class: 'input input-inline', placeholder: T.ownPlaceholder,
    autocomplete: 'off' });
  const addButton = h('button', { type: 'submit', class: 'button button-secondary button-inline' }, T.add);
  // A title typed in Add that is already on screen: said under the field until the next keystroke.
  const addError = h('p', { id: 'add-error', class: 'field-error', role: 'alert' });

  const selected = () => items.filter((item) => item.ticked).length;
  // Review F-NFD: one Unicode form, so "café" typed either way is one title.
  const same = (a, b) => a.normalize('NFC').trim().toLowerCase() === b.normalize('NFC').trim().toLowerCase();
  // Review F-D1: a suggestion's title whose POST (or the GET /offerings after a reply without the record) is on its
  // way is taken too: typed into "Add your own" or given by Rename meanwhile, it would become a second offering.
  // Review F4: so is one created whose record is still unread (that GET failed), until a GET /offerings is reconciled.
  const pendingTitle = (t) => {
    const key = `${placeId} ${titleKey(t)}`;
    const st = adds.map.get(key);
    return st === 'adding' || (st === 'added' && (suggestReading || unreadAdds.has(key)));
  };
  const sync = () => {
    const count = selected();
    const typed = addInput.value.trim() !== ''; // applied on Save, like Add
    // Nothing to tick yet: no "0 selected" (the hint under the button already says "Add at least one").
    counter.textContent = items.length ? T.selected(count, failed ? items.filter(unsaved).length : 0) : '';
    hint.textContent = count === 0 && !pending && !typed ? (items.length ? T.pickAtLeastOne : T.addAtLeastOne) : '';
    if (!busy) button.disabled = (count === 0 && !pending && !typed) || suggestBusy() || siteBusy;
    rows.forEach(({ item, box, edit, mark, title }) => {
      box.checked = item.ticked;
      box.disabled = busy;
      edit.disabled = busy;
      // Live while a retry runs: each saved step drops its row's mark.
      if (failed && unsaved(item)) { if (!mark.isConnected) title.after(mark); } else mark.remove();
    });
    addInput.disabled = busy;
    addButton.disabled = busy || addInput.value.trim() === '';
    suggest?.paint();
    paintSite();
  };
  // Any change on screen drops the failed-save resume (the "Tick at least one" rule applies again).
  const changed = () => {
    pending = false;
    error.textContent = '';
  };

  let n = 0;
  const checkRow = (item) => {
    const id = `option-${n++}`;
    const box = h('input', { type: 'checkbox', id, class: 'check',
      onchange: () => { item.ticked = box.checked; changed(); sync(); } });
    const edit = h('button', { type: 'button', class: 'link row-action', 'aria-label': T.renameLabel(item.title), onclick: (e) => {
      e.preventDefault();
      if (busy || !commitEdit()) return editing?.input.focus();
      editing = { item, input: null, error: null };
      renderItems();
    } }, T.rename);
    // Р6: the mark is a second line under the title, so it belongs to the option, not to "Rename" next to it.
    const title = h('span', { class: 'check-title' }, item.title);
    const mark = h('span', { class: 'not-saved' }, T.notSaved);
    rows.push({ item, box, edit, mark, title });
    return h('label', { for: id, class: 'check-row' }, h('span', { class: 'check-text' }, title), edit, box);
  };

  // Rename keeps titles unique on screen; a taken title keeps the field open and says so under it.
  const commitEdit = () => {
    if (!editing?.input) { editing = null; return true; }
    const { item, input } = editing;
    const to = input.value.trim();
    if (to && to !== item.title) {
      if (items.some((o) => o !== item && same(o.title, to)) || (!same(item.title, to) && pendingTitle(to))) {
        editing.error.textContent = T.nameTaken(to);
        input.setAttribute('aria-describedby', 'rename-error');
        return false;
      }
      item.title = to;
      changed();
    }
    editing = null;
    return true;
  };
  // Review 55-61: Done and Esc remove the field; the focus goes back to that option's Rename, not to the page.
  const renameDone = (item) => {
    if (document.activeElement && document.activeElement !== document.body && document.activeElement.isConnected) return;
    rows.find((r) => r.item === item)?.edit.focus({ preventScroll: true });
  };
  const renameForm = (item) => {
    // Review C3 F2: an open rename is the same form across redraws (a suggestion's Add redraws the list): what was
    // typed stays, and the focus is not taken from where it is.
    if (editing.form) return editing.form;
    const renameError = h('p', { id: 'rename-error', class: 'field-error', role: 'alert' });
    const input = h('input', { type: 'text', class: 'input input-inline', value: item.title, autocomplete: 'off', 'aria-label': T.rename,
      oninput: () => { renameError.textContent = ''; input.removeAttribute('aria-describedby'); },
      onkeydown: (e) => {
        if (e.key !== 'Escape') return;
        e.preventDefault();
        editing = null;
        renderItems();
        renameDone(item);
      } });
    Object.assign(editing, { input, error: renameError });
    queueMicrotask(() => { input.focus(); input.select(); });
    // The message goes under the field, inside the form: one element per option in the list.
    editing.form = h('form', { class: 'own-form own-rename', novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      if (commitEdit()) { renderItems(); renameDone(item); } else input.focus();
    } }, input, h('button', { type: 'submit', class: 'button button-secondary button-inline' }, T.done), renameError);
    return editing.form;
  };

  const renderItems = () => {
    // Review C3 F2: a field of the open rename that had the focus gets it back, with its selection (moving it blurs it).
    const ae = document.activeElement;
    const range = ae && ae === editing?.input ? [ae.selectionStart, ae.selectionEnd, ae.selectionDirection] : null;
    // Review F-F2: so does any other control of the list (the rename's Done, a row's tick or Rename): the same control
    // of the same option, drawn anew.
    const inForm = ae && editing?.form?.contains(ae) ? ae : null;
    const was = ae && !inForm ? rows.find((r) => r.box === ae || r.edit === ae) : null;
    const part = was ? (was.box === ae ? 'box' : 'edit') : null;
    rows.length = 0;
    replace(itemRows, items.map((item) => (editing?.item === item ? renameForm(item) : checkRow(item))));
    if (range && ae.isConnected && document.activeElement !== ae) {
      ae.focus({ preventScroll: true });
      ae.setSelectionRange(...range);
    } else if (inForm && inForm.isConnected && document.activeElement !== inForm) {
      inForm.focus({ preventScroll: true });
    } else if (was && !ae.isConnected) {
      rows.find((r) => r.item === was.item)?.[part].focus({ preventScroll: true });
    }
    sync();
    // §A.4: a title on screen (saved or typed, ticked or not) hides its suggestion, unless it reads Adding… / Added.
    suggest?.draw();
  };

  // A title already on screen just gets ticked (and the owner is told); otherwise it becomes a new option.
  const addTyped = () => {
    const title = addInput.value.trim();
    if (!title) return;
    const existing = items.find((item) => same(item.title, title));
    if (existing) {
      existing.ticked = true;
      addError.textContent = T.nameTaken(existing.title);
      addInput.setAttribute('aria-describedby', 'add-error');
    } else if (pendingTitle(title)) {
      // Review F-D1: the suggestion's Add is creating it; its row comes (ticked) with the reply.
      addError.textContent = T.nameTaken(title);
      addInput.setAttribute('aria-describedby', 'add-error');
    } else {
      items.push({ id: null, savedTitle: null, title, ticked: true });
    }
    addInput.value = '';
    changed();
  };
  addInput.addEventListener('input', () => {
    addError.textContent = '';
    addInput.removeAttribute('aria-describedby');
    sync();
  });
  const addForm = h('form', { class: 'own-form', novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (busy) return;
    if (!commitEdit()) return editing.input.focus();
    addTyped();
    renderItems();
  } }, addInput, addButton);

  button.addEventListener('click', async () => {
    if (busy || suggestBusy() || siteBusy) return;
    // Text typed but not confirmed with Add or Done still counts.
    if (!commitEdit()) return editing.input.focus();
    addTyped();
    renderItems();
    if (selected() === 0 && !pending) return;
    busy = true;
    error.textContent = '';
    button.disabled = true;

    // Re-reads GET /offerings for the server copy only (Р6): ticks and titles stay. Throws only what it couldn't read.
    const reread = async () => {
      const { data } = await api('GET', '/offerings');
      if (!ctx.alive()) return;
      reconcile(data);
      unknown = null;
    };
    const showFailure = (err, step) => {
      busy = false;
      failed = true;
      button.textContent = T.save;
      renderItems();
      // Review C-2: the title's message, else the first readable one of any key, else the general words.
      if (err.status === 422) error.textContent = fieldError(err, 'title') || anyError(err) || T.checkField;
      else {
        replace(error, step.kind === 'remove' ? T.couldntRemove(step.item.title) : T.couldntSave(step.title),
          err.status === 0 ? h('span', { class: 'error-detail' }, T.checkConnection) : null);
      }
    };

    // The last failure left the server unread: a POST that reached it before the error must not be sent again, so
    // the server copy is read first. Not read again → nothing is sent, the same failure is shown.
    if (unknown) {
      try {
        await reread();
      } catch (err) {
        if (!ctx.alive() || err.isAuth) return;
        pending = true;
        return showFailure(err, unknown);
      }
      if (!ctx.alive()) return;
    }

    // The screen is diffed every time, a resume too: after the re-read, plan() holds exactly the rows marked
    // "Not saved yet" (each step also checks the server copy, so nothing applied is sent twice).
    const steps = plan();
    pending = false;

    for (let i = 0; i < steps.length; i++) {
      // Stop writing once the user has left: a reopened screen would diff against stale data.
      if (!ctx.alive()) return;
      button.textContent = T.saving(i + 1, steps.length);
      sync();
      try {
        await applyStep(steps[i]);
      } catch (err) {
        if (!ctx.alive() || err.isAuth) return;
        // A 422 will fail the same way again, so only other errors are resumed.
        pending = err.status !== 422;
        // Re-read offerings for the server copy only: what was applied before the failure is not sent twice.
        try {
          await reread();
        } catch (reErr) {
          if (reErr.isAuth) return;
          unknown = steps[i];
        }
        if (!ctx.alive()) return;
        return showFailure(err, steps[i]);
      }
    }

    if (!ctx.alive()) return;
    navigate(paths.analytics({ place: placeId }));
  });

  // §A.3–§A.4: between "Add your own" and the footer; no section at all when there is nothing to suggest. Add sends its
  // POST at once (not with Save); the new offering joins the list ticked, so Save never sends it again.
  const suggestSlot = h('div', { class: 'suggest-slot' });
  suggest = suggestBlock({
    slot: suggestSlot, place: { id: placeId, title: place?.title }, adds, limit: 6, ids: 'suggest',
    alive: () => ctx.alive(), pageAlive: () => ctx.alive(),
    titles: () => items.flatMap((item) => [item.title, item.savedTitle]).filter((t) => t != null),
    blocked: () => busy || siteBusy, onBusy: () => sync(),
    onAdded: async (created, title, say) => {
      if (created && Number.isInteger(created.id) && created.place_id === placeId) {
        // Review F-D1: a row without an id under the same title (any case) is this offering: it takes the record
        // instead of a second row (as reconcile() matches one).
        if (!items.some((item) => item.id === created.id)) {
          const twin = items.find((item) => item.id == null && same(item.title, title));
          if (twin) Object.assign(twin, { id: created.id, savedTitle: title, title, ticked: true });
          else items.push({ id: created.id, savedTitle: title, title, ticked: true });
        }
        renderItems();
        return say(T.suggestAddedHere(title));
      }
      // No record in the reply: the list is read again (Р6 reconcile). Not read: no row (Save would send it twice).
      suggestReading = true;
      sync();
      try {
        const { data } = await api('GET', '/offerings');
        if (!ctx.alive()) return;
        suggestReading = false;
        reconcile(data);
        renderItems();
        say(T.suggestAddedHere(title));
      } catch (err) {
        if (err?.isAuth || !ctx.alive()) return;
        if (!(err instanceof ApiError)) console.error(err);
        suggestReading = false;
        unreadAdds.add(`${placeId} ${titleKey(title)}`);
        sync();
        say(T.suggestAddedLater(title));
      }
    },
  });

  // Owner's decision 82 (11 Nov 2026): the website, a quiet line under the business's name: "Website: <as the server
  // gave it> · Change" or "Add your website" (plain text, never a link). Change opens a field with Save, which sends ONE
  // PATCH /places/:id {"place": {"website_url": …}} as websiteInput makes it (c:293): only website_url, never the
  // title, the category or notes (owner's decision of 11 Nov 2026, evening, on the backend's answer 97: "можно передать
  // только website_url"), so a rename made elsewhere is never written back. PATCH has no reply sample (c:238), so the
  // place is read again and the line shows what that read says. One write at a time on the screen: Save waits while
  // "Save and continue" or a suggestion's Add (and its GET) runs, and holds both while its own PATCH and GET run. No
  // Remove: an empty field has no Save.
  const siteOf = (p) => (typeof p?.website_url === 'string' && p.website_url.trim() ? p.website_url : '');
  const siteSlot = h('div', { class: 'site-slot' }); // the line, or the open field
  const siteStatus = h('p', { class: 'site-status', role: 'status' });
  let siteForm = null; // { form, input, error, save, cancel } while the field is open
  let siteChange = null; // the line's Change / Add your website
  const drawSite = () => {
    if (siteForm) {
      if (siteSlot.firstChild !== siteForm.form) replace(siteSlot, siteForm.form);
      return;
    }
    const url = siteOf(place);
    siteChange = h('button', {
      type: 'button', class: 'link site-change', 'aria-label': url ? T.websiteChangeLabel : null, onclick: () => openSite(),
    }, url ? T.websiteChange : T.websiteAdd);
    // Build 55-39 P4 (owner's question 10): the globe in front of "Website: … · Change" (none for "Add your website").
    replace(siteSlot, h('p', { class: 'site-line' },
      url ? h('span', { class: 'site-url' }, globe(), T.websiteLine(url)) : null,
      url ? h('span', { class: 'site-dot', 'aria-hidden': 'true' }, ' · ') : null, siteChange));
    paintSite();
  };
  paintSite = () => {
    if (siteChange) siteChange.disabled = busy;
    if (!siteForm) return;
    const { input, save, cancel } = siteForm;
    // aria-disabled while waiting, never disabled: the focus stays where it is (as the questions editor's Save).
    const wait = (b, on) => { if (on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
    input.readOnly = siteBusy || busy;
    save.disabled = !siteBusy && input.value.trim() === '';
    wait(save, siteBusy || busy || suggestBusy());
    // Review of P10: neither closes the field while "Save and continue" writes either (Change is disabled then, so
    // the focus would drop to the page).
    wait(cancel, siteBusy || busy);
    save.textContent = siteBusy ? T.websiteSaving : T.websiteSave;
  };
  const closeSite = () => {
    siteForm = null;
    drawSite();
    siteChange?.focus({ preventScroll: true });
  };
  const openSite = () => {
    if (busy || siteBusy || siteForm) return;
    siteStatus.textContent = '';
    const error = h('p', { id: 'site-error', class: 'field-error', role: 'alert' });
    const input = h('input', {
      type: 'url', id: 'site-input', class: 'input input-inline', value: siteOf(place), autocomplete: 'url', spellcheck: 'false',
      'aria-label': T.website,
      oninput: () => { error.textContent = ''; input.removeAttribute('aria-describedby'); input.removeAttribute('aria-invalid'); paintSite(); },
      onkeydown: (e) => {
        if (e.key !== 'Escape' || siteBusy || busy) return;
        e.preventDefault();
        closeSite();
      },
    });
    const save = h('button', { type: 'submit', class: 'button button-secondary button-inline site-save' }, T.websiteSave);
    const cancel = h('button', { type: 'button', class: 'link site-cancel', onclick: () => { if (!siteBusy && !busy) closeSite(); } }, T.cancel);
    const form = h('form', { class: 'site-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); saveSite(); } },
      input, error, h('div', { class: 'site-actions' }, save, cancel));
    siteForm = { form, input, error, save, cancel };
    drawSite();
    paintSite();
    input.focus({ preventScroll: true });
    input.select();
  };
  const siteRefused = (err) => {
    // The list shape's full message about the website, else its first; the hash's website_url message with the
    // field's name in front; else any readable message (review C-2); the general words only for a body with none.
    const errors = err.body?.errors;
    const msgs = Array.isArray(errors) ? errors.filter((m) => typeof m === 'string' && m.trim()).map((m) => m.trim()) : [];
    if (msgs.length) return msgs.find((m) => /website|url/i.test(m)) || msgs[0];
    const w = Array.isArray(errors) ? null : fieldError(err, 'website_url');
    return (w ? `${T.website} ${w}` : anyError(err)) || T.checkField;
  };
  // Review of P10: after its PATCH (and GET) the save moves the focus only when it is still in the website's field or
  // lost to the page, as the questions editor does; moved on meanwhile ("Add your own"), it stays there and the status
  // or error line says how the save ended.
  const siteHadFocus = () => {
    const ae = document.activeElement;
    return !ae || ae === document.body || siteSlot.contains(ae);
  };
  const saveSite = async () => {
    if (!siteForm || siteBusy || busy || suggestBusy()) return;
    const { input, error } = siteForm;
    const value = websiteInput(input.value);
    if (value === '') return; // no Remove (decision 82): an empty field sends nothing
    // Fix round A of 55-39 (function "website"): an invalid address (the page's check or the backend's 422) also sets
    // aria-invalid, which styles.css draws as the red border; a save that failed otherwise (500, no connection) is no
    // invalid field.
    if (value == null) {
      error.textContent = T.websiteInvalid;
      input.setAttribute('aria-describedby', 'site-error');
      input.setAttribute('aria-invalid', 'true');
      return input.focus({ preventScroll: true });
    }
    if (value !== input.value) input.value = value; // the field shows what is sent, before it is sent
    if (value === siteOf(place)) return closeSite(); // nothing changed: no request
    siteBusy = true;
    error.textContent = '';
    input.removeAttribute('aria-describedby');
    input.removeAttribute('aria-invalid');
    sync();
    try {
      await api('PATCH', `/places/${placeId}`, { place: { website_url: value } });
    } catch (err) {
      if (!ctx.alive() || err.isAuth) return;
      if (!(err instanceof ApiError)) console.error(err);
      siteBusy = false;
      sync();
      // The field stays open with what was typed: Save sends the same PATCH again.
      if (err.status === 422) error.textContent = siteRefused(err);
      else replace(error, T.websiteCouldntSave, err.status === 0 ? h('span', { class: 'error-detail' }, T.checkConnection) : null);
      input.setAttribute('aria-describedby', 'site-error');
      if (err.status === 422) input.setAttribute('aria-invalid', 'true');
      if (err.status === 422 && siteHadFocus()) input.focus({ preventScroll: true });
      return;
    }
    if (!ctx.alive()) return;
    let read = null;
    try {
      ({ data: read } = await api('GET', `/places/${placeId}`));
    } catch (err) {
      if (!ctx.alive() || err.isAuth) return;
      if (!(err instanceof ApiError)) console.error(err);
    }
    if (!ctx.alive()) return;
    // The read is the screen's copy from now on. Not read, or read without a website_url key (GET /places/:id has no
    // sample, only the list's has the key, c:601; review of P10: never "Add your website" beside "Website saved."): the
    // PATCH was accepted, so the line shows the value sent.
    const fresh = read && typeof read === 'object' && read.id === placeId && Object.hasOwn(read, 'website_url');
    place = fresh ? read : { ...place, website_url: value };
    const had = siteHadFocus(); // before the field is taken away
    siteBusy = false;
    siteForm = null;
    drawSite();
    siteStatus.textContent = T.websiteSaved;
    sync();
    if (had) siteChange?.focus({ preventScroll: true });
  };
  drawSite();

  // Build 55-41, step 3 (judgement call 55-41): the business's map points (placePoints of GET /points, normally one)
  // under the website, beside its box, not in it (the website line stays plain text with no link, decision 82): each a
  // read-only line "Map point: The Ned" with "Map ↗" (pointLink: Google Maps for its lat,lng in a new tab). Filled when
  // the read comes; empty (no room taken) until then, after a failure, or with no point.
  const pointSlot = h('div', { class: 'point-slot' });
  pointsRead.then((data) => {
    if (!ctx.alive()) return;
    replace(pointSlot, placePoints(data, placeId).map((p) => h('p', { class: 'point-line' },
      h('span', { class: 'point-words' }, T.mapPoint(p.title.replace(/\s+/g, ' ').trim())), ' ', pointLink(p))));
  });

  replace(main,
    pathLine(1),
    h('h1', null, place.title),
    h('div', { class: 'site' }, siteSlot, siteStatus),
    pointSlot,
    h('p', { class: 'muted' }, items.length ? T.offerHint : T.offerHintEmpty),
    h('fieldset', { class: 'group group-plain', 'aria-label': T.whatOffer }, itemRows,
      h('label', { for: 'add-own', class: 'field-label own-label' }, T.addOption), addForm, addError),
    suggestSlot,
    footer(h('div', { class: 'actions' }, counter,
      h('div', { class: 'actions-row' }, button,
        // Back to the chart without saving: nothing is sent, unsaved changes are dropped (as with "Back to start").
        hadSaved ? navLink(paths.analytics({ place: placeId }), T.backToAnswers, 'link') : null),
      hint, error)));
  // The request on its way is the block's first (before renderItems' draw, which would ask for the business itself).
  suggest.load(suggested);
  renderItems();
  setTitle(T.offersTitle(text(place.title)));
  // A new business has nothing to tick: the owner starts by typing.
  settleFocus(items.length ? null : addInput);
}

// ---------------------------------------------------------------- suggested from AI answers (tz-1.3.0 §A)

// The page's adds: `${place.id} ${titleKey(title)}` → 'adding' | 'added', for the whole page (the offers screen, or
// the analytics page's card). One POST at a time for the page. `repaint` repaints the block on screen.
// "From your website" (behind WEB_OFFERINGS) shares the analytics page's map with the card (the design spec's function
// "webOfferings": one Add map, so a title is never added twice): `views` holds each block's paint, and a block that
// changes the map paints the others (their Adds aria-disabled while one is on its way).
const newAdds = () => ({ map: new Map(), repaint: () => {}, views: new Set() });

// Review C-2: the server's words for a refused Add (a 422): the title's message (with "Title" in front when it came in a
// Rails hash), else the first message of any other key, else a bare {"error"}; null when the body has nothing readable.
const refusedWords = (err) => {
  const msg = fieldError(err, 'title');
  return msg ? (Array.isArray(err.body?.errors) ? msg : `${T.suggestTitleField} ${msg}`) : anyError(err);
};

// An Add and its failure line, the same in the suggestions and "From your website" (WCAG 2.5.3 Label in Name, 4.1.3
// Status Messages). Waiting or done (`plain`) or failed, the button's name is what it shows ("Adding…", "Added", "Try
// again"), else "Add “X” to what you offer"; it is described by the title, and while it failed also by the failure.
// The failure ("Couldn't add “X”.") is an alert when it is new (said once as it comes; the focus stays on Try again);
// its text is set only when it changes, so a repaint says nothing again. A 422's words take no role (the focus is moved
// to them). `ids`: the block's prefix, `s.id` the row's.
function addLook(btn, err, s, ids, plain, fail) {
  const titleId = `${ids}-${s.id}-title`;
  if (plain || fail) btn.removeAttribute('aria-label');
  else btn.setAttribute('aria-label', T.suggestAddLabel(s.title));
  btn.setAttribute('aria-describedby', fail ? `${titleId} ${err.id}` : titleId);
  if (!fail) err.removeAttribute('role');
  else if (err.textContent !== fail) err.setAttribute('role', 'alert');
  if (err.textContent !== (fail || '')) replace(err, fail || '');
  err.hidden = !fail;
}

// One "Suggested from AI answers" block (§A.3–§A.5), drawn into `slot`:
//   place        the business ({ id, title }), or a function giving the current one (the analytics page's selector:
//                a switch re-filters from memory, no request);  adds: newAdds() of the page;  limit: the offers
//                screen's rows before "Show all N" (the card shows them all, in its own scroll);
//   ids          'suggest' (offers screen: h2, between "Add your own" and the footer) | 'suggest-card' (analytics page,
//                owner's decision (2) of 5 Nov 2026: a card under step 1, its h3 a disclosure "Suggested from AI
//                answers · N"; owner's decision of 5 Nov 2026, package P3: closed on every width until pressed; open,
//                every suggestion is a chip in a box that scrolls on its own, and a chip opens its detail (the title,
//                the quote, Add) right after it, one at a time; an added one goes; no intro; nothing drawn while the
//                first load is on its way). Either: no section at all when there is nothing to suggest;
//   alive()      the block is still on screen;  pageAlive(): the page is (a POST's reply still counts);
//   titles()     the titles the filter hides (§A.2 4) and the check before a POST: none is sent for one of them;
//   blocked()    something else on the page is writing (offers: Save): every Add aria-disabled;
//   onBusy()     a POST of this block started or ended;  home: the element that holds the focus when nothing does;
//   onAdded(created, title, say) after a 201: what the page does (say(text) puts it in the block's status line);
//   onOpen()     the card: its head was pressed open (owner's decision 77: one side panel at a time, panelGroup).
// load(pending) asks GET /suggested_offerings?place_id= for the business on screen (or takes the request already on
// its way); draw() filters again, and asks for a business it has not asked for yet (backend's answer to question 85,
// 11 Nov 2026: the param is required, strictly; c:740 shows it); close() closes the card (another panel opened).
function suggestBlock({ slot, place, adds, limit = Infinity, ids, alive, pageAlive, titles, blocked = () => false, onBusy = () => {}, home = null, onAdded, onOpen = () => {} }) {
  const card = ids === 'suggest-card';
  const placeOf = typeof place === 'function' ? place : () => place;
  const headId = `${ids}-title`;
  const bodyId = `${ids}-body`;
  // Review b28 A11Y-1: the "·" before the number is drawn by CSS (silent); ", " is there for screen readers only, so the
  // name reads "Suggested from AI answers, 5", not "…answers5".
  // Build 55-39 P4 (function "menuIA"): readers hear ", 5 suggestions" (`countSay`); a failure's words stay as shown.
  const countN = h('span', { class: 'suggest-count-n' });
  const countSay = h('span', { class: 'sr-only' });
  const count = h('span', { class: 'suggest-count', hidden: true }, h('span', { class: 'sr-only' }, ', '), countN, countSay);
  // The card's head is a disclosure (a button in the h3); the offers screen's a plain h2.
  const toggle = card ? h('button', {
    type: 'button', class: 'suggest-toggle', 'aria-expanded': 'false', 'aria-controls': bodyId,
    // Review b29 A1/V29-3: opened by the user, the box is brought fully into the window (a page scroll only, instant,
    // `scroll-margin` keeps a little room under it), so its end is in sight while it scrolls on its own.
    // Owner's decision of 9 Nov 2026: from 1024px the card is the item of the left menu, its chips a panel beside the
    // menu (CSS, `rail()`); it is in the window already, so the page is not scrolled.
    onclick: () => { setOpen(!open); if (open) { onOpen(); keepTop(); fit(); if (!rail()) scroller.scrollIntoView({ block: 'nearest' }); } },
  }, h('span', { class: 'suggest-toggle-label' }, h('span', { class: 'suggest-toggle-name' }, T.suggestTitle), count)) : null;
  // Build 55-39 P4 (function "menuIA"): in the menu the card's head is an h4, under the group label "Your business" (h3).
  const head = card ? h('h4', { id: headId, class: 'suggest-card-head' }, toggle) : h('h2', { id: headId, class: 'suggest-head' }, T.suggestTitle);
  const body = h('div', { class: 'suggest-body', id: card ? bodyId : null });
  // Owner's decision of 9 Nov 2026: the panel beside the left menu has its own head, the name and Close ✕ (wide
  // windows only, CSS; the name is the menu item's, so screen readers hear it there once).
  const panelHead = card ? h('div', { class: 'suggest-panel-head' },
    h('p', { class: 'suggest-panel-title', 'aria-hidden': 'true' }, T.suggestTitle),
    h('button', {
      type: 'button', class: 'link suggest-close',
      onclick: () => { setOpen(false); toggle.focus({ preventScroll: true }); },
    }, h('span', { class: 'dialog-close-word' }, T.close), h('span', { class: 'dialog-close-x', 'aria-hidden': 'true' }))) : null;
  // Owner's decision 77: `side-block` marks a block of the left menu whose body opens as the panel beside it (styles.css
  // moves the page by the panel's width while one is open).
  const section = h('section', {
    class: card ? 'suggest-card side-block' : 'suggest', 'aria-labelledby': headId,
    // Beside the left menu (wide windows) the panel closes with Esc too (an open chip's detail takes the first Esc, in the box).
    onkeydown: card ? (e) => {
      if (e.key !== 'Escape' || !open || !rail()) return;
      e.preventDefault();
      setOpen(false);
      toggle.focus({ preventScroll: true });
    } : null,
  }, head, panelHead, body);
  const status = h('p', { class: 'suggest-status', role: 'status' });
  // P3: the card's chips wrap in a list that sits in a box of limited height scrolling on its own (the page does not
  // grow by a row per suggestion); the box takes the focus (named), so a keyboard scrolls it too. Esc in it closes the
  // open detail and gives the focus back to its chip.
  const list = h('ul', { class: card ? 'suggest-chips' : 'suggest-list', role: card ? 'list' : null });
  const scroller = card ? h('div', {
    class: 'suggest-scroll', role: 'region', tabindex: '0', 'aria-label': T.suggestScrollLabel,
    onscroll: () => { boxTop = scroller.scrollTop; fit(); },
    onkeydown: (e) => {
      const x = els.get(openKey);
      if (e.key !== 'Escape' || !x) return;
      e.preventDefault();
      e.stopPropagation();
      setDetail(null);
      x.chip.focus({ preventScroll: true });
      // Review b29 P3-B2: the box may have been scrolled away from it meanwhile: the chip is brought into sight.
      inSight(x.chip);
    },
  }, list) : null;
  // Review b29 V29-1/V29-7: while the box can scroll it takes the focus (tabindex 0) and, until its end is reached,
  // shows a fade at its bottom (`.is-more`, drawn by CSS), so a box that happens to end on a whole row of chips still
  // reads as "more below" on a touch screen with no scrollbar; when everything fits, no tab stop and no fade.
  const fit = () => {
    if (!card || !scroller.isConnected || !open) return;
    const can = scroller.scrollHeight > scroller.clientHeight + 1;
    if (can) scroller.tabIndex = 0; else scroller.removeAttribute('tabindex');
    scroller.classList.toggle('is-more', can && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2);
  };
  if (card && typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => fit());
    ro.observe(scroller);
    ro.observe(list);
  }
  // The chip `c` in sight inside the box (the box only, never the page).
  const inSight = (c) => {
    const box = scroller.getBoundingClientRect(), r = c.getBoundingClientRect();
    if (r.top < box.top + 4) scroller.scrollTop -= box.top + 4 - r.top;
    else if (r.bottom > box.bottom - 4) scroller.scrollTop += r.bottom - box.bottom + 4;
    boxTop = scroller.scrollTop;
  };
  // P3 (owner question 61): the card is closed on every width until it is pressed. A failure opens it to show itself;
  // review b29 A3: it stays open after Try again (pressing Try again asked for the suggestions).
  let open = !card;
  // The card is the left menu's item, its body a panel beside the menu (owner's decision of 9 Nov 2026), from 1024px.
  const rail = () => card && window.matchMedia('(min-width: 1024px)').matches;
  function setOpen(on) {
    open = on;
    if (!card) return;
    section.classList.toggle('is-open', on);
    toggle.setAttribute('aria-expanded', String(on));
    body.hidden = !on;
  }
  setOpen(open);
  // Review of 9 Nov 2026: Close exists beside the menu only; a window narrowed (or zoomed) under 1024px while it had
  // the focus gives the focus to the card's head instead of dropping it to the page.
  // Review of 10 Nov 2026: the browser may drop the hidden Close's focus to <body> before the change is reported, so
  // the head remembers losing it that way (to nowhere, Close no longer shown). No focus listener (hard rule Г1).
  if (card) {
    const mq = window.matchMedia('(min-width: 1024px)');
    let inHead = false;
    panelHead.addEventListener('focusout', (e) => { inHead = !e.relatedTarget && !panelHead.querySelector('.suggest-close').getClientRects().length; });
    mq.addEventListener?.('change', () => {
      const ae = document.activeElement;
      const had = panelHead.contains(ae) || (inHead && (!ae || ae === document.body));
      inHead = false;
      if (section.isConnected && !mq.matches && had) toggle.focus({ preventScroll: true });
    });
  }
  // Business id → undefined: loading; { err }: failed; an array: the API's rows. One GET per business, kept while the
  // block lives (a switch back draws from memory); Try again asks again for the business on screen.
  const byPlace = new Map();
  let all = false; // "Show all N" pressed (offers screen)
  let sig = null; // the rows drawn, to rebuild the list only when they change (the focus stays on its button)
  let openKey = null; // the card: the chip whose detail is open (one at a time)
  // The card's box scroll, kept through every redraw: step 1 is rebuilt around the card (an Add, a switch of offer or
  // question), and a box taken out of the page and put back starts at the top again.
  let boxTop = 0;
  const keepTop = () => { if (card && scroller.isConnected && scroller.scrollTop !== boxTop) scroller.scrollTop = boxTop; };
  // Every key below is `${place id} ${titleKey(title)}` (addKey): the card's business may change under it.
  const keep = new Set(); // offers screen: rows drawn Adding… or Added: they stay in place until the next load
  const refused = new Map(); // → a 422's message (the row has no button any more)
  const failed = new Map(); // → "Couldn't add" (the button reads Try again)
  const els = new Map(); // → { s, li, btn, err, pid } (+ chip, detail in the card)
  const addKey = (pid, key) => `${pid} ${key}`;
  const stateOf = (k) => adds.map.get(k) ?? null;
  const anyAdding = () => [...adds.map.values()].includes('adding');
  // P3: in the card an added suggestion goes (the filter hides it as an offer); only one being added is kept.
  const kept = (k) => (!card && keep.has(k)) || stateOf(k) === 'adding';
  let rows = [];

  const rowOf = (s, pid) => {
    const titleId = `${ids}-${s.id}-title`;
    const k = addKey(pid, s.key);
    const btn = h('button', {
      type: 'button', class: 'button button-secondary button-inline suggest-add', 'aria-describedby': titleId,
      onclick: () => { if (btn.getAttribute('aria-disabled') !== 'true') add(k); },
    }, T.suggestAdd);
    const err = h('p', { id: `${ids}-${s.id}-error`, class: 'suggest-error', hidden: true });
    const quote = s.argumentation.trim() ? h('blockquote', { class: 'suggest-quote', lang: s.lang }, s.argumentation) : null;
    if (!card) {
      const li = h('li', { class: 'suggest-item' },
        h('div', { class: 'suggest-row' }, h('span', { id: titleId, class: 'suggest-title', lang: s.titleLang }, s.title), btn),
        dietWords(s.title) ? h('p', { class: 'facts-diet' }, T.factsNotAllergen) : null, quote, err);
      return { s, li, btn, err, pid };
    }
    // P3: a chip (the title) and its detail, inserted right after it when the chip is pressed.
    const detailId = `${ids}-${s.id}-detail`;
    const chip = h('button', {
      type: 'button', class: 'suggest-chip', 'aria-expanded': 'false', 'aria-controls': detailId,
      onclick: () => setDetail(openKey === k ? null : k),
    }, h('span', { class: 'suggest-chip-title', lang: s.titleLang }, s.title));
    const detail = h('li', { id: detailId, class: 'suggest-detail' },
      h('p', { id: titleId, class: 'suggest-title', lang: s.titleLang }, s.title),
      // 55-55: an offer that names vegan, vegetarian, gluten-free, halal or allergens.
      dietWords(s.title) ? h('p', { class: 'facts-diet' }, T.factsNotAllergen) : null,
      quote, h('div', { class: 'suggest-detail-actions' }, btn), err);
    return { s, li: h('li', { class: 'suggest-chip-item' }, chip), chip, detail, btn, err, pid };
  };
  // P3: one detail open at a time, right after its chip; a detail opened low in the box is scrolled into it (the box
  // only, never the page), its chip kept in view.
  function setDetail(k) {
    const was = els.get(openKey);
    if (was) {
      was.chip.setAttribute('aria-expanded', 'false');
      was.detail.remove();
      // Its failure was said when it came: shown again with the detail, it is no new alert.
      was.err.removeAttribute('role');
    }
    const x = k == null ? null : els.get(k);
    openKey = x ? k : null;
    if (!x) return;
    x.chip.setAttribute('aria-expanded', 'true');
    x.li.after(x.detail);
    paint();
    const box = scroller.getBoundingClientRect(), d = x.detail.getBoundingClientRect(), c = x.li.getBoundingClientRect();
    if (d.bottom > box.bottom - 12) scroller.scrollTop += Math.max(0, Math.min(d.bottom - box.bottom + 12, c.top - box.top - 12));
    boxTop = scroller.scrollTop;
    fit();
  }
  const paint = () => {
    for (const [k, { s, btn, err }] of els) {
      if (refused.has(k)) {
        btn.remove();
        err.removeAttribute('role');
        if (err.textContent !== refused.get(k)) replace(err, refused.get(k));
        err.hidden = false;
        continue;
      }
      const st = stateOf(k), done = st === 'added', busy = st === 'adding', fail = failed.get(k);
      if (done || busy) keep.add(k);
      btn.textContent = done ? T.suggestAdded : busy ? T.suggestAdding : fail ? T.tryAgain : T.suggestAdd;
      // Review C3 UX-F3: a done row reads as done (no button frame), not as one more Add.
      btn.classList.toggle('is-done', done);
      addLook(btn, err, s, ids, done || busy, fail);
      btn.setAttribute('aria-disabled', String(done || anyAdding() || blocked()));
    }
  };
  const showCount = (n) => {
    countN.textContent = n == null ? '' : String(n);
    countSay.textContent = n == null ? '' : T.suggestCountSay(n);
    count.hidden = n == null;
  };
  // The other blocks of the page that share `adds` ("From your website") repaint their Adds when this one changes it.
  adds.views.add(paint);
  const notify = () => { for (const f of adds.views) if (f !== paint) f(); };
  // P3: the focus that was in a suggestion that went (added) moves to the next chip, else the one before, else the
  // status line (which then says why).
  const focusAfterGone = (before, at) => {
    const to = before.slice(at + 1).find((k) => els.has(k)) ?? before.slice(0, at).reverse().find((k) => els.has(k));
    if (to) {
      const c = els.get(to).chip;
      c.focus({ preventScroll: true });
      inSight(c);
      return;
    }
    status.tabIndex = -1;
    status.focus({ preventScroll: true });
  };
  // Review b29 A2: the section is put into its slot only when it is not there already; putting it back where it is takes
  // it out of the page for a moment and drops the focus to <body> (Try again failing a second time lost the focus the
  // press had moved to the head).
  const mount = () => { if (section.parentNode !== slot || slot.childNodes.length !== 1) replace(slot, section); };
  let drawnFor = null; // the business the rows were drawn for ("Show all" is per business)
  const draw = () => {
    if (!alive()) return;
    adds.repaint = () => { if (alive()) draw(); };
    const pl = placeOf();
    const switched = pl?.id !== drawnFor;
    if (switched) {
      // Review b28 F2: another business on screen: the last Add's line was about the one before. Its open detail is
      // closed, not only forgotten (review of 11 Nov 2026): after a loading line or an error its chips may be drawn
      // again from `els`, and one left aria-expanded=true would read as open with no detail.
      if (drawnFor != null) { all = false; setDetail(null); boxTop = 0; status.textContent = ''; }
      drawnFor = pl?.id;
    }
    if (pl && !byPlace.has(pl.id)) return load();
    const data = pl ? byPlace.get(pl.id) : undefined;
    // The loading line and the error are drawn once per state: a later draw (offers: every list change) keeps them,
    // and the focus on Try again with them.
    if (data === undefined) {
      // The card not drawn yet says nothing until its reply (no line that may vanish). The card already drawn keeps its
      // place with the loading line (Try again, a business switched to for the first time: review of 11 Nov 2026), so
      // the menu and the panel move only if that business has nothing to suggest, not twice when it has.
      if (card && !section.isConnected) { sig = null; return replace(slot); }
      if (sig === 'loading' && section.isConnected) return;
      sig = 'loading';
      showCount(null);
      replace(body, h('p', { class: 'skeleton loading-line', role: 'status' }, T.suggestLoading));
      return mount();
    }
    if (data.err) {
      // Drawn once per business (review of 11 Nov 2026): another failed business's block says its own failure, and
      // opens the card on a phone.
      if (sig === `error ${pl.id}` && section.isConnected) return;
      sig = `error ${pl.id}`;
      showCount(null);
      // Review of 9 Nov 2026: beside the left menu the closed card does not open on its own (the page would move), so
      // its item says the load failed where the count goes ("Suggested from AI answers · couldn't load").
      if (card) { countN.textContent = T.suggestCountFailed; countSay.textContent = ''; count.hidden = false; }
      // A failure is never hidden behind the closed card (the left panel does not slide over the page on its own: its
      // tab is there, and opens on the error).
      if (!rail()) setOpen(true);
      replace(body, errorBlock(T.suggestCouldntLoad, T.tryAgain, (refocus) => {
        load();
        if (refocus) {
          const to = toggle || head;
          if (!card) head.tabIndex = -1;
          to.focus({ preventScroll: true });
        }
      }, data.err));
      return mount();
    }
    const pid = pl.id;
    rows = suggestionsFor(data, pl, titles().filter((t) => !kept(addKey(pid, titleKey(t)))));
    // P3: the card counts and shows only what is left to add (owner question 63): an added one goes at once.
    if (card) rows = rows.filter((s) => stateOf(addKey(pid, s.key)) !== 'added');
    const ae = document.activeElement;
    const before = [...els.keys()];
    const at = card && !switched && ae ? before.findIndex((k) => els.get(k).li.contains(ae) || els.get(k).detail.contains(ae)) : -1;
    if (!rows.length) {
      els.clear();
      openKey = null;
      // P3: the card's last suggestion was just added: the card stays, with its status line saying where it went.
      if (card && status.textContent && section.isConnected) {
        if (sig !== 'said') replace(body, status);
        sig = 'said';
        showCount(null);
        if (at >= 0 && !ae.isConnected) focusAfterGone(before, at);
        return;
      }
      sig = null;
      return replace(slot);
    }
    showCount(rows.length);
    const shown = card || all ? rows : rows.slice(0, limit);
    const now = `${pid}\n${shown.map((s) => s.key).join('\n')}\n${rows.length}`;
    if (now !== sig || !section.isConnected) {
      sig = now;
      const next = new Map();
      for (const s of shown) { const k = addKey(pid, s.key); next.set(k, els.get(k) || rowOf(s, pid)); }
      els.clear();
      for (const [k, v] of next) els.set(k, v);
      if (card) {
        if (!els.has(openKey)) openKey = null;
        replace(list, [...els].flatMap(([k, x]) => (k === openKey ? [x.li, x.detail] : [x.li])));
        // P3: the status line at the top of the block, over the box (an Add's words stay in sight).
        if (body.firstChild !== status || scroller.parentNode !== body) replace(body, status, scroller);
      } else {
        replace(list, [...els.values()].map((x) => x.li));
        const more = rows.length > shown.length ? h('button', {
          type: 'button', class: 'link suggest-more',
          onclick: () => {
            all = true;
            draw();
            const first = els.get(addKey(pid, rows[limit]?.key));
            (first?.btn.isConnected ? first.btn : first?.err ?? head).focus({ preventScroll: true });
          },
        }, T.suggestShowAll(rows.length)) : null;
        // Review C3 UX-F4: the status line stays under the row whose Add was pressed while that row is drawn.
        const intro = h('p', { class: 'sheet-note suggest-intro' }, T.suggestIntro(text(pl.title).trim()));
        replace(body, intro, list, more, list.contains(status) ? null : status);
      }
      if (!section.isConnected) replace(slot, section);
      // The box keeps its scroll through the rebuild (a chip gone deep in a long list does not send it to the top).
      keepTop();
      if (ae && ae !== document.activeElement && ae.isConnected) ae.focus({ preventScroll: true });
      else if (at >= 0 && !ae.isConnected) focusAfterGone(before, at);
    } else keepTop();
    paint();
    fit();
  };

  async function add(k) {
    const el = els.get(k);
    if (!el || anyAdding() || blocked() || stateOf(k) || refused.has(k)) return;
    const { title, key } = el.s;
    const pid = el.pid;
    failed.delete(k);
    keep.add(k);
    // §A.4: already one of this business's (any case): Added, nothing sent (the card: it goes).
    if (pid === placeOf()?.id && titles().some((t) => titleKey(t) === key)) {
      adds.map.set(k, 'added');
      notify();
      return card ? draw() : paint();
    }
    adds.map.set(k, 'adding');
    notify();
    status.textContent = '';
    // Review C3 UX-F4 (offers screen): the one polite status line moves under the pressed row (before its words
    // change, so it is still read out), not at the end of the list, out of sight on a phone. The card's stays at the
    // top of its block (P3).
    if (!card) el.li.append(status);
    onBusy();
    paint();
    let created = null;
    try {
      ({ data: created } = await api('POST', '/offerings', { offering: { title, place_id: pid } }));
    } catch (err) {
      adds.map.delete(k);
      notify();
      if (err?.isAuth || !pageAlive()) return;
      onBusy();
      if (!(err instanceof ApiError)) console.error(err);
      if (err?.status === 422) {
        // Review C-2: the server's words (the title's, else any key's, else a bare "error"); "It may already be in What
        // you offer" only for a 422 with nothing readable.
        refused.set(k, refusedWords(err) || T.suggestRefused(title));
      } else failed.set(k, `${T.suggestCouldntAdd(title)}${err?.status === 0 ? ` ${T.checkConnection}` : ''}`);
      if (!alive()) return adds.repaint();
      const ae = document.activeElement;
      const had = ae === el.btn || !ae || ae === document.body || (home && ae === home);
      paint();
      // Review b29 P3-B1: in the card the detail that holds the error may have been closed while the POST was on its way
      // (another chip, Esc, the card closed): the failure is said in the status line at the top, with the title (the
      // detail shows it again when its chip is opened).
      if (card && (!el.err.isConnected || !open) && placeOf()?.id === pid) {
        const why = refused.get(k);
        status.textContent = why == null ? failed.get(k) : why === T.suggestRefused(title) ? why : `${T.suggestCouldntAdd(title)} ${why}`;
        // Said there: the line under Add, shown when the detail is opened again, is no alert.
        el.err.removeAttribute('role');
      }
      if (refused.has(k) && had && el.err.isConnected) {
        el.err.tabIndex = -1;
        el.err.focus({ preventScroll: true });
      }
      return;
    }
    adds.map.set(k, 'added');
    notify();
    if (!pageAlive()) return;
    onBusy();
    if (alive()) paint(); else adds.repaint();
    // Review b28 F2: said only while the business it was added to is on screen (the card's may have changed meanwhile).
    const say = (words) => { if (alive() && placeOf()?.id === pid) status.textContent = words; };
    // Review F-S3b: the title the server saved (it may have tidied it), when the reply carries one; else the one sent.
    const saved = typeof created?.title === 'string' && created.title.trim() ? created.title : title;
    await onAdded(created, saved, say, pid);
    // P3: the added chip goes after the read (also when the read failed and nothing else redrew the card).
    if (card) draw();
  }

  function load(pending = null) {
    const pid = placeOf()?.id;
    if (pid == null) return;
    byPlace.set(pid, undefined);
    draw();
    (pending || api('GET', suggestedPath(pid)).then((r) => ({ data: r.data }), (err) => ({ err })))
      .then(({ data: got, err }) => {
        if (!alive()) return;
        if (err) {
          if (err?.isAuth) return;
          if (!(err instanceof ApiError)) console.error(err);
          byPlace.set(pid, { err });
        } else byPlace.set(pid, Array.isArray(got) ? got : []);
        // A reply for a business no longer on screen waits in memory for a switch back.
        if (placeOf()?.id === pid) draw();
      });
  }
  const close = () => { if (card && open) setOpen(false); };
  return { load, draw, paint, close };
}

// Owner's decision 77 (11 Nov 2026): one side panel at a time. The blocks of the left menu whose body opens beside it
// (today "Suggested from AI answers"; "From your website", decision 83, when it is built) each add(key, close); a block
// opened by its head says opened(key), and every other one closes. Nothing else changes: no request, no focus move
// (the focus is on the head just pressed).
export function panelGroup() {
  const all = new Map();
  return {
    add: (key, close) => { all.set(key, close); },
    opened: (key) => { for (const [k, close] of all) if (k !== key) close(); },
  };
}

// ---------------------------------------------------------------- from your website (GET /web_offerings)

// Owner's question 12 (accepted on 13 Nov 2026; backend 98: "опрашивать раз в 3–5 минут"): while the business on screen
// has nothing from its website, one GET every 5 minutes, up to 60 minutes after its first empty reply.
const WEB_EVERY_MS = 5 * 60 * 1000;
const WEB_LIMIT_MS = 60 * 60 * 1000;

// "From your website" (decision 83; the owner's decision 12 of 13 Nov 2026: later, behind a flag, EXPERIMENTAL; the
// design spec accepted that day, function "webOfferings", boards WebOfferings, Main and Phone; owner's questions 10-12
// and 15, their recommendations accepted). Built only while WEB_OFFERINGS (texts.js) is true. The suggestions card's pattern
// (suggestBlock above) and its classes: the item "From your website · <status>" in the Insights menu's group "Your
// business", right after the card, a disclosure whose body is the 360px panel beside the menu from 1024px (one panel at
// a time: onOpen → panelGroup) and opens downwards under it; closed on every width until pressed, and never opened on
// its own (not even by a failure). The panel's head: the name, the "EXPERIMENTAL" tag, Close ✕ (wide windows; under
// 1024px the tag is the body's first line). Its states, for the business on screen:
//   no website (siteHost of its website_url is ''): "· add your website"; "Add your website so AI check can read what
//     you offer there." and the link "Add your website" (the offers screen, where the website is added). No request.
//   the first GET on its way: the item without a status, drawn at once on one line. A count comes on that line, so
//     nothing under the item moves; a status in words ("· nothing yet", "· couldn't load", "· all added") does not
//     fit the 200px menu (the board Main draws only "· 4" on one line), goes to the next line whole, and the items
//     under it move down one line (20px). The body: the card's loading line ("Loading…", role=status), seen when the
//     item is opened meanwhile (with the page, or a business switched to with the panel open).
//   couldn't load: "· couldn't load"; "Couldn't load what AI found on your website." + Try again (one GET).
//   nothing yet (no row with a title): "· nothing yet"; "Nothing from your website yet. It's checked by hand for now, so
//     it can take a while." + Check again; the 5-minute checks run (below).
//   rows: "· 4" (readers ", 4 to review"); the intro "What AI found on <host>. Add the ones that are true.", the count
//     line "Found 6 · 2 already in What you offer · 4 to review" (tabular figures), "Listed on <day of the newest
//     created_at>", the chips (newest first, one per title), Check again at the end.
//   all added (every title found is already in What you offer): "· all added"; "Everything AI found on your website is
//     already in What you offer." + Check again.
// Hide and count by title only (webOfferingsFor: titleKey against the business's GET /offerings; the already_included_*
// flags are not read, decision 83). A chip opens its detail right after it (one at a time; Esc in the box closes it
// and gives the focus back to its chip): the title as sent (lang from langOf), the argumentation as sent as a quote
// clamped to 3 lines with More / Less (drawn only when it is clamped), "Source: <url as sent>" only when the url is
// not the business's website (webSourceShown; plain text, never fetched, never a link), and Add.
// Add (the card's): one POST /offerings {offering: {title, place_id}} (flat as built), one at a time for the page
// (`adds`, shared with the card: the other Adds of both blocks aria-disabled meanwhile, a title added in one is gone
// from the other), "Adding…", then onAdded (the status line "“X” is now in What you offer (step 1).", one GET
// /offerings, step 1 redrawn); the chip goes and the focus, if it was in that chip or its detail, moves to the next
// chip (else the one before, else the status line). A 422: its words (refusedWords) in place of Add, the focus on them,
// else "Couldn't add “X”."; any other failure: "Couldn't add “X”." (+ the connection line) and Add reads Try again.
// Requests: one GET /web_offerings?place_id= per business with a website, when the page first shows it (decision
// 83: with the page; a switch back draws from memory); one per press of Check again or Try again; and, while that
// business's list is empty, a check every 5 minutes (slots counted from its first empty reply, so a press never doubles
// the pace) up to 60 minutes after it, for the business on screen only (a setTimeout chain, never two GETs of a business
// at once), stopped by rows, by the hour, by another business on screen (it resumes at its next slot when the business
// comes back, never at the switch) and by leaving the page (stop()). A check that fails keeps what is shown (the next
// slot tries again); a pressed one that fails shows the failure, and the list known before it still decides the checks
// (an empty one: they go on, in their slots, up to the hour; owner's question 12). A check that brings more to review
// than the list known before says so once through onNews(n) ("New from your website: 2.", the menu's polite status
// line). Nothing on hover or focus.
//   place()      the business on screen;  adds: the page's newAdds() (the card's);  alive(): the page is;
//   titlesOf(id) the titles of that business's offerings (GET /offerings);  onOpen(): the head was pressed open;
//   onAdded(created, title, say, pid) after a 201;  onNews(n): n more to review after a check (0: nothing to say).
// draw() follows the business on screen and the page's offerings (from memory, or its first GET); close() closes the
// panel (another one opened); stop() ends the checks (the page is left).
function webBlock({ slot, place, adds, alive, titlesOf, onAdded, onOpen = () => {}, onNews = () => {}, onRows = () => {} }) {
  const ids = 'web-card';
  const headId = `${ids}-title`;
  const bodyId = `${ids}-body`;
  // The item's status after "From your website": the dot drawn by CSS (silent), ", " for screen readers, then the count
  // (", 4 to review") or the status's words.
  const countN = h('span', { class: 'suggest-count-n' });
  const countSay = h('span', { class: 'sr-only' });
  const count = h('span', { class: 'suggest-count', hidden: true }, h('span', { class: 'sr-only' }, ', '), countN, countSay);
  const showMark = (word, say = '') => {
    if (countN.textContent !== word) countN.textContent = word;
    if (countSay.textContent !== say) countSay.textContent = say;
    count.hidden = !word;
  };
  // A break opportunity before the status (its dot is drawn by CSS, glued to it): a long status ("· add your website")
  // goes to the next line whole in the 200px menu, never splitting "From your website".
  const toggle = h('button', {
    type: 'button', class: 'suggest-toggle web-toggle', 'aria-expanded': 'false', 'aria-controls': bodyId,
    onclick: () => {
      setOpen(!open);
      if (!open) return;
      onOpen();
      keepTop();
      fit();
      clampOpen();
      if (!rail()) body.scrollIntoView({ block: 'nearest' });
    },
  }, h('span', { class: 'suggest-toggle-label' }, h('span', { class: 'suggest-toggle-name' }, T.webTitle), h('wbr'), count));
  const head = h('h4', { id: headId, class: 'suggest-card-head' }, toggle);
  const tag = () => h('span', { class: 'web-tag' }, T.webExperimental);
  // The name a div, not a p: text-spacing overrides (WCAG 1.4.12) give paragraphs a margin that would push it off the
  // head's centre line.
  const panelHead = h('div', { class: 'suggest-panel-head web-panel-head' },
    h('div', { class: 'web-panel-name' }, h('div', { class: 'suggest-panel-title web-panel-title', 'aria-hidden': 'true' }, T.webTitle), tag()),
    h('button', {
      type: 'button', class: 'link suggest-close',
      onclick: () => { setOpen(false); toggle.focus({ preventScroll: true }); },
    }, h('span', { class: 'dialog-close-word' }, T.close), h('span', { class: 'dialog-close-x', 'aria-hidden': 'true' })));
  const body = h('div', { class: 'suggest-body web-body', id: bodyId });
  const section = h('section', {
    class: 'web-card side-block', 'aria-labelledby': headId,
    onkeydown: (e) => {
      if (e.key !== 'Escape' || !open || !rail()) return;
      e.preventDefault();
      setOpen(false);
      toggle.focus({ preventScroll: true });
    },
  }, head, panelHead, body);
  // The body's parts, kept through redraws (the focus stays on them).
  const tagLine = h('p', { class: 'web-tag-line' }, tag());
  const loadingLine = h('p', { class: 'skeleton loading-line', role: 'status' }, T.webLoading);
  const intro = h('p', { class: 'web-intro' });
  const status = h('p', { class: 'suggest-status web-status', role: 'status' });
  const countLine = h('p', { class: 'web-count-line' });
  const listed = h('p', { class: 'web-listed' });
  const note = h('p', { class: 'web-note' });
  const list = h('ul', { class: 'suggest-chips web-chips', role: 'list' });
  const scroller = h('div', {
    class: 'suggest-scroll web-scroll', role: 'region', tabindex: '0', 'aria-label': T.webScrollLabel,
    onscroll: () => { boxTop = scroller.scrollTop; fit(); },
    onkeydown: (e) => {
      const x = els.get(openKey);
      if (e.key !== 'Escape' || !x) return;
      e.preventDefault();
      e.stopPropagation();
      setDetail(null);
      x.chip.focus({ preventScroll: true });
      inSight(x.chip);
    },
  }, list);
  const check = h('button', { type: 'button', class: 'link web-check', onclick: () => press('check') }, T.webCheckAgain);
  const foot = h('div', { class: 'web-foot' }, check);
  let open = false;
  const rail = () => window.matchMedia('(min-width: 1024px)').matches;
  function setOpen(on) {
    open = on;
    section.classList.toggle('is-open', on);
    toggle.setAttribute('aria-expanded', String(on));
    body.hidden = !on;
  }
  setOpen(false);
  // As the card: a window narrowed under 1024px while Close had the focus gives it to the head.
  {
    const mq = window.matchMedia('(min-width: 1024px)');
    let inHead = false;
    panelHead.addEventListener('focusout', (e) => { inHead = !e.relatedTarget && !panelHead.querySelector('.suggest-close').getClientRects().length; });
    mq.addEventListener?.('change', () => {
      const ae = document.activeElement;
      const had = panelHead.contains(ae) || (inHead && (!ae || ae === document.body));
      inHead = false;
      if (section.isConnected && !mq.matches && had) toggle.focus({ preventScroll: true });
    });
  }
  // The box: a tab stop and a fade only while it can scroll (as the card's).
  const fit = () => {
    if (!scroller.isConnected || !open) return;
    const can = scroller.scrollHeight > scroller.clientHeight + 1;
    if (can) scroller.tabIndex = 0; else scroller.removeAttribute('tabindex');
    scroller.classList.toggle('is-more', can && scroller.scrollTop + scroller.clientHeight < scroller.scrollHeight - 2);
  };
  const inSight = (c) => {
    const box = scroller.getBoundingClientRect(), r = c.getBoundingClientRect();
    if (r.top < box.top + 4) scroller.scrollTop -= box.top + 4 - r.top;
    else if (r.bottom > box.bottom - 4) scroller.scrollTop += r.bottom - box.bottom + 4;
    boxTop = scroller.scrollTop;
  };
  let boxTop = 0;
  const keepTop = () => { if (scroller.isConnected && scroller.scrollTop !== boxTop) scroller.scrollTop = boxTop; };

  // Business id → undefined (its first GET on its way) | { err, known } (`known`: the rows of the last reply, if any) |
  // the API's rows. `busy`: a GET of it on its way. `since`: its first empty reply (the 5-minute checks run up to an
  // hour after it). `seq`: failures drawn (a failure drawn again is a new alert).
  const byPlace = new Map();
  const busy = new Set();
  const since = new Map();
  let seq = 0;
  let timer = null;
  let timerFor = null;
  const stopTimer = () => { clearTimeout(timer); timer = null; timerFor = null; };
  const listOf = (pid) => { const data = byPlace.get(pid); return Array.isArray(data) ? data : data?.known; };
  // The list known for a business (through a failure drawn since): its rows to review, for the checks and the news.
  const rowsOf = (pid) => {
    const data = listOf(pid);
    return Array.isArray(data) ? webOfferingsFor(data, { id: pid }, titlesOf(pid)) : null;
  };
  const emptyFor = (pid) => rowsOf(pid)?.found === 0;
  // The next slot after `from` (every 5 minutes after the first empty reply), up to the hour; for the business on screen
  // only, never while a GET of it is on its way, one timer at a time.
  const schedule = (pid) => {
    const start = since.get(pid);
    if (start == null || timerFor === pid || busy.has(pid) || !emptyFor(pid)) return;
    const n = Math.floor((Date.now() - start) / WEB_EVERY_MS) + 1;
    const at = start + n * WEB_EVERY_MS;
    if (at - start > WEB_LIMIT_MS) return;
    timerFor = pid;
    timer = setTimeout(() => {
      timer = null;
      timerFor = null;
      if (alive() && place()?.id === pid && emptyFor(pid)) load(pid, 'auto');
    }, Math.max(0, at - Date.now()));
  };

  const addKey = (pid, key) => `${pid} ${key}`;
  const stateOf = (k) => adds.map.get(k) ?? null;
  const anyAdding = () => [...adds.map.values()].includes('adding');
  const refused = new Map(); // → a 422's words (the row has no Add any more)
  const failed = new Map(); // → "Couldn't add" (Add reads Try again)
  const els = new Map(); // → { s, li, chip, detail, btn, err, pid, quote, more }
  let openKey = null;
  const rowOf = (s, pid) => {
    const k = addKey(pid, s.key);
    const titleId = `${ids}-${s.id}-title`;
    const detailId = `${ids}-${s.id}-detail`;
    const quoteId = `${ids}-${s.id}-quote`;
    const btn = h('button', {
      type: 'button', class: 'button button-secondary button-inline suggest-add', 'aria-describedby': titleId,
      onclick: () => { if (btn.getAttribute('aria-disabled') !== 'true') add(k); },
    }, T.suggestAdd);
    const err = h('p', { id: `${ids}-${s.id}-error`, class: 'suggest-error', hidden: true });
    const quote = s.argumentation.trim() ? h('blockquote', { id: quoteId, class: 'suggest-quote web-quote', lang: s.lang }, s.argumentation) : null;
    const more = quote ? h('button', {
      type: 'button', class: 'link web-more', 'aria-expanded': 'false', 'aria-controls': quoteId, hidden: true,
      onclick: () => {
        const on = more.getAttribute('aria-expanded') !== 'true';
        quote.classList.toggle('is-open', on);
        more.setAttribute('aria-expanded', String(on));
        more.textContent = on ? T.webLess : T.webMore;
        fit();
      },
    }, T.webMore) : null;
    const source = webSourceShown(s.url, place()?.website_url) ? h('p', { class: 'web-source' }, T.webSource(s.url)) : null;
    const chip = h('button', {
      type: 'button', class: 'suggest-chip web-chip', 'aria-expanded': 'false', 'aria-controls': detailId,
      onclick: () => setDetail(openKey === k ? null : k),
    }, h('span', { class: 'suggest-chip-title', lang: s.titleLang }, s.title));
    const detail = h('li', { id: detailId, class: 'suggest-detail web-detail' },
      h('p', { id: titleId, class: 'suggest-title', lang: s.titleLang }, s.title),
      dietWords(s.title) ? h('p', { class: 'facts-diet' }, T.factsNotAllergen) : null,
      quote, source, h('div', { class: 'web-detail-actions' }, more, btn), err);
    return { s, li: h('li', { class: 'suggest-chip-item' }, chip), chip, detail, btn, err, pid, quote, more };
  };
  // More / Less only for a quote that the 3-line clamp cuts (measured while its detail is open and in the page).
  const clampOf = (x) => {
    if (!x?.quote || !x.quote.isConnected || x.more.getAttribute('aria-expanded') === 'true') return;
    x.more.hidden = !(x.quote.scrollHeight > x.quote.clientHeight + 1);
  };
  const clampOpen = () => clampOf(els.get(openKey));
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => { fit(); clampOpen(); });
    ro.observe(scroller);
    ro.observe(list);
  }
  function setDetail(k) {
    const was = els.get(openKey);
    if (was) {
      was.chip.setAttribute('aria-expanded', 'false');
      was.detail.remove();
      // Its failure was said when it came: shown again with the detail, it is no new alert.
      was.err.removeAttribute('role');
    }
    const x = k == null ? null : els.get(k);
    openKey = x ? k : null;
    if (!x) return;
    x.chip.setAttribute('aria-expanded', 'true');
    x.li.after(x.detail);
    paint();
    clampOf(x);
    const box = scroller.getBoundingClientRect(), d = x.detail.getBoundingClientRect(), c = x.li.getBoundingClientRect();
    if (d.bottom > box.bottom - 12) scroller.scrollTop += Math.max(0, Math.min(d.bottom - box.bottom + 12, c.top - box.top - 12));
    boxTop = scroller.scrollTop;
    fit();
  }
  const paint = () => {
    for (const [k, { s, btn, err }] of els) {
      if (refused.has(k)) {
        btn.remove();
        err.removeAttribute('role');
        if (err.textContent !== refused.get(k)) replace(err, refused.get(k));
        err.hidden = false;
        continue;
      }
      const st = stateOf(k), done = st === 'added', going = st === 'adding', fail = failed.get(k);
      btn.textContent = done ? T.suggestAdded : going ? T.suggestAdding : fail ? T.tryAgain : T.suggestAdd;
      btn.classList.toggle('is-done', done);
      addLook(btn, err, s, ids, done || going, fail);
      btn.setAttribute('aria-disabled', String(done || anyAdding()));
    }
  };
  adds.views.add(paint);
  const notify = () => { for (const f of adds.views) if (f !== paint) f(); };
  const focusAfterGone = (before, at) => {
    const to = before.slice(at + 1).find((k) => els.has(k)) ?? before.slice(0, at).reverse().find((k) => els.has(k));
    if (to) {
      const c = els.get(to).chip;
      c.focus({ preventScroll: true });
      inSight(c);
      return;
    }
    status.tabIndex = -1;
    status.focus({ preventScroll: true });
  };
  const mount = () => { if (section.parentNode !== slot || slot.childNodes.length !== 1) replace(slot, section); };
  // The body's children for a state, set only when they change; a control kept through the change keeps the focus
  // (Check again when rows come).
  const fill = (...parts) => {
    const want = parts.flat().filter(Boolean);
    if (want.length === body.childNodes.length && want.every((n, i) => body.childNodes[i] === n)) return;
    const ae = document.activeElement;
    replace(body, want);
    if (ae && ae !== document.activeElement && ae.isConnected) ae.focus({ preventScroll: true });
  };

  let drawnFor = null;
  let sig = null;
  let errBox = null;
  const draw = () => {
    if (!alive()) return;
    const pl = place();
    if (pl?.id !== drawnFor) {
      // Another business on screen: the last Add's line, the open detail and the box's scroll were about the one before;
      // its checks stop (the new one's start at its next slot, never at the switch).
      if (drawnFor != null) { setDetail(null); boxTop = 0; status.textContent = ''; onNews(0); }
      drawnFor = pl?.id ?? null;
      stopTimer();
    }
    if (!pl) { sig = null; return replace(slot); }
    const pid = pl.id;
    const host = siteHost(pl.website_url);
    if (!host) {
      if (sig !== `nosite ${pid}`) {
        sig = `nosite ${pid}`;
        els.clear();
        openKey = null;
        showMark(T.webMarkNoSite, '');
        replace(note, T.webNoSite);
        fill(tagLine, note, navLink(paths.offers(pid), T.websiteAdd, 'link web-add-site'));
      }
      return mount();
    }
    if (!byPlace.has(pid)) return load(pid, 'page');
    const data = byPlace.get(pid);
    check.setAttribute('aria-disabled', String(busy.has(pid)));
    if (data === undefined) {
      // Its first GET on its way: nothing claimed. The item without a status (drawn at once: a count comes on its line,
      // a status in words wraps to a second one), the body the card's loading line until the reply.
      if (sig !== `loading ${pid}`) {
        sig = `loading ${pid}`;
        els.clear();
        openKey = null;
        showMark('');
        fill(tagLine, loadingLine);
      }
      return mount();
    }
    if (data.err) {
      if (sig !== `error ${pid} ${seq}`) {
        sig = `error ${pid} ${seq}`;
        els.clear();
        openKey = null;
        status.textContent = '';
        showMark(T.webMarkFailed, '');
        const had = !!errBox && errBox.contains(document.activeElement);
        errBox = errorBlock(T.webCouldntLoad, T.tryAgain, () => press('retry'), data.err);
        fill(tagLine, errBox);
        if (had) focusRetry(errBox);
      }
      errBox.querySelector('button')?.setAttribute('aria-disabled', String(busy.has(pid)));
      // A pressed check that failed while the list was empty: the checks go on in their slots (owner's question 12).
      schedule(pid);
      return mount();
    }
    const got = webOfferingsFor(data, pl, titlesOf(pid).filter((t) => stateOf(addKey(pid, titleKey(t))) !== 'adding'));
    // An added title goes at once (the card's way), and counts as already there.
    const rows = got.rows.filter((s) => stateOf(addKey(pid, s.key)) !== 'added');
    const already = got.found - rows.length;
    const ae = document.activeElement;
    const before = [...els.keys()];
    const at = ae ? before.findIndex((k) => els.get(k).li.contains(ae) || els.get(k).detail.contains(ae)) : -1;
    if (!got.found || !rows.length) {
      const empty = !got.found;
      const key = `${empty ? 'nothing' : 'all'} ${pid}`;
      if (sig !== key) {
        sig = key;
        els.clear();
        openKey = null;
        showMark(empty ? T.webMarkNothing : T.webMarkAllAdded, '');
        // "Nothing yet" comes only from a reply: the last Add's line was about rows that are gone. "All added" keeps it
        // (the Add of the last chip leads there).
        if (empty) status.textContent = '';
        replace(note, empty ? T.webNothing : T.webAllAdded);
        fill(tagLine, status, note, foot);
        if (at >= 0 && !ae.isConnected) focusAfterGone(before, at);
      }
      if (empty && !since.has(pid)) since.set(pid, Date.now());
      schedule(pid);
      return mount();
    }
    showMark(String(rows.length), T.webReviewSay);
    const now = `rows ${pid}\n${rows.map((s) => s.key).join('\n')}\n${got.found} ${already} ${got.newest}`;
    if (now !== sig) {
      sig = now;
      const next = new Map();
      for (const s of rows) { const k = addKey(pid, s.key); next.set(k, els.get(k) || rowOf(s, pid)); }
      els.clear();
      for (const [k, v] of next) els.set(k, v);
      if (!els.has(openKey)) openKey = null;
      replace(list, [...els].flatMap(([k, x]) => (k === openKey ? [x.li, x.detail] : [x.li])));
      replace(intro, T.webIntro(host));
      replace(countLine, webCountPieces(got.found, already).map((piece, i) => [
        i ? [h('span', { class: 'web-dot', 'aria-hidden': 'true' }, ' · '), h('span', { class: 'sr-only' }, ', ')] : null,
        h('span', { class: 'web-piece' }, piece)]));
      const day = webListedLine(got.newest);
      replace(listed, day);
      fill(tagLine, intro, status, countLine, day ? listed : null, scroller, foot);
      keepTop();
      if (ae && ae !== document.activeElement && ae.isConnected) ae.focus({ preventScroll: true });
      else if (at >= 0 && !ae.isConnected) focusAfterGone(before, at);
    } else keepTop();
    mount();
    paint();
    fit();
    clampOpen();
  };

  // One GET for business `pid`: why = 'page' (its first, with the page), 'check' / 'retry' (a press), 'auto' (a check).
  function load(pid, why) {
    if (busy.has(pid)) return;
    if (!byPlace.has(pid)) byPlace.set(pid, undefined);
    busy.add(pid);
    if (why !== 'auto') stopTimer();
    const was = rowsOf(pid)?.rows.length ?? null;
    if (place()?.id === pid) draw();
    api('GET', webOfferingsPath(pid)).then((r) => ({ data: r.data }), (err) => ({ err })).then(({ data: got, err }) => {
      busy.delete(pid);
      if (!alive()) return;
      if (err) {
        if (err?.isAuth) return;
        if (!(err instanceof ApiError)) console.error(err);
        // A check that fails keeps what is shown (rows, nothing yet, or the failure already drawn); the next slot tries
        // again. Any other failure is drawn, the list known before it kept for the checks and the news.
        if (why !== 'auto' || byPlace.get(pid) === undefined) {
          byPlace.set(pid, { err, known: listOf(pid) });
          seq += 1;
        }
      } else byPlace.set(pid, Array.isArray(got) ? got : []);
      // 55-55: the facts panel reads these rows too (website ↔ facts), with no request of its own.
      if (!err) onRows(pid);
      const now = rowsOf(pid)?.rows.length ?? null;
      if (place()?.id !== pid) return;
      // A reply whose state takes away the control that had the focus (Try again once rows come): the focus goes to the
      // first chip, else Check again, else the new Try again, else the item, never to the page.
      const ae = document.activeElement;
      const had = why !== 'page' && !!ae && body.contains(ae);
      draw();
      if (had && !body.contains(document.activeElement)) {
        const to = list.isConnected && list.querySelector('.suggest-chip') || (check.isConnected ? check : null)
          || errBox?.isConnected && errBox.querySelector('button') || toggle;
        to.focus({ preventScroll: true });
      }
      if (was != null && now != null && now > was) onNews(now - was);
    });
  }
  // Check again (nothing yet, rows, all added) and Try again (couldn't load): one GET for the business on screen.
  function press(why) {
    const pid = place()?.id;
    if (pid == null || busy.has(pid) || !siteHost(place().website_url)) return;
    load(pid, why);
  }

  async function add(k) {
    const el = els.get(k);
    if (!el || anyAdding() || stateOf(k) || refused.has(k)) return;
    const { title, key } = el.s;
    const pid = el.pid;
    failed.delete(k);
    // Already one of this business's (any case): Added, nothing sent; the chip goes.
    if (pid === place()?.id && titlesOf(pid).some((t) => titleKey(t) === key)) {
      adds.map.set(k, 'added');
      notify();
      return draw();
    }
    adds.map.set(k, 'adding');
    notify();
    status.textContent = '';
    paint();
    let created = null;
    try {
      ({ data: created } = await api('POST', '/offerings', { offering: { title, place_id: pid } }));
    } catch (err) {
      adds.map.delete(k);
      notify();
      if (err?.isAuth || !alive()) return;
      if (!(err instanceof ApiError)) console.error(err);
      // The spec's "Add failed": the 422's words, or "Couldn't add “X”."; any other failure "Couldn't add “X”." and Try
      // again (one more POST).
      if (err?.status === 422) refused.set(k, refusedWords(err) || T.suggestCouldntAdd(title));
      else failed.set(k, `${T.suggestCouldntAdd(title)}${err?.status === 0 ? ` ${T.checkConnection}` : ''}`);
      const ae = document.activeElement;
      const had = ae === el.btn || !ae || ae === document.body;
      paint();
      // The detail holding the words was closed meanwhile (another chip, Esc, the panel closed): the status line says it.
      if ((!el.err.isConnected || !open) && place()?.id === pid) {
        const why = refused.get(k);
        status.textContent = why == null ? failed.get(k) : why === T.suggestCouldntAdd(title) ? why : `${T.suggestCouldntAdd(title)} ${why}`;
        // Said there: the line under Add, shown when the detail is opened again, is no alert.
        el.err.removeAttribute('role');
      }
      if (refused.has(k) && had && el.err.isConnected) {
        el.err.tabIndex = -1;
        el.err.focus({ preventScroll: true });
      }
      return;
    }
    adds.map.set(k, 'added');
    notify();
    if (!alive()) return;
    paint();
    const say = (words) => { if (alive() && place()?.id === pid) status.textContent = words; };
    const saved = typeof created?.title === 'string' && created.title.trim() ? created.title : title;
    await onAdded(created, saved, say, pid);
    draw();
  }

  const close = () => { if (open) setOpen(false); };
  const stop = () => { stopTimer(); adds.views.delete(paint); };
  // 55-55: the raw rows known for a business (for the facts panel; never a request).
  return { draw, close, stop, rows: (pid) => listOf(pid) ?? null };
}

// ---------------------------------------------------------------- facts about your business (contract 1.7.0)

// While the page waits for an answer about a fact of the business on screen: one GET /fact_checkings every 15 s for 5
// minutes after the window opened — the business's first showing on this page, the page's own POST of one of its facts,
// or a press of "Look for new answers". Build 55-47, backend's answer 126 (30 Nov 2026: how long it takes is not defined, "re-ask
// from time to time while the user is on the site"): after the window one GET a minute goes on (judgement call 55-47),
// never in a hidden tab (the timer goes on there without a request; nothing is sent because the tab is shown again).
const FACT_EVERY_MS = 15 * 1000;
const FACT_WINDOW_MS = 5 * 60 * 1000;
const FACT_SLOW_MS = 60 * 1000;

// "Facts about your business" (contract 1.7.0: routes c:204-216, params c:280-283 and c:321-323, samples c:354-510;
// owner's decisions of 29 Nov 2026; rebuilt in 55-49, docs/design-facts-55-49/spec.md; the words are texts.js's PROPOSED
// 55-49 block). Built only while FACTS (texts.js) is true. An item of the Insights menu's group "Your business", "Facts
// about your business · <status>", a disclosure with the classes of "From your website" (webBlock above); one panel at a
// time (onOpen → panelGroup), closed until pressed, never opened on its own. Where it stands is FACTS_PLACE (texts.js):
// 'workspace' — the first item, and from 1024px its body takes the whole window beside the menu (the page under it kept
// as it is, unseen and out of reach: CSS alone, .is-wide); 'panel' — the third item and the 360px panel of 29 Nov. Below
// 1024px it opens downwards under its item either way. Nothing on the business ("What you offer") screen.
// Requests (all judgement calls 55-44; the text documents no query for either list):
//   - with the page, ONE GET /facts and ONE GET /fact_checkings, without params; the page keeps the facts whose
//     place_id is the business on screen and the checkings of those facts (factAssistants), and never sends
//     another company's ids. A business switched to draws from memory. GET /facts/new, /facts/:id/edit, /facts/:id and
//     /fact_checkings/:id are not needed (the two lists carry everything) and never called;
//   - GET /facts answers 404 (a backend without 1.7.0): no item at all, nothing said, no other request ever. Until the
//     first reply the item's row is kept unseen (.is-held, as a reading item held while step 4 reloads: not shown, not
//     focusable, not read), so the items under it never move when it comes (P4); on a 404 the row goes — one shift,
//     on an old backend only (judgement call 55-44, review of step 2). Any other failure: the item "· couldn't load",
//     its panel "Couldn't load your facts." + Try again (both GETs again);
//   - POST /facts and PATCH /facts/:id with the NESTED body of factBody ({"fact": {title, description, place_id}});
//     Save with nothing changed sends nothing (factUnchanged); DELETE /facts/:id after an inline confirmation (a 404:
//     removed elsewhere, so it goes from the page as well); a 422 shows the server's words under the field;
//   - PATCH /fact_checkings/:id with the FLAT body of factVerdictBody: "Correct" → {status: "approved"} at once;
//     "Wrong" opens the comment field ("What is wrong? (optional)", Save as wrong, Cancel) → {status: "rejected"} plus the
//     comment only when it is not blank. Change shows the two buttons again (a second PATCH is allowed). No follow-up
//     chat on these answers (owner's decision 4);
//   - the checks (FACT_EVERY_MS / FACT_WINDOW_MS above): a setTimeout chain for the business on screen while
//     factsAwaiting says something is awaited (a newest checking without its answer, or an assistant with no
//     checking on a fact made in the last day (FACT_FRESH_MS) or by this page), never two reads at once, never on hover
//     or focus, never in a hidden tab; stopped by another business on screen (it resumes when the business comes back)
//     and by leaving the page (stop()). After the window: one a minute (FACT_SLOW_MS) and "Some answers have
//     not come. · Look for new answers" (one GET per press, which opens the window again). An edit waits for nothing
//     (backend's answer 128). A check that fails keeps what is shown (the next one tries again); a pressed one that fails
//     says so under that line, until a read succeeds.
//   - writes against reads (review of step 2, 29 Nov 2026; judgement calls 55-44): a read or a load sent before a
//     write's reply landed may hold the rows from before it (the server took its snapshot first). Each read and load
//     takes a number from one counter when it goes out, each write when its reply lands (`tick`); the page's copy of
//     every row it wrote (`pinned`) is laid over the rows of any reply sent before that write landed, and dropped by
//     the first one sent after. A reply sent before the rows already applied is left out. A load asked for while one
//     is on its way runs once more after it (`again`). A write's reply with no usable record (an id alone, 204):
//     what was sent stands in (factAfterWrite / checkingAfterVerdict) and both lists are read again;
//   - each business keeps its own add form text, delete question and the line of a write that settled while
//     another business was on screen (`kept`, `notes`), each fact its own editor (`editors`): text typed for one business is never posted for another, and a
//     write's result is said on its own business, never on the one on screen. A write's reply moves the focus only
//     when it is still where the write started (its row, fact or form) or nowhere (stillAt).
// What is drawn (55-49; factAssistants per fact; assistants active in GET /llms only, in its order):
//   - the item's status (factsMark): "start here" with no fact, "N to check", "waiting", "done" (every answer marked),
//     "N facts" (no answer came);
//   - with no fact: the introduction (why, three steps, the honest line), a made-up example (texts only, no control, in
//     no count; below 1024px behind "See a made-up example"), the add form open;
//   - with facts: the overview (one line that says what to do now: factsTally) and the screen's one filled button ("Go to
//     the next answer" while something is to check, else "Add a fact"), "Add a fact" (the form opens in place; Cancel and
//     Esc fold it and keep its text), "How this works" (the introduction and the example again), the facts newest first;
//   - a fact folds (its head a button with its status in words). The first showing of a business opens the newest fact
//     with something to check, else the newest; a fact just added opens; after that only the owner's presses open or
//     fold one (`openFacts`), and facts never change places;
//   - inside a fact: its details, Edit and Delete; per assistant its letter mark and name, the answer as written (mdView;
//     cut at about 12 lines, "Read all" / "Show less" only when it is cut; a Russian one says so over it), the question "Is
//     <who>'s answer right about your fact?" over Correct / Wrong, or "Marked correct · Change"; "Every answer to this fact is marked." and "Next fact";
//     while an answer is marked wrong, what the owner can do; the prompt as sent, folded ("See the question we asked").
// Folds, the open form, the introduction and the example live in page memory only. The sentence starts ("Need an
// idea?") only fill an empty field; nothing is sent by them, and an unfinished one is not posted (factIdea).
// New answers a check brings are said once by the menu's polite status line: onNews(n) ("Facts: 2 new answers to
// check."); onNews(0): nothing new to say (another business on screen). onMark(n): the answers to check of the business
// on screen changed (the folded phone menu says them).
//   place()  the business on screen;  llms: the page's GET /llms rows;  nameOf(llm): step 3's name of an assistant;
//   alive()  the page is;  onOpen(): the head was pressed open.
// draw() follows the business on screen; close() closes the panel (another one opened); stop() ends the checks.
function factsBlock({ slot, place, llms, nameOf, alive, onOpen = () => {}, onNews = () => {}, onMark = () => {}, siteRows = () => null, onShown = () => {} }) {
  const ids = 'facts-card';
  const headId = `${ids}-title`;
  const bodyId = `${ids}-body`;
  const active = llms.filter((l) => l.active === true);
  // The item's status after the name: the dot drawn by CSS (silent), ", " for screen readers, the words shown; readers
  // hear `say` instead when it is given ("2 to check" → "2 answers to check").
  const countN = h('span', { class: 'suggest-count-n' });
  const countSay = h('span', { class: 'sr-only' });
  const count = h('span', { class: 'suggest-count', hidden: true }, h('span', { class: 'sr-only' }, ', '), countN, countSay);
  const showMark = (word, say = '') => {
    if (countN.textContent !== word) countN.textContent = word;
    if (countSay.textContent !== say) countSay.textContent = say;
    if (say) countN.setAttribute('aria-hidden', 'true'); else countN.removeAttribute('aria-hidden');
    count.hidden = !word;
  };
  // As "From your website": a break opportunity before the status, which goes to the next line whole in the 200px menu.
  const toggle = h('button', {
    type: 'button', class: 'suggest-toggle facts-toggle', 'aria-expanded': 'false', 'aria-controls': bodyId,
    onclick: () => {
      setOpen(!open);
      if (!open) return;
      onOpen();
      clampAll();
      if (!rail()) body.scrollIntoView({ block: 'nearest' });
    },
  }, h('span', { class: 'suggest-toggle-label' }, h('span', { class: 'suggest-toggle-name' }, T.factsTitle), h('wbr'), count));
  const head = h('h4', { id: headId, class: 'suggest-card-head' }, toggle);
  // 55-49: the business on screen in the panel's head (" · The Ned").
  const headPlace = h('span', { class: 'facts-panel-place' });
  const panelHead = h('div', { class: 'suggest-panel-head facts-panel-head' },
    h('div', { class: 'suggest-panel-title facts-panel-title', 'aria-hidden': 'true' }, h('span', { class: 'facts-panel-name' }, T.factsTitle), headPlace),
    h('button', {
      type: 'button', class: 'link suggest-close',
      onclick: (e) => tryClose(e.currentTarget),
    }, h('span', { class: 'dialog-close-word' }, T.close), h('span', { class: 'dialog-close-x', 'aria-hidden': 'true' })));
  // The body scrolls; its parts stand in one column (`fill`).
  const col = h('div', { class: 'facts-col' });
  // Review of 55-49: the status line stands outside the column, never taken out of the page (a live region put back with
  // its words may not be heard). The body takes the focus of a press on plain text, so Esc reaches the panel.
  const status = h('p', { class: 'suggest-status facts-status', role: 'status' });
  const body = h('div', { class: 'suggest-body facts-body', id: bodyId, tabindex: '-1' }, status, col);
  // Esc: an open editor, comment field, delete question or add form (with facts) first (the focus back on the control that opened it; never
  // while its write is on its way), then the panel beside the menu (wide windows, as the other panels).
  const onEscape = (e) => {
    if (e.key !== 'Escape') return;
    const t = e.target instanceof Element ? e.target : null;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    const ed = t ? [...editors.values()].find((x) => x.form.contains(t)) : null;
    if (ed) { stop(); if (!ed.busy) cancelEdit(ed.id); return; }
    const ans = t?.closest?.('li.facts-answer[data-check]');
    const st = ans ? rowState.get(Number(ans.dataset.check)) : null;
    if (st?.commenting && st.field?.form.contains(t)) { stop(); if (!st.sending) cancelWrong(Number(ans.dataset.check)); return; }
    if (st?.changing && ans.querySelector('.facts-verdict')?.contains(t)) { stop(); if (!st.sending) cancelChange(Number(ans.dataset.check)); return; }
    const item = t?.closest?.('li.facts-item');
    if (confirming && item && Number(item.dataset.fact) === confirming.id) { stop(); if (!confirming.busy) keepFact(); return; }
    if (formOpen && t && addForm.contains(t) && mine(pidNow()).length) { stop(); if (!adding) closeForm(); return; }
    if (!open || !rail()) return;
    stop();
    tryClose(t);
  };
  const section = h('section', { class: FACTS_PLACE === 'workspace' ? 'facts-card side-block is-wide' : 'facts-card side-block', 'aria-labelledby': headId, onkeydown: onEscape }, head, panelHead, body);
  let open = false;
  const rail = () => window.matchMedia('(min-width: 1024px)').matches;
  function setOpen(on) {
    open = on;
    section.classList.toggle('is-open', on);
    toggle.setAttribute('aria-expanded', String(on));
    body.hidden = !on;
    onShown(on);
  }
  setOpen(false);
  // As the card: a window narrowed under 1024px while Close had the focus gives it to the head (no focus listener, Г1).
  {
    const mq = window.matchMedia('(min-width: 1024px)');
    let inHead = false;
    panelHead.addEventListener('focusout', (e) => { inHead = !e.relatedTarget && !panelHead.querySelector('.suggest-close').getClientRects().length; });
    mq.addEventListener?.('change', () => {
      const ae = document.activeElement;
      const had = panelHead.contains(ae) || (inHead && (!ae || ae === document.body));
      inHead = false;
      if (section.isConnected && !mq.matches && had) toggle.focus({ preventScroll: true });
    });
  }

  // The body's parts, kept through redraws (what was typed and the focus stay in them).
  // The introduction and the made-up example: words of texts.js only, never the business's data (55-49).
  const howId = `${ids}-how`;
  const intro = h('div', { class: 'facts-intro', id: howId },
    h('h5', { class: 'facts-how-title' }, T.factsHowTitle),
    // 55-56 (owner): three short lines — what and how much, how, the honest line; then the published order, small.
    h('p', { class: 'facts-lead' }, T.factsLead),
    h('p', { class: 'facts-lead facts-how-line' }, T.factsHowLine),
    h('p', { class: 'facts-honest' }, T.factsHonest),
    h('p', { class: 'facts-hint facts-rule' }, T.factsWeekRule));
  const exampleId = `${ids}-example`;
  const exampleCap = `${ids}-example-cap`;
  const exampleShow = h('button', {
    type: 'button', class: 'link facts-example-show', 'aria-expanded': 'false', 'aria-controls': exampleId,
    onclick: () => {
      const on = exampleShow.getAttribute('aria-expanded') !== 'true';
      exampleShow.setAttribute('aria-expanded', String(on));
      example.classList.toggle('is-open', on);
    },
  }, T.factsExampleShow);
  const example = h('div', { class: 'facts-example-box' }, exampleShow,
    h('figure', { class: 'facts-example', id: exampleId, 'aria-labelledby': exampleCap },
      h('figcaption', { class: 'facts-example-cap', id: exampleCap },
        h('span', { class: 'facts-example-tag' }, T.factsExampleTag), ' ', h('span', { class: 'facts-example-note' }, T.factsExampleNote)),
      h('p', { class: 'facts-example-fact' }, `${T.factsExampleFactLabel} `, h('strong', null, T.factsExampleFact)),
      T.factsExampleAnswers.map((x) => h('div', { class: 'facts-example-answer' },
        h('p', { class: 'facts-example-who' }, x.who),
        h('p', { class: 'facts-example-quote' }, x.text),
        h('p', { class: 'facts-example-mark' }, x.mark)))));

  // The overview (what to do now) and the two presses under it.
  const nowLine = h('p', { class: 'facts-now' });
  const nowNotes = h('div', { class: 'facts-now-notes' });
  const overview = h('div', { class: 'facts-overview' }, nowLine, nowNotes);
  const splitLine = h('p', { class: 'facts-split' }); // 55-67: "The assistants disagree about …"
  const goBtn = h('button', { type: 'button', class: 'button button-inline facts-go', onclick: () => goTo(nextToCheck(pidNow())) }, T.factsGoTo);
  const formId = `${ids}-add`;
  const addOpen = h('button', {
    type: 'button', class: 'button button-inline facts-add-open', 'aria-expanded': 'false', 'aria-controls': formId,
    onclick: () => { if (adding) return; if (formOpen) closeForm(); else openForm(); },
  }, T.factsAddOpen);
  const howBtn = h('button', {
    type: 'button', class: 'link facts-how', 'aria-expanded': 'false', 'aria-controls': howId,
    onclick: () => { howOpen = !howOpen; draw(); },
  }, T.factsHow);
  const bar = h('div', { class: 'facts-bar' }, goBtn, addOpen, howBtn);

  const addTitleId = `${ids}-add-title`;
  const addDetailsId = `${ids}-add-details`;
  const addHintId = `${ids}-add-hint`;
  const addExampleId = `${ids}-add-example`;
  const addDetailsHintId = `${ids}-add-details-hint`;
  const ideasId = `${ids}-ideas`;
  const addErr = h('p', { id: `${ids}-add-error`, class: 'field-error facts-error', role: 'alert' });
  const addTitle = h('input', {
    type: 'text', id: addTitleId, class: 'input facts-input', autocomplete: 'off', placeholder: T.factsFactPlaceholder,
    'aria-describedby': `${addHintId} ${addExampleId}`, oninput: () => clearErr(addErr, addTitle),
  });
  const addDetails = h('textarea', { id: addDetailsId, class: 'input facts-input facts-details-input', rows: '2', 'aria-describedby': addDetailsHintId });
  const addExample = h('p', { id: addExampleId, class: 'facts-hint facts-add-example' }, T.factsClear);
  const addButton = h('button', { type: 'submit', class: 'button button-inline facts-add-button' }, T.factsAdd);
  const addCancel = h('button', { type: 'button', class: 'link facts-cancel facts-add-cancel', onclick: () => { if (!adding) closeForm(); } }, T.cancel);
  const addHead = h('h5', { class: 'facts-add-title' }, T.factsAddFirst);
  const addForm = h('form', { class: 'facts-add', id: formId, novalidate: true, onsubmit: (e) => { e.preventDefault(); submitAdd(); } },
    addHead,
    h('label', { for: addTitleId, class: 'field-label own-label facts-label' }, T.factsFactLabel),
    h('p', { id: addHintId, class: 'facts-hint' }, T.factsFactHint), addTitle, addErr, addExample,
    h('div', { class: 'facts-ideas', role: 'group', 'aria-labelledby': ideasId },
      h('p', { id: ideasId, class: 'facts-ideas-title' }, T.factsIdeasTitle),
      h('div', { class: 'facts-ideas-row' }, T.factsIdeas.map((x) => h('button', { type: 'button', class: 'facts-idea', onclick: () => pickIdea(x) }, x.name)))),
    h('label', { for: addDetailsId, class: 'field-label own-label facts-label' }, T.factsDetailsLabel),
    h('p', { id: addDetailsHintId, class: 'facts-hint' }, T.factsDetailsHint), addDetails,
    h('div', { class: 'facts-form-actions' }, addButton, addCancel),
    h('p', { class: 'facts-hint facts-add-note' }, T.factsAddNote));
  // The last write's line; `quiet`: for screen readers only (its words are shown where the owner is looking).
  const setStatus = (words, quiet = false) => {
    status.classList.toggle('sr-only', quiet);
    if (status.textContent !== words) status.textContent = words;
  };
  const listBox = h('div', { class: 'facts-list-box' });
  const wkFull = new Set();
  // 55-63 (review): the full list of facts — edit, delete, waiting answers, past Right/Wrong, the website check — folded
  // at the bottom, closed at first; the check above stays the main thing.
  const allCount = h('span', { class: 'facts-all-n' });
  const allBox = h('details', { class: 'facts-all' },
    h('summary', { class: 'facts-all-title' }, T.factsAllTitle, ' ', allCount),
    h('p', { class: 'facts-all-hint' }, T.factsAllHint));
  const check = h('button', { type: 'button', class: 'link facts-check', onclick: () => press() }, T.factsCheckAgain);
  const checkErr = h('p', { class: 'facts-check-error', role: 'alert' });
  const foot = h('div', { class: 'facts-foot' },
    h('p', { class: 'facts-still' }, h('span', null, T.factsStillWaiting), h('span', { class: 'facts-dot', 'aria-hidden': 'true' }, ' · '), check),
    h('p', { class: 'facts-foot-note' }, T.factsCheckNote), checkErr);
  const lookedLine = h('p', { class: 'facts-looked', tabindex: '-1' }, T.factsNoneNew);
  let errBox = null;
  // The error line under a field (role=alert, tied to the field, the focus in it unless `focus` is false — a slow reply
  // whose owner has moved on; the next keystroke clears it).
  // 55-49: its id joins and leaves the field's own hints (aria-describedby).
  const describers = (input) => (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
  function fieldErr(line, input, msg, focus = true) {
    replace(line, msg);
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', [line.id, ...describers(input).filter((x) => x !== line.id)].join(' '));
    if (focus) input.focus({ preventScroll: true });
  }
  function clearErr(line, input) {
    if (!line.textContent) return;
    replace(line);
    input.removeAttribute('aria-invalid');
    const rest = describers(input).filter((x) => x !== line.id);
    if (rest.length) input.setAttribute('aria-describedby', rest.join(' ')); else input.removeAttribute('aria-describedby');
  }
  const lock = (b, on) => { if (on) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); };
  const locked = (b) => b?.getAttribute('aria-disabled') === 'true';

  // The data, for the whole page (the two lists are the company's; each business is a filter of them).
  let facts = null; // GET /facts rows with an integer id; null until the first reply
  let checkings = []; // GET /fact_checkings rows with an integer id
  let loadErr = null; // the first load failed (drawn until a Try again brings the lists)
  let errSeq = 0; // failures drawn (one drawn again is a new alert)
  let gone = false; // GET /facts answered 404: a backend without 1.7.0
  let loading = false; // the two GETs of a load on their way
  let again = false; // a load asked for while one was on its way: once more after it
  let reading = false; // a GET /fact_checkings on its way
  let asked = null; // a press waits for that one's reply: { pid, before: its answers to check } (its button locked meanwhile)
  let pressFailed = null; // the last pressed one failed (until a read or a load succeeds)
  const wrote = new Set(); // facts this page POSTed (factsAwaiting's `wrote`)
  const noComment = new Set(); // checkings this page judged "Wrong" with no comment (factAssistants' `noComment`)
  const windows = new Map(); // business id → when its window opened
  // Writes against reads (judgement call 55-44, review of step 2): one counter for every read or load sent and every
  // write's reply landed; `pinned`: `f<id>` / `c<id>` → { kind, id, row (null: deleted), at } — the page's copy of a row
  // it wrote, laid over the rows of any reply sent before `at`; `factsAt` / `checkingsAt`: the counter of the reply whose
  // rows are shown (an older one is left out); `newSince`: adds whose reply named no id — the ids a later load brings
  // for that business that were not there before are the page's own writes.
  let tick = 0;
  const pinned = new Map();
  let factsAt = 0;
  let checkingsAt = 0;
  const newSince = [];
  const pin = (kind, id, row) => pinned.set(`${kind}${id}`, { kind, id, row, at: ++tick });
  const overlay = (kind, rows, sent) => {
    let out = rows;
    for (const [k, p] of pinned) {
      if (p.kind !== kind) continue;
      if (p.at < sent) { pinned.delete(k); continue; }
      const has = out.some((x) => x.id === p.id);
      if (p.row === null) out = out.filter((x) => x.id !== p.id);
      else if (has) out = out.map((x) => (x.id === p.id ? p.row : x));
      else if (kind === 'f') out = [...out, p.row];
    }
    return out;
  };
  let timer = null;
  const stopTimer = () => { clearTimeout(timer); timer = null; };
  const pidNow = () => place()?.id ?? null;
  const mine = (pid) => (facts || []).filter((f) => f.place_id === pid).sort((a, b) => b.id - a.id);
  const windowOpen = (pid) => windows.has(pid) && Date.now() - windows.get(pid) < FACT_WINDOW_MS;
  const awaiting = (pid) => factsAwaiting(mine(pid), checkings, llms, { wrote });
  const tallyOf = (list) => factsTally(list, checkings, llms, { wrote });
  // The answers of business `pid` still without a verdict, by checking id (a check's news: the ids it brought).
  const toCheckIds = (pid) => new Set(mine(pid).flatMap((f) => factAssistants(f, checkings, llms))
    .filter((a) => a.state === 'answered' && a.verdict === null).map((a) => a.checking.id));

  // The next check, for the business on screen, while something is awaited: FACT_EVERY_MS after the last read or write
  // while its window is open, FACT_SLOW_MS after it; one timer at a time, never while a read is on its way, never in a
  // hidden tab. The draw of the first check after the window brings "Some answers have not come. · Look for new answers".
  const schedule = () => {
    const pid = pidNow();
    if (timer || reading || loading || gone || facts === null || !alive() || pid == null || !awaiting(pid)) return;
    timer = setTimeout(() => {
      timer = null;
      if (!alive() || pidNow() !== pid) return;
      if (!awaiting(pid)) return draw();
      if (document.hidden) return schedule();
      read(pid, false);
    }, windowOpen(pid) ? FACT_EVERY_MS : FACT_SLOW_MS);
  };
  // One GET /fact_checkings: a check (`pressed` false) or a press of "Look for new answers".
  function read(pid, pressed) {
    if (reading || loading) return;
    reading = true;
    stopTimer();
    const before = toCheckIds(pid);
    if (pressed) ask(pid);
    const sent = ++tick;
    draw();
    api('GET', factCheckingsPath()).then((r) => ({ data: r.data }), (err) => ({ err })).then(({ data, err }) => {
      reading = false;
      const by = asked;
      asked = null;
      if (!alive()) return;
      if (err) {
        if (err?.isAuth) return;
        if (!(err instanceof ApiError)) console.error(err);
        if (by && by.pid === pidNow()) pressFailed = err;
      } else {
        // Any read that succeeds ends a pressed one's failure (review of step 2: the line no longer outlives it).
        pressFailed = null;
        if (sent > checkingsAt) { checkings = overlay('c', records(data), sent); checkingsAt = sent; }
      }
      const had = document.activeElement === check;
      const now = pidNow();
      const was = by && by.pid === now ? by.before : now === pid ? before : null;
      if (!err && was) {
        const n = [...toCheckIds(now)].filter((id) => !was.has(id)).length;
        // News: the line of the last write ("Added … will be asked") is over.
        if (n) { looked = null; setStatus(''); onNews(n); } else if (by && by.pid === now) {
          // 55-49: a press that brought nothing says so where its button was: the line takes the focus (and is heard);
          // the owner gone elsewhere — the status line, for readers.
          looked = now;
          if (!had) setStatus(T.factsNoneNew, true);
        }
      }
      draw();
      // Its button gone with its line: the focus to the item. Below 1024px the panel opens under the item, which may
      // be far above a long panel's end: the page scrolls to it (review of step 2); beside the menu it is in view.
      if (!had || check.isConnected) return;
      if (lookedLine.isConnected) { lookedLine.focus({ preventScroll: true }); lookedLine.scrollIntoView({ block: 'nearest' }); } else toggle.focus(rail() ? { preventScroll: true } : undefined);
    });
  }
  const ask = (pid) => {
    asked = { pid, before: toCheckIds(pid) };
    pressFailed = null;
    looked = null;
    setStatus('');
  };
  // "Look for new answers": one read for the business on screen, and its window opens again.
  // Its line goes once the window is open again: the focus goes to the item.
  function press() {
    const pid = pidNow();
    if (pid == null || loading || locked(check)) return;
    windows.set(pid, Date.now());
    // 55-47: a check of the page's own on its way (one a minute after the window) serves the press as well.
    // Its reply answers the press (review of 55-49).
    if (reading) { ask(pid); return draw(); }
    read(pid, true);
  }
  // The two lists (the page's first load, Try again, or a write whose reply had no usable record). A failure of a first
  // load is drawn; later, what is shown stays. Asked for while one is on its way: once more after it (its snapshot may
  // be from before the write that asked).
  function load() {
    if (gone) return;
    if (loading) { again = true; return; }
    loading = true;
    stopTimer();
    const sent = ++tick;
    draw();
    const get = (path) => api('GET', path).then((r) => ({ data: r.data }), (err) => ({ err }));
    Promise.all([get(factsPath()), get(factCheckingsPath())]).then(([f, c]) => {
      loading = false;
      if (!alive()) return;
      if (f.err?.isAuth || c.err?.isAuth) return;
      for (const x of [f.err, c.err]) if (x && !(x instanceof ApiError)) console.error(x);
      if (f.err?.status === 404) {
        // Judgement call 55-44: a backend without 1.7.0 — no item, nothing said, no request again.
        gone = true;
        stopTimer();
        replace(slot);
        return;
      }
      const err = f.err || c.err;
      const had = !!errBox && errBox.contains(document.activeElement);
      if (err) {
        if (facts === null) { loadErr = err; errSeq += 1; }
      } else {
        if (sent > factsAt) { facts = overlay('f', records(f.data), sent); factsAt = sent; }
        if (sent > checkingsAt) { checkings = overlay('c', records(c.data), sent); checkingsAt = sent; }
        loadErr = null;
        pressFailed = null;
        // An add whose reply named no id: the new ids of its business are the page's own.
        for (let i = newSince.length - 1; i >= 0; i--) {
          const n = newSince[i];
          if (n.at > sent) continue;
          for (const x of mine(n.pid)) if (!n.known.has(x.id)) { wrote.add(x.id); openSet(n.pid).add(x.id); }
          newSince.splice(i, 1);
        }
      }
      const pid = pidNow();
      if (facts !== null && pid != null && !windows.has(pid)) windows.set(pid, Date.now());
      draw();
      // Try again gone with the failure: the focus goes to the item, never to the page.
      if (had && !body.contains(document.activeElement)) (errBox?.isConnected ? errBox.querySelector('button') : toggle).focus({ preventScroll: true });
      if (again) { again = false; load(); }
    });
  }
  // After the page's own POST or PATCH of a fact: the page's copy (factAfterWrite) in place of the one before, pinned
  // over older replies. `asked` (a POST: the assistants are being asked): its id among the written ones and the window
  // of its business opened again; an edit asks nobody (backend's answer 128). `sure` false (a reply with no usable
  // record): both lists read again.
  function wroteFact(pid, row, sure, asked) {
    if (row) {
      const i = facts.findIndex((x) => x.id === row.id);
      if (i >= 0) facts[i] = row; else facts.push(row);
      // Check of 55-62: a fact changed (here or in its editor) makes its answers "earlier": a mark held on one of them
      // would judge the old words and is no longer on a card, so it is dropped.
      if (i >= 0) for (const a of factAssistants(row, checkings, llms, { noComment })) if (a.checking) held.delete(a.checking.id);
      pin('f', row.id, row);
      if (asked) { wrote.add(row.id); openSet(pid).add(row.id); }
    }
    if (asked) { windows.set(pid, Date.now()); stopTimer(); }
    if (!sure) load();
  }
  // Each business's own panel state while another is on screen: { title, details, formOpen, idea, confirming }
  // (`kept`; the editors are kept by fact), and the line of a write that settled meanwhile (`notes`: { words, quiet }), said when its business comes back.
  const kept = new Map();
  const notes = new Map();
  // A write's line: on its own business only (said now, or when that business comes back).
  const say = (pid, words, quiet = false) => { if (pidNow() === pid) setStatus(words, quiet); else notes.set(pid, { words, quiet }); };
  // A write settled while its business was not on screen: its question leaves that business's kept state.
  const unkeep = (pid, key, obj) => { const k = kept.get(pid); if (k && k[key] === obj) k[key] = null; };
  // Whether a write's reply may move the focus: it is still in `from` (the row, fact or form that started the write),
  // or nowhere (the body, or a node a redraw removed); anywhere else the owner has moved on (review of step 2).
  const stillAt = (from) => {
    const ae = document.activeElement;
    return !ae || ae === document.body || !ae.isConnected || (!!from && from.contains(ae));
  };

  // The panel's own states, kept by id across redraws.
  let adding = false;
  const editors = new Map(); // fact id → { id, form, title, details, err, save, cancel, busy } (its text stays until Save or Cancel)
  let confirming = null; // { id, pid, busy, err, said }
  const rowState = new Map(); // checking id → { changing, commenting, sending, err, said, open, field }
  const stateOf = (cid) => {
    if (!rowState.has(cid)) rowState.set(cid, { changing: false, commenting: false, sending: null, err: '', said: false, open: false, field: null });
    return rowState.get(cid);
  };
  // 55-49, page memory only: the facts open (business id → fact ids), the prompts open (fact ids), the add form, the
  // introduction under "How this works", the idea whose example the form shows, "Saved …" under a fact's details (until
  // the next write), the business whose last pressed look brought nothing.
  const openFacts = new Map();
  const openSet = (pid) => { if (!openFacts.has(pid)) openFacts.set(pid, new Set()); return openFacts.get(pid); };
  const askedOpen = new Set();
  let formOpen = false;
  let howOpen = false;
  let idea = null;
  let notice = null; // { id, words }
  let looked = null;
  // A write of the panel's own goes out: the lines of the one before go.
  const newWrite = () => { setStatus(''); notice = null; looked = null; };
  const focusKey = (k) => {
    const el = col.querySelector(`[data-fk="${k}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    el.scrollIntoView({ block: 'nearest' });
  };
  // What the owner has the focus in (an answer, else a fact; in view) stays where it is in the window while `change` changes the
  // page above or inside it (review of 55-49): the one that scrolls, the body beside the menu or the page, makes up the
  // difference.
  function steady(change) {
    const ae = document.activeElement;
    const row = open && ae && listBox.contains(ae) ? ae.closest('li.facts-answer[data-check], li.facts-item') : null;
    if (!row) return change();
    const key = row.dataset.check ? `li.facts-answer[data-check="${row.dataset.check}"]` : `li.facts-item[data-fact="${row.dataset.fact}"]`;
    const { top, bottom } = row.getBoundingClientRect();
    // Scrolled out of view: what is read instead stays by the scroll's own place.
    if (bottom <= 0 || top >= window.innerHeight) return change();
    change();
    const to = listBox.querySelector(key);
    const by = to ? to.getBoundingClientRect().top - top : 0;
    if (Math.abs(by) >= 1) (rail() ? body : window).scrollBy(0, by);
  }
  const rewrite = () => steady(() => { newWrite(); draw(); });
  // A failure inside a folded fact: the fact opens, so its line is seen (and heard).
  function showFact(fid) {
    const f = (facts || []).find((x) => x.id === fid);
    if (!f) return;
    if (f.place_id === pidNow()) setFactOpen(fid, true); else openSet(f.place_id).add(fid);
  }
  const factLi = (fid) => listBox.querySelector(`li.facts-item[data-fact="${fid}"]`);
  // A fact opened or folded: its body shown or hidden in place (the list is not built again).
  function setFactOpen(fid, on) {
    const pid = pidNow();
    if (on) openSet(pid).add(fid); else openSet(pid).delete(fid);
    const li = factLi(fid);
    if (!li) return;
    li.querySelector('.facts-fact-head').setAttribute('aria-expanded', String(on));
    li.querySelector('.facts-fact-body').hidden = !on;
    if (on) clampAll();
  }
  const unchecked = (f) => factAssistants(f, checkings, llms).find((a) => a.state === 'answered' && a.verdict === null) ?? null;
  // The next answer to check: from the top of the list, or (`after` a fact) the facts under it, then from the top.
  function nextToCheck(pid, after = null) {
    const list = mine(pid);
    const i = list.findIndex((f) => f.id === after);
    for (const f of [...list.slice(i + 1), ...list.slice(0, Math.max(i, 0))]) {
      const a = unchecked(f);
      if (a) return { f, cid: a.checking.id };
    }
    return null;
  }
  // Its fact opened, the focus on the assistant's name, at the top of the view.
  function goTo(next) {
    if (!next) return;
    allBox.open = true;
    setFactOpen(next.f.id, true);
    const who = listBox.querySelector(`[data-fk="who-${next.cid}"]`);
    who?.focus({ preventScroll: true });
    who?.scrollIntoView({ block: 'start' });
  }
  function openForm() {
    formOpen = true;
    draw();
    addTitle.focus();
  }
  // The text stays in the form (page memory).
  function closeForm() {
    formOpen = false;
    clearErr(addErr, addTitle);
    draw();
    addOpen.focus({ preventScroll: true });
    addOpen.scrollIntoView({ block: 'nearest' });
  }
  const paintIdea = () => {
    const words = idea ? T.factsIdeaExample(idea.example) : T.factsClear;
    if (addExample.textContent !== words) addExample.textContent = words;
  };
  // An idea's press: its start in an empty field (or over another unfinished start), never over the owner's words; its
  // example shown; the focus in the field, the caret at its end. Nothing is sent or stored.
  function pickIdea(x) {
    if (adding) return;
    idea = x;
    paintIdea();
    if (!addTitle.value.trim() || factIdea(addTitle.value)) { addTitle.value = x.start; clearErr(addErr, addTitle); }
    addTitle.focus();
    addTitle.setSelectionRange(addTitle.value.length, addTitle.value.length);
  }

  async function submitAdd() {
    if (adding) return;
    const pid = pidNow();
    const req = factBody({ title: addTitle.value, description: addDetails.value, placeId: pid });
    if (!req) return fieldErr(addErr, addTitle, T.factsBlank);
    const start = factIdea(addTitle.value);
    if (start) {
      // Its example stands right under the error line (and in the field's description).
      idea = start;
      paintIdea();
      return fieldErr(addErr, addTitle, T.factsUnfinished);
    }
    adding = true;
    newWrite();
    paintAdd();
    const known = new Set(mine(pid).map((x) => x.id));
    let data = null;
    let err = null;
    try {
      ({ data } = await api('POST', factsPath(), req));
    } catch (x) {
      err = x;
    }
    adding = false;
    if (!alive()) return;
    paintAdd();
    const here = pidNow() === pid;
    if (err) {
      if (err?.isAuth) return;
      if (!(err instanceof ApiError)) console.error(err);
      // A 422: the server's words under the field, with their subject ("Title has already been taken": anyError); any
      // other failure there too (55-49: where the owner is looking). Its business no longer on screen: said on the status
      // line when it comes back, its text kept in its own form.
      const words = err.status === 422 ? anyError(err) || T.factsCouldntAdd : `${T.factsCouldntAdd}${err.status === 0 ? ` ${T.checkConnection}` : ''}`;
      if (!here) return notes.set(pid, { words, quiet: false });
      if (!formOpen && mine(pid).length) { formOpen = true; draw(); }
      return fieldErr(addErr, addTitle, words, stillAt(addForm));
    }
    // Judgement call 55-44 (review of step 2): a reply that is not a usable fact (an id alone, 204) — what was sent
    // stands in and both lists are read again; with no id at all, the reload's new ids of this business are the page's.
    const { row, sure } = factAfterWrite(null, req.fact, data);
    if (!row) newSince.push({ pid, known, at: tick });
    const go = here && stillAt(addForm);
    // The text sent leaves the form of the business it was sent for, whatever business is on screen now.
    if (here) {
      addTitle.value = '';
      addDetails.value = '';
      formOpen = false;
      howOpen = false;
      idea = null;
      paintIdea();
    } else {
      const k = kept.get(pid);
      if (k) { k.title = ''; k.details = ''; k.formOpen = false; k.idea = null; }
    }
    wroteFact(pid, row, sure, true);
    say(pid, T.factsAdded(req.fact.title));
    draw();
    // The form folds (with no fact known yet — a reply without one — it stays until the reload brings it).
    if (!go || !addOpen.isConnected) return;
    addOpen.focus({ preventScroll: true });
    // Under 1024px the page scrolls, and the tall form is gone: its start (the item, "Added …", the new fact) in view.
    if (rail()) body.scrollTop = 0; else toggle.scrollIntoView({ block: 'start' });
  }
  const paintAdd = () => {
    addButton.textContent = adding ? T.factsAdding : T.factsAdd;
    lock(addButton, adding);
    lock(addCancel, adding);
  };

  function startEdit(fid) {
    const f = (facts || []).find((x) => x.id === fid);
    if (!f || editors.has(fid) || confirming?.busy) return;
    confirming = null;
    steady(() => setStatus(''));
    const tId = `${ids}-edit-title-${fid}`;
    const dId = `${ids}-edit-details-${fid}`;
    const err = h('p', { id: `${ids}-edit-error-${fid}`, class: 'field-error facts-error', role: 'alert' });
    const title = h('input', {
      type: 'text', id: tId, class: 'input facts-input', autocomplete: 'off', value: text(f.title), 'data-fk': `edit-title-${fid}`, oninput: () => clearErr(err, title),
    });
    const details = h('textarea', {
      id: dId, class: 'input facts-input facts-details-input', rows: '2', 'data-fk': `edit-details-${fid}`,
    });
    details.value = text(f.description);
    const save = h('button', { type: 'submit', class: 'button button-secondary button-inline facts-save', 'data-fk': `save-${fid}` }, T.factsSave);
    const cancel = h('button', { type: 'button', class: 'link facts-cancel', 'data-fk': `edit-cancel-${fid}`, onclick: () => { if (!editors.get(fid)?.busy) cancelEdit(fid); } }, T.cancel);
    const form = h('form', { class: 'facts-edit', novalidate: true, onsubmit: (e) => { e.preventDefault(); submitEdit(fid); } },
      h('label', { for: tId, class: 'field-label own-label facts-label' }, T.factsFactLabel), title, err,
      h('label', { for: dId, class: 'field-label own-label facts-label' }, T.factsDetailsLabel), details,
      h('p', { class: 'facts-edit-note' }, T.factsEditNote),
      h('div', { class: 'facts-form-actions' }, save, cancel));
    editors.set(fid, { id: fid, form, title, details, err, save, cancel, busy: false });
    draw();
    title.focus({ preventScroll: true });
    title.select();
  }
  function cancelEdit(fid) {
    editors.delete(fid);
    draw();
    focusKey(`edit-${fid}`);
  }
  async function submitEdit(fid) {
    const e = editors.get(fid);
    if (!e || e.busy) return;
    const f = (facts || []).find((x) => x.id === e.id);
    if (!f) return cancelEdit(fid);
    // Judgement call 55-44, amended: nothing changed (a stored null and "" equal) — nothing sent, no new round.
    if (factUnchanged(f, { title: e.title.value, description: e.details.value })) return cancelEdit(fid);
    const pid = f.place_id;
    const req = factBody({ title: e.title.value, description: e.details.value, placeId: pid });
    const path = factPath(f.id);
    if (!req) return fieldErr(e.err, e.title, T.factsBlank);
    if (!path) return;
    e.busy = true;
    rewrite();
    let data = null;
    let err = null;
    try {
      ({ data } = await api('PATCH', path, req));
    } catch (x) {
      err = x;
    }
    e.busy = false;
    if (!alive()) return;
    const here = pidNow() === pid;
    if (err) {
      if (err?.isAuth) return;
      if (!(err instanceof ApiError)) console.error(err);
      const words = err.status === 422 ? anyError(err) || T.factsCouldntSave
        : `${T.factsCouldntSave}${err.status === 0 ? ` ${T.checkConnection}` : ''}`;
      // The editor (on screen, or kept for its business) shows the failure under its field; the focus goes there only
      // when it is still in the editor, or nowhere.
      const go = here && stillAt(e.form);
      showFact(fid);
      draw();
      return fieldErr(e.err, e.title, words, go);
    }
    // Judgement call 55-44 (review of step 2): a reply that is not a usable fact — what was sent stands in, with a
    // provisional updated_at after its rows (they read "answered before the last edit"), and both lists are read again.
    const { row, sure } = factAfterWrite(f, req.fact, data, checkings);
    const go = here && stillAt(factLi(f.id));
    wroteFact(pid, row, sure, false);
    if (editors.get(fid) === e) editors.delete(fid);
    // 55-49: readers hear it from the status line; it is shown under the fact's details, where the owner is.
    const saved = T.factsSaved(req.fact.title);
    notice = { id: f.id, words: saved };
    say(pid, saved, true);
    draw();
    if (go) focusKey(`edit-${f.id}`);
  }

  function startDelete(fid) {
    if (editors.get(fid)?.busy || confirming?.busy) return;
    const f = (facts || []).find((x) => x.id === fid);
    steady(() => setStatus(''));
    confirming = { id: fid, pid: f?.place_id ?? null, busy: false, err: '', said: false };
    draw();
    // The safe answer has the focus (as the questions editor's "Keep it").
    focusKey(`delete-no-${fid}`);
  }
  function keepFact() {
    const id = confirming?.id;
    confirming = null;
    draw();
    focusKey(`delete-${id}`);
  }
  async function sendDelete(fid) {
    const c = confirming;
    const f = (facts || []).find((x) => x.id === fid);
    const path = factPath(fid);
    if (!c || c.busy || c.id !== fid || !f || !path) return;
    const pid = f.place_id;
    c.busy = true;
    c.err = '';
    rewrite();
    let err = null;
    try {
      await api('DELETE', path);
    } catch (x) {
      err = x;
    }
    c.busy = false;
    if (!alive()) return;
    const here = pidNow() === pid;
    // Judgement call 55-44: a 404 — removed elsewhere — goes from the page as a deleted one does.
    if (err && err.status !== 404) {
      if (err?.isAuth) return;
      if (!(err instanceof ApiError)) console.error(err);
      // The question (on screen, or kept for its business) says it once it is drawn.
      c.err = `${T.factsCouldntDelete}${err.status === 0 ? ` ${T.checkConnection}` : ''}`;
      c.said = false;
      showFact(fid);
      return draw();
    }
    const order = mine(pid).map((x) => x.id);
    const go = here && stillAt(factLi(fid));
    facts = facts.filter((x) => x.id !== fid);
    editors.delete(fid);
    checkings = checkings.filter((x) => x.fact_id !== fid);
    pin('f', fid, null);
    if (confirming === c) confirming = null;
    unkeep(pid, 'confirming', c);
    say(pid, T.factsDeleted(text(f.title)));
    draw();
    if (!go) return;
    // The focus goes to the next fact (its head: the fact may be folded), else the one before, else the add field.
    const i = order.indexOf(fid);
    const next = order[i + 1] ?? order[i - 1];
    if (next != null) focusKey(`fact-${next}`); else addTitle.focus();
  }

  function startWrong(cid) {
    const st = stateOf(cid);
    if (st.sending) return;
    st.commenting = true;
    st.err = '';
    draw();
    st.field?.area.focus({ preventScroll: true });
  }
  function cancelWrong(cid) {
    const st = stateOf(cid);
    st.commenting = false;
    st.field = null;
    draw();
    focusKey(`wrong-${cid}`);
  }
  // "Change" pressed and left: the mark stands.
  function cancelChange(cid) {
    stateOf(cid).changing = false;
    draw();
    focusKey(`change-${cid}`);
  }
  async function sendVerdict(cid, verdict, comment = '', { keepalive = false } = {}) {
    const st = stateOf(cid);
    // A note shown before and sent away blank stays on the server (answer 129): it stays on the page too.
    const keptNote = st.field?.old;
    const path = factCheckingPath(cid);
    const req = factVerdictBody(verdict, comment);
    if (st.sending || !path || !req) return;
    st.sending = verdict;
    st.err = '';
    rewrite();
    let data = null;
    let err = null;
    try {
      ({ data } = await api('PATCH', path, req, { keepalive }));
    } catch (x) {
      err = x;
    }
    st.sending = null;
    if (!alive()) return;
    if (err) {
      if (err?.isAuth) return;
      if (!(err instanceof ApiError)) console.error(err);
      st.err = err.status === 422 ? anyError(err) || T.factsCouldntSend : `${T.factsCouldntSend}${err.status === 0 ? ` ${T.checkConnection}` : ''}`;
      st.said = false;
      const row = checkings.find((x) => x.id === cid);
      if (row) showFact(row.fact_id);
      return draw();
    }
    // The page's copy with the verdict (checkingAfterVerdict: the reply's status only when it is one of the two; judgement
    // call 55-44, review of step 2), pinned over any read sent before this reply landed.
    const i = checkings.findIndex((x) => x.id === cid);
    if (i >= 0) {
      checkings[i] = checkingAfterVerdict(checkings[i], data, verdict, req.comment);
      pin('c', cid, checkings[i]);
    }
    if (verdict === 'rejected' && !req.comment && !keptNote) noComment.add(cid); else noComment.delete(cid);
    st.changing = false;
    st.commenting = false;
    st.field = null;
    const go = stillAt(listBox.querySelector(`li.facts-answer[data-check="${cid}"]`));
    draw();
    if (go) focusKey(`change-${cid}`);
  }

  // The answer boxes cut at about 8 lines get "Read all" (measured while the panel is open and in the page).
  // Review of step 2: while a box is cut, what can take the focus inside it (mdView's table regions, tabindex 0) leaves
  // the tab order — a focused table in the clipped box was out of sight and scrolled the box, hiding the answer's start;
  // Read all gives it back. The text stays readable by screen readers (never inert). A cut box is kept at its top.
  const tabbable = (box, on) => { for (const t of box.querySelectorAll('.md-table')) t.tabIndex = on ? 0 : -1; };
  const clampAll = () => {
    if (!open || !listBox.isConnected) return;
    for (const box of listBox.querySelectorAll('.facts-text')) {
      const more = box.nextElementSibling;
      if (!more?.classList.contains('facts-more')) continue;
      if (box.classList.contains('is-open')) { more.hidden = false; box.classList.remove('is-cut'); tabbable(box, true); continue; }
      if (box.scrollTop) box.scrollTop = 0;
      const cut = box.scrollHeight > box.clientHeight + 1;
      more.hidden = !cut;
      box.classList.toggle('is-cut', cut);
      tabbable(box, !cut);
    }
  };
  if (typeof ResizeObserver === 'function') new ResizeObserver(() => clampAll()).observe(listBox);

  // 55-67: "Prices in this answer: £25–30 · your fact: £19.50 · different price" — only when both name a £ price.
  const priceLine = (factText, answer) => {
    const pc = priceCheck(factText, answer);
    return pc ? h('p', { class: 'facts-price' }, h('span', null, T.factsPriceAi(pc.ai)),
      h('span', { class: 'facts-dot', 'aria-hidden': 'true' }, ' · '), h('span', { class: 'sr-only' }, ', '), h('span', null, T.factsPriceMine(pc.mine)),
      h('span', { class: 'facts-dot', 'aria-hidden': 'true' }, ' · '), h('span', { class: 'sr-only' }, ', '),
      h('strong', { class: pc.same ? 'facts-price-same' : 'facts-price-differ' }, pc.same ? T.factsPriceSame : T.factsPriceDiffer)) : null;
  };
  // One assistant's row of a fact.
  const answerItem = (a, waits, f = null) => {
    const who = nameOf(a.llm);
    // An answered row's name takes the focus from "Go to the next answer" and "Next" (never from Tab).
    const whoLine = (state) => h('p', a.state === 'answered' ? { class: 'facts-who', tabindex: '-1', 'data-fk': `who-${a.checking.id}` } : { class: 'facts-who' }, llmMark(a.llm, active), h('span', { class: 'facts-who-name' }, who),
      state ? [h('span', { class: 'facts-dot', 'aria-hidden': 'true' }, ' · '), h('span', { class: 'sr-only' }, ', '), h('span', { class: 'facts-who-state' }, state)] : null);
    if (a.state !== 'answered') {
      return h('li', { class: 'facts-answer is-waiting', 'data-llm': String(a.llm.id) }, whoLine(waits ? T.factsWaiting : T.factsNoAnswer));
    }
    const cid = a.checking.id;
    const st = stateOf(cid);
    const textId = `${ids}-text-${cid}`;
    // A click on a table in a cut box still focuses it, and the browser would scroll the clipped box: kept at its top.
    const box = h('div', {
      id: textId, class: st.open ? 'facts-text is-open' : 'facts-text',
      onscroll: () => { if (!box.classList.contains('is-open') && box.scrollTop) box.scrollTop = 0; },
    }, mdView(mdBlocks(a.checking.response.response_text), { headBase: 6 }));
    const more = h('button', {
      type: 'button', class: 'link facts-more', 'data-fk': `more-${cid}`, 'aria-expanded': String(st.open), 'aria-controls': textId, hidden: !st.open,
      onclick: () => {
        st.open = !st.open;
        box.classList.toggle('is-open', st.open);
        more.setAttribute('aria-expanded', String(st.open));
        more.textContent = st.open ? T.factsShowLess : T.factsReadAll;
        clampAll();
      },
    }, st.open ? T.factsShowLess : T.factsReadAll);
    let verdict;
    if (st.commenting) {
      if (!st.field) {
        const areaId = `${ids}-comment-${cid}`;
        const hintId = `${ids}-comment-hint-${cid}`;
        const area = h('textarea', { id: areaId, class: 'input facts-input facts-comment-input', rows: '2', 'data-fk': `comment-${cid}`, 'aria-describedby': hintId });
        // Changing a "wrong" that has a note: the note is there to be changed (answer 129: the backend has no way to clear it).
        area.value = a.comment ?? '';
        const send = h('button', { type: 'submit', class: 'button button-secondary button-inline facts-send', 'data-fk': `send-${cid}` }, T.factsSend);
        const cancel = h('button', { type: 'button', class: 'link facts-cancel', 'data-fk': `cancel-${cid}`, onclick: () => { if (!st.sending) cancelWrong(cid); } }, T.cancel);
        const form = h('form', { class: 'facts-comment', novalidate: true, onsubmit: (e) => { e.preventDefault(); if (a.verdict) sendVerdict(cid, 'rejected', area.value); else { st.commenting = false; st.field = null; holdMark(cid, 'rejected', 'l-', area.value); } } },
          h('label', { for: areaId, class: 'field-label own-label facts-label' }, T.factsCommentLabel),
          h('p', { id: hintId, class: 'facts-hint' }, a.comment ? `${T.factsCommentHint} ${T.factsCommentOld}` : T.factsCommentHint), area,
          h('div', { class: 'facts-form-actions' }, send, cancel));
        st.field = { form, area, send, cancel, old: a.comment };
      }
      st.field.send.textContent = st.sending ? T.factsSending : T.factsSend;
      lock(st.field.send, !!st.sending);
      lock(st.field.cancel, !!st.sending);
      verdict = st.field.form;
    } else if (held.has(cid)) {
      verdict = heldLine(cid, who, 'l-');
    } else if (a.verdict && !st.changing) {
      // Review of step 2: Change's name is its aria-label, so the verdict given (and the comment quoted) are its
      // description — after Correct or Send the focus lands on Change, and a screen reader hears what was saved.
      const markedId = `${ids}-marked-${cid}`;
      const quoteId = `${ids}-quote-${cid}`;
      verdict = [h('p', { class: 'facts-marked' }, h('span', { id: markedId }, a.verdict === 'approved' ? T.factsMarkedCorrect : T.factsMarkedWrong),
        h('span', { class: 'facts-dot', 'aria-hidden': 'true' }, ' · '),
        h('button', {
          type: 'button', class: 'link facts-change', 'data-fk': `change-${cid}`, 'aria-label': T.factsChangeLabel(who),
          'aria-describedby': a.comment ? `${markedId} ${quoteId}` : markedId,
          onclick: () => { st.changing = true; st.err = ''; draw(); focusKey(`correct-${cid}`); },
        }, T.factsChange)),
      a.comment ? h('blockquote', { id: quoteId, class: 'facts-comment-quote', lang: langOf(a.comment) }, a.comment) : null];
    } else {
      const sending = st.sending === 'approved';
      const matchId = `${ids}-match-${cid}`;
      verdict = h('div', { class: 'facts-match', role: 'group', 'aria-labelledby': matchId },
        a.verdict ? h('p', { class: 'facts-hint facts-now-marked' }, a.verdict === 'approved' ? T.factsNowCorrect : T.factsNowWrong) : null,
        h('p', { class: 'facts-match-ask', id: matchId }, T.factsMatch(who)),
        h('div', { class: 'facts-verdict-buttons' },
        h('button', {
          type: 'button', class: 'button button-secondary button-inline facts-correct', 'data-fk': `correct-${cid}`,
          // While its PATCH is on its way the button's name is what it shows ("Saving…", WCAG 2.5.3).
          'aria-label': sending ? null : T.factsCorrectLabel(who), 'aria-disabled': st.sending ? 'true' : null,
          // 55-55: a first mark is held for Undo (holdMark); a change of a saved mark is sent at once.
          onclick: (e) => { if (!locked(e.currentTarget)) { if (a.verdict) sendVerdict(cid, 'approved'); else holdMark(cid, 'approved', 'l-'); } },
        }, sending ? T.factsSending : T.factsCorrect),
        h('button', {
          type: 'button', class: 'button button-secondary button-inline facts-wrong', 'data-fk': `wrong-${cid}`,
          'aria-label': T.factsWrongLabel(who), 'aria-disabled': st.sending ? 'true' : null,
          onclick: (e) => { if (!locked(e.currentTarget)) startWrong(cid); },
        }, T.factsWrong),
        a.verdict ? h('button', {
          type: 'button', class: 'link facts-cancel facts-change-cancel', 'data-fk': `change-cancel-${cid}`, 'aria-disabled': st.sending ? 'true' : null,
          onclick: () => { if (!st.sending) cancelChange(cid); },
        }, T.cancel) : null));
    }
    // A failure is an alert once, when it comes (a later redraw shows it without saying it again).
    const err = st.err ? h('p', { class: 'field-error facts-error', role: st.said ? null : 'alert' }, st.err) : null;
    st.said = !!st.err;
    return h('li', { class: 'facts-answer', 'data-llm': String(a.llm.id), 'data-check': String(cid) },
      whoLine(a.earlier ? T.factsEarlier : null),
      langOf(a.checking.response.response_text) === 'ru' ? h('p', { class: 'facts-in-russian' }, a.verdict ? T.factsInRussian : `${T.factsInRussian} ${T.factsInRussianHelp}`) : null,
      box, more, f ? priceLine(factWords(f), a.checking.response.response_text) : null,
      h('div', { class: 'facts-verdict' }, verdict, err));
  };
  // 55-67: inside a fact the owner marked both ways: who was marked right, who wrong, and where to look first.
  const disagreeLine = (f) => {
    const d = factsDisagree([f], checkings, llms)[0];
    return d ? h('p', { class: 'facts-disagree' }, T.factsDisagreeHere(d.right.map(nameOf), d.wrong.map(nameOf))) : null;
  };
  // A fact's status in its head, in words: the parts after a dot each (a comma for readers).
  const statusParts = (t) => {
    const marked = t.correct || t.wrong ? T.factsItemMarked(t) : '';
    if (t.toCheck) return [T.factsMarkToCheck(t.toCheck), marked].filter(Boolean);
    if (t.waiting) return [T.factsItemWaiting];
    return [marked || T.factsItemNone];
  };
  // One fact: its head (title, status), and, folded or not: its details (or its editor), Edit / Delete (or the delete
  // question), the assistants, the next step, the prompt.
  const factItem = ({ f, as, prompt, waits, t, next }, pid) => {
    const fid = f.id;
    const title = text(f.title);
    const details = text(f.description);
    const opened = openSet(pid).has(fid);
    let top;
    const ed = editors.get(fid);
    if (ed) {
      ed.save.textContent = ed.busy ? T.factsSaving : T.factsSave;
      lock(ed.save, ed.busy);
      lock(ed.cancel, ed.busy);
      top = ed.form;
    } else {
      let actions;
      if (confirming?.id === fid) {
        const c = confirming;
        const err = c.err ? h('p', { class: 'field-error facts-error', role: c.said ? null : 'alert' }, c.err) : null;
        c.said = !!c.err;
        actions = h('div', { class: 'facts-confirm' },
          h('p', { class: 'facts-confirm-ask' }, T.factsDeleteAsk),
          h('div', { class: 'facts-form-actions' },
            h('button', {
              type: 'button', class: 'button button-secondary button-inline facts-confirm-delete', 'data-fk': `delete-yes-${fid}`,
              'aria-disabled': c.busy ? 'true' : null, onclick: () => sendDelete(fid),
            }, c.busy ? T.factsDeleting : T.factsDelete),
            h('button', {
              type: 'button', class: 'link facts-keep', 'data-fk': `delete-no-${fid}`, 'aria-disabled': c.busy ? 'true' : null,
              onclick: () => { if (!c.busy) keepFact(); },
            }, T.factsKeep)),
          err);
      } else {
        actions = h('div', { class: 'facts-actions' },
          h('button', { type: 'button', class: 'link facts-edit', 'data-fk': `edit-${fid}`, 'aria-label': T.factsEditLabel(title), onclick: () => startEdit(fid) }, T.factsEdit),
          h('button', { type: 'button', class: 'link facts-delete', 'data-fk': `delete-${fid}`, 'aria-label': T.factsDeleteLabel(title), onclick: () => startDelete(fid) }, T.factsDelete));
      }
      const words = details.trim() ? h('p', { class: 'facts-fact-details', lang: langOf(details) }, details) : null;
      const saved = notice?.id === fid ? h('p', { class: 'facts-notice' }, notice.words) : null;
      top = [h('div', { class: 'facts-fact-top' }, words || saved ? h('div', { class: 'facts-fact-words' }, words, saved) : null, actions)];
    }
    const bodyIdOf = `${ids}-fact-${fid}`;
    const askedId = `${ids}-asked-${fid}`;
    const qOpen = askedOpen.has(fid);
    const asked = prompt ? h('div', { class: 'facts-asked' },
      h('button', {
        type: 'button', class: 'link facts-asked-show', 'data-fk': `asked-${fid}`, 'aria-expanded': String(qOpen), 'aria-controls': askedId,
        onclick: (e) => {
          const on = !askedOpen.has(fid);
          if (on) askedOpen.add(fid); else askedOpen.delete(fid);
          e.currentTarget.setAttribute('aria-expanded', String(on));
          document.getElementById(askedId).hidden = !on;
        },
      }, T.factsQuestion),
      h('div', { class: 'facts-asked-words', id: askedId, hidden: !qOpen },
        h('p', { class: 'facts-asked-label' }, T.factsQuestionWas),
        h('blockquote', { class: 'facts-asked-quote', lang: langOf(prompt) }, prompt),
        langOf(prompt) === 'ru' ? h('p', { class: 'facts-asked-label' }, T.factsQuestionRussian) : null)) : null;
    return h('li', { class: 'facts-item', 'data-fact': String(fid) },
      h('h5', { class: 'facts-fact-title' },
        h('button', {
          type: 'button', class: 'facts-fact-head', 'data-fk': `fact-${fid}`, 'aria-expanded': String(opened), 'aria-controls': bodyIdOf,
          onclick: () => setFactOpen(fid, !openSet(pidNow()).has(fid)),
        }, h('span', { class: 'facts-fact-label' },
          h('span', { class: 'facts-fact-name', lang: langOf(title) }, title),
          h('span', { class: 'facts-fact-status' }, statusParts(t).map((x) => [' ', h('span', { class: 'facts-fact-part' },
            h('span', { class: 'facts-dot', 'aria-hidden': 'true' }, '· '), h('span', { class: 'sr-only' }, ', '), x)]))))),
      h('div', { class: 'facts-fact-body', id: bodyIdOf, hidden: !opened }, top, dietLine(factWords(f)), disagreeLine(f),
        as.some((a) => a.earlier) ? h('p', { class: 'facts-earlier-note' }, T.factsEarlierNote) : null,
        t.toCheck ? h('p', { class: 'facts-look-for' }, T.factsLookFor) : null,
        as.length ? h('ul', { class: 'facts-answers', role: 'list' }, as.map((a, i) => answerItem(a, waits[i], f))) : null,
        t.answers && !t.toCheck && !t.waiting ? h('div', { class: 'facts-fact-done' },
          h('p', { class: 'facts-fact-done-words' }, T.factsFactDone),
          next ? h('button', {
            type: 'button', class: 'link facts-next', 'data-fk': `next-${fid}`, onclick: () => goTo(nextToCheck(pidNow(), fid)),
          }, T.factsNext(text(next.f.title))) : null) : null,
        t.wrong ? h('div', { class: 'facts-todo' },
          h('p', { class: 'facts-todo-title' }, T.factsWrongTitle),
          h('p', null, T.factsWrongSay), h('p', null, T.factsWrongWords)) : null,
        asked));
  };
  // The prompt of a fact: the request_text of its newest checking that has one, as written.
  const promptOf = (as) => {
    const c = as.map((a) => a.checking).filter((x) => x && typeof x.response?.request_text === 'string' && x.response.request_text.trim())
      .reduce((a, x) => (!a || x.id > a.id ? x : a), null);
    return c ? c.response.request_text : '';
  };
  // ---- 55-55 (passport hackathon of 5 Dec 2026, owner's "++"): the batch, the allergen line, "Your confirmed facts" and
  // "Your website and your facts". 55-60 (owner, 6 Dec 2026): one batch of 10 cards — "AI says" (an answer to a fact, in
  // weekOrder) then "Your website says" (a "From your website" row no fact has yet) — each marked, given a correction or
  // skipped; NOTHING is sent until Send, pressed with the owner's box ticked. 55-61 (owner's design v4,
  // docs/design-facts-55-60/v4): the cards in groups under the check's head and the three steps; Send in a panel beside
  // them (phone: a bar at the foot and a sheet with the box); "My fact has changed" holds a new title for the fact until
  // Send too; a website "Wrong" with nothing written is not counted; only skips close the check without the box.
  // Send = one PATCH /fact_checkings/:id per AI mark (a correction as its comment), one PATCH /facts/:id per fact
  // changed and one POST /facts per website row marked right, or marked wrong with what is right written. A skipped card
  // stays out of this visit's next batches and comes back on a later visit (no status for it in contract 1.8.1). Page memory only.
  const WEEK_N = 10;
  const weekShown = new Map(); // business id → the keys of the batch on screen: 'a<checking id>', 's<website row id>'
  const held = new Map(); // checking id → { verdict: 'approved' | 'rejected' | 'skip', note }: not sent yet
  const siteMarks = new Map(); // website row id → { verdict, note }: not sent yet
  const siteErrs = new Map(); // website row id → the words of its failed POST
  const factEdits = new Map(); // fact id → { title, was }: "My fact has changed", not sent yet
  const skipped = new Map(); // business id → keys skipped this visit
  const vouch = { on: false, sending: false, pid: null }; // the tick is for the business on screen
  // Review 55-61: every held mark and fact change carries its business (pid); Send, the counts and the leave question
  // read only those of the business on screen, so a mark left on another business is neither counted nor dropped.
  const mineOf = (map, pid) => [...map].filter(([, m]) => m.pid === pid);
  let cardEdit = null; // the key of the card whose "My fact has changed" field is open
  const factWords = (f) => `${text(f.title)} ${text(f.description)}`;
  // The "From your website" rows of a business that no fact has as its title (titleKey, as the website card compares).
  const siteCards = (pid) => {
    const raw = siteRows(pid);
    return Array.isArray(raw) ? webOfferingsFor(raw, { id: pid }, mine(pid).map((f) => text(f.title))).rows : [];
  };
  const markOf = (it) => (it.kind === 'ai' ? held.get(it.cid) : siteMarks.get(it.row.id));
  const editOf = (it) => (it.kind === 'ai' ? factEdits.get(it.f.id) : null);
  function weekView(pid) {
    const all = new Map();
    for (const f of mine(pid)) {
      for (const a of factAssistants(f, checkings, llms, { noComment })) {
        // Review 55-61: an answer to the fact's old words (before its last change) is not asked about here.
        if (a.state === 'answered' && !a.earlier) all.set(`a${a.checking.id}`, { kind: 'ai', key: `a${a.checking.id}`, cid: a.checking.id, a, f });
      }
    }
    for (const row of siteCards(pid)) all.set(`s${row.id}`, { kind: 'site', key: `s${row.id}`, row });
    const done = (k) => { const it = all.get(k); return !!it && (!!markOf(it) || !!editOf(it) || (it.kind === 'ai' && it.a.verdict != null)); };
    // 55-67: answers to a fact the assistants disagree on come first.
    const split = new Set(factsDisagree(mine(pid), checkings, llms).map((d) => d.fact.id));
    const ai = weekOrder([...all.values()].filter((it) => it.kind === 'ai' && it.a.verdict === null)
      .map(({ a, f }) => ({ id: a.checking.id, text: factWords(f), at: a.checking.response?.created_at ?? a.checking.created_at, first: split.has(f.id) }))).map((x) => `a${x.id}`);
    const open = [...ai, ...[...all.keys()].filter((k) => k.startsWith('s'))].filter((k) => !done(k));
    const skip = skipped.get(pid) || new Set();
    // Review 55-61: a skipped card comes back on a later visit ("It will come back later"), not in the next batch.
    const queue = open.filter((k) => !skip.has(k));
    let shown = (weekShown.get(pid) || []).filter((k) => all.has(k));
    if (!shown.length) shown = queue.slice(0, WEEK_N);
    weekShown.set(pid, shown);
    const items = shown.map((k) => all.get(k));
    return { items, done: shown.filter(done).length, next: items.find((it) => !done(it.key))?.key ?? null };
  }
  // A card's mark, held until Send; "Change" takes it back.
  function markCard(it, verdict, from = 'wk-') {
    const map = it.kind === 'ai' ? held : siteMarks;
    const id = it.kind === 'ai' ? it.cid : it.row.id;
    if (vouch.sending || (it.kind === 'ai' && stateOf(id).sending)) return;
    if (it.kind === 'ai') stateOf(id).err = ''; else siteErrs.delete(id);
    map.set(id, { verdict, note: map.get(id)?.note ?? '', pid: pidNow() });
    draw();
    focusKey(verdict === 'rejected' ? `${from}note-${it.key}` : `${from}change-${it.key}`);
  }
  function unmarkCard(it, from = 'wk-') {
    if (vouch.sending) return;
    (it.kind === 'ai' ? held : siteMarks).delete(it.kind === 'ai' ? it.cid : it.row.id);
    draw();
    focusKey(`${from}right-${it.key}`);
  }
  // "My fact has changed": the field in the card, its new title held for Send (the AI answer is not marked).
  function openCardEdit(it) {
    if (vouch.sending) return;
    cardEdit = it.key;
    draw();
    focusKey(`wk-edit-input-${it.key}`);
  }
  function closeCardEdit(it, save) {
    const area = editAreas.get(it.key);
    const title = area ? area.value.trim() : '';
    if (save && title && title !== text(it.f.title)) {
      factEdits.set(it.f.id, { title, was: text(it.f.title), pid: pidNow() });
      // Its answers wait for the next round: a mark held on one of them would judge the old words.
      for (const a of factAssistants(it.f, checkings, llms, { noComment })) if (a.checking) held.delete(a.checking.id);
    }
    cardEdit = null;
    editAreas.delete(it.key);
    draw();
    focusKey(factEdits.has(it.f.id) ? `wk-change-${it.key}` : `wk-editlink-${it.key}`);
  }
  function undoFactEdit(it) {
    if (vouch.sending) return;
    factEdits.delete(it.f.id);
    draw();
    focusKey(`wk-right-${it.key}`);
  }
  // The list's own mark on an answer (55-55's "l-" controls): held for Send, as the batch's.
  function holdMark(cid, verdict, from, note = '') {
    if (held.has(cid) || stateOf(cid).sending) return;
    stateOf(cid).err = '';
    held.set(cid, { verdict, note, pid: pidNow() });
    draw();
    focusKey(`${from}undo-${cid}`);
  }
  function undoMark(cid, from) {
    if (!held.has(cid) || vouch.sending) return;
    held.delete(cid);
    setStatus(T.factsUndone);
    draw();
    focusKey(from === 'wk-' ? `wk-right-a${cid}` : `correct-${cid}`);
  }
  // The held line with "Change" in the list (`from` 'l-').
  const heldLine = (cid, who, from) => h('p', { class: 'facts-held' },
    h('span', null, T.factsWeekHeld(held.get(cid).verdict === 'approved')), ' ',
    h('button', { type: 'button', class: 'link facts-undo', 'data-fk': `${from}undo-${cid}`, 'aria-label': T.factsUndoLabel(who), onclick: () => undoMark(cid, from) }, T.factsUndo));
  // Small line pictures (owner: a thumb as Google shows it); pictures only, the words say it.
  const icon = (d, cls = '') => svg('svg', { class: `facts-icon ${cls}`.trim(), width: 16, height: 16, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
    ...d.map((p) => svg('path', { d: p, fill: 'none', stroke: 'currentColor', 'stroke-width': '1.5', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })));
  const THUMB = ['M7 10v12', 'M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z'];
  const PEN = ['M12 20h9', 'M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.85.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.85Z'];
  const PLANE = ['M14.54 21.69a.5.5 0 0 0 .94-.03l6.5-19a.5.5 0 0 0-.64-.64l-19 6.5a.5.5 0 0 0-.03.94l7.93 3.18a2 2 0 0 1 1.11 1.11z', 'm21.85 2.15-10.94 10.93'];
  const thumb = (up) => icon(THUMB, `facts-thumb${up ? '' : ' is-down'}`);
  const markButton = (it, verdict, words, label, from) => h('button', {
    type: 'button', class: `button button-secondary button-inline facts-mark facts-${verdict === 'approved' ? 'correct' : 'wrong'}`,
    'data-fk': `${from}${verdict === 'approved' ? 'right' : 'wrong'}-${it.key}`, 'aria-label': label,
    'aria-disabled': vouch.sending ? 'true' : null,
    onclick: (e) => { if (!locked(e.currentTarget)) markCard(it, verdict, from); },
  }, thumb(verdict === 'approved'), h('span', null, words));
  // Kept by card across redraws: the correction and fact-change fields (what is typed stays in them).
  const noteAreas = new Map();
  const editAreas = new Map();
  const noteField = (it, from) => {
    const mark = markOf(it);
    let area = noteAreas.get(it.key);
    if (!area) {
      area = h('textarea', {
        id: `${ids}-wk-note-${it.key}`, class: 'input facts-input facts-week-note-input', rows: '2', 'data-fk': `${from}note-${it.key}`,
        placeholder: T.factsRightIsEg,
        oninput: () => { const m = markOf(it); if (m) m.note = area.value; paintSend(pidNow()); },
      });
      noteAreas.set(it.key, area);
    }
    if (area.value !== (mark?.note ?? '')) area.value = mark?.note ?? '';
    return h('div', { class: 'facts-week-note' },
      h('label', { for: area.id, class: 'field-label own-label facts-label' }, it.kind === 'ai' ? T.factsRightIs : T.factsSiteRightIs),
      area,
      h('p', { class: 'facts-hint' }, it.kind === 'ai' ? T.factsRightHint : T.factsSiteRightHint),
      it.kind === 'site' ? h('p', { class: 'facts-hint' }, T.factsSiteFixToo) : null);
  };
  const editField = (it) => {
    let area = editAreas.get(it.key);
    if (!area) {
      area = h('textarea', { id: `${ids}-wk-edit-${it.key}`, class: 'input facts-input facts-week-note-input', rows: '2', 'data-fk': `wk-edit-input-${it.key}` });
      area.value = factEdits.get(it.f.id)?.title ?? text(it.f.title);
      editAreas.set(it.key, area);
    }
    return h('div', { class: 'facts-week-note facts-week-edit' },
      h('label', { for: area.id, class: 'field-label own-label facts-label' }, T.factsNowLabel), area,
      h('p', { class: 'facts-hint' }, T.factsEditHint),
      h('div', { class: 'facts-verdict-buttons' },
        h('button', { type: 'button', class: 'button button-inline', 'data-fk': `wk-edit-save-${it.key}`, onclick: () => closeCardEdit(it, true) }, T.factsEditSave),
        h('button', { type: 'button', class: 'button button-secondary button-inline', onclick: () => closeCardEdit(it, false) }, T.factsEditCancel)));
  };
  const dietLine = (...texts) => (texts.some(dietWords) ? h('p', { class: 'facts-diet' }, T.factsNotAllergen) : null);

  // The check's head: what it is, what is still coming, the three steps, the order.
  const checkTitle = h('h5', { class: 'facts-check-title' });
  const comingLine = h('p', { class: 'facts-check-coming' });
  const stepWord = (pic, word) => h('span', { class: 'facts-step-word' }, pic, word);
  const steps = h('div', { class: 'facts-check-steps' },
    h('ol', { class: 'facts-check-step-list' },
      h('li', null, h('span', { class: 'facts-step-n', 'aria-hidden': 'true' }, '01'),
        h('span', null, `${T.factsStepTap} `, stepWord(thumb(true), T.factsSiteRight), ` ${T.factsStepOr} `, stepWord(thumb(false), T.factsSiteWrong), ` ${T.factsStepEach}`)),
      h('li', null, h('span', { class: 'facts-step-n', 'aria-hidden': 'true' }, '02'),
        h('span', null, `${T.factsStepIf} `, stepWord(icon(PEN), T.factsStepWrite), ` ${T.factsStepWhat}`)),
      h('li', null, h('span', { class: 'facts-step-n', 'aria-hidden': 'true' }, '03'),
        h('span', null, stepWord(icon(PLANE), T.factsWeekSend), ` ${T.factsStepDone}`))),
    h('p', { class: 'facts-check-skip' }, T.factsStepSkip));
  const aiHead = h('div', { class: 'facts-group-head' }, h('h6', { class: 'facts-group-title' }, T.factsGroupAi), h('span', { class: 'facts-group-n' }));
  const siteHead = h('div', { class: 'facts-group-head' }, h('h6', { class: 'facts-group-title' }, T.factsGroupSite), h('span', { class: 'facts-group-n' }));
  const aiList = h('ul', { class: 'facts-week-list', role: 'list' });
  const siteList2 = h('ul', { class: 'facts-week-list', role: 'list' });
  const aiGroup = h('section', { class: 'facts-group' }, aiHead, aiList);
  const siteGroup = h('section', { class: 'facts-group' }, siteHead, siteList2);
  const weekBox = h('section', { class: 'facts-week', 'aria-labelledby': `${ids}-check-title` },
    h('div', { class: 'facts-check-head' }, checkTitle, h('p', { class: 'facts-check-lead' }, T.factsCheckLead), comingLine, steps,
      h('p', { class: 'facts-hint facts-week-order' }, T.factsWeekOrder)),
    aiGroup, siteGroup);
  checkTitle.id = `${ids}-check-title`;

  // Send: the panel beside the cards (wide) and the bar at the foot with its sheet (phone); one state, two places.
  const vouchId = `${ids}-vouch`;
  const sendState = () => {
    let right = 0;
    let wrong = 0;
    let skips = 0;
    let siteEmpty = 0;
    const p = pidNow();
    for (const [, m] of mineOf(held, p)) { if (m.verdict === 'approved') right += 1; else if (m.verdict === 'rejected') wrong += 1; else skips += 1; }
    for (const [, m] of mineOf(siteMarks, p)) {
      if (m.verdict === 'approved') right += 1;
      else if (m.verdict === 'rejected') { wrong += 1; if (!m.note.trim()) siteEmpty += 1; } else skips += 1;
    }
    const n = right + wrong - siteEmpty;
    const facts2 = mineOf(factEdits, p).length;
    const work = n + facts2 > 0;
    const allSkipped = !work && skips > 0 && !siteEmpty;
    const label = allSkipped ? T.factsCloseCheck : work ? (n ? T.factsSendN(n, facts2) : T.factsSendFacts(facts2)) : T.factsWeekSend;
    return { right, wrong, siteEmpty, skips, n, facts: facts2, work, allSkipped, label, can: !vouch.sending && ((vouch.on && work) || allSkipped) };
  };
  const unsent = () => { const s = sendState(); return s.n + s.facts; };
  const sideDone = h('p', { class: 'facts-send-done' });
  const sideBar = h('div', { class: 'facts-send-bar' }, h('div', { class: 'facts-send-bar-fill' }));
  const sideCounts = h('p', { class: 'facts-send-counts' });
  const vouchBox = h('input', { type: 'checkbox', id: vouchId, class: 'facts-vouch-box', onchange: () => { vouch.on = vouchBox.checked; vouchRow.classList.remove('is-asked'); paintSend(pidNow()); } });
  const vouchDay = h('span', { class: 'facts-vouch-day' });
  const vouchRow = h('div', { class: 'facts-vouch' }, vouchBox, h('label', { for: vouchId, class: 'facts-vouch-label' }, T.factsVouch, ' ', vouchDay));
  const sendBtn = h('button', { type: 'button', class: 'button facts-week-send', 'data-fk': 'wk-send', onclick: (e) => { if (!locked(e.currentTarget)) sendBatch(pidNow()); } }, T.factsWeekSend);
  const sendNote = h('p', { class: 'facts-hint facts-week-send-note' });
  const sendSide = h('aside', { class: 'facts-send', 'aria-label': T.factsSendTitle, hidden: true },
    h('div', { class: 'facts-send-top' }, sideDone, sideBar, sideCounts),
    h('div', { class: 'facts-send-foot' }, vouchRow, sendBtn, sendNote));
  // The phone's bar and sheet (CSS shows them under 1024px; the panel above is hidden there).
  const barDone = h('span', { class: 'facts-phone-done' });
  const barNote = h('span', { class: 'facts-phone-note' });
  const barSegs = h('div', { class: 'facts-phone-segs', 'aria-hidden': 'true' });
  const barBtn = h('button', { type: 'button', class: 'button facts-phone-send', onclick: (e) => { if (!locked(e.currentTarget)) openSheet(); } }, T.factsWeekSend);
  const phoneBar = h('div', { class: 'facts-phone-bar', hidden: true }, h('p', { class: 'facts-phone-line' }, barDone, barNote), barSegs, barBtn);
  const sheetTitle = h('h5', { class: 'facts-sheet-title', id: `${ids}-sheet-title` });
  const sheetBox = h('input', { type: 'checkbox', id: `${vouchId}-sheet`, class: 'facts-vouch-box', onchange: () => { vouch.on = sheetBox.checked; paintSend(pidNow()); } });
  const sheetDay = h('span', { class: 'facts-vouch-day' });
  const sheetSend = h('button', { type: 'button', class: 'button facts-week-send', onclick: (e) => { if (!locked(e.currentTarget)) sendBatch(pidNow()); } });
  const sheetNote = h('p', { class: 'facts-hint facts-week-send-note' });
  // Review 55-61: Tab and Shift+Tab stay inside an open sheet or question (the cards behind it can't be reached).
  const keepTab = (e, box) => {
    if (e.key !== 'Tab') return;
    const all = [...box.querySelectorAll('button, input, [href], textarea, select')].filter((el) => !el.disabled && el.getClientRects().length);
    if (!all.length) return;
    const [first, last] = [all[0], all[all.length - 1]];
    if (e.shiftKey ? document.activeElement === first || !box.contains(document.activeElement) : document.activeElement === last) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
  };
  const sheet = h('div', { class: 'facts-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': sheetTitle.id, hidden: true,
    onkeydown: (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSheet(); } else keepTab(e, sheet); } },
    h('div', { class: 'facts-sheet-card' }, sheetTitle,
      h('div', { class: 'facts-vouch' }, sheetBox, h('label', { for: sheetBox.id, class: 'facts-vouch-label' }, T.factsVouch, ' ', sheetDay)),
      sheetSend, sheetNote,
      h('button', { type: 'button', class: 'link facts-sheet-back', onclick: () => closeSheet() }, T.factsSheetBack)));
  function openSheet() {
    const s = sendState();
    if (s.allSkipped) return sendBatch(pidNow());
    if (!s.work) return;
    sheet.hidden = false;
    paintSend(pidNow());
    sheetBox.focus({ preventScroll: true });
  }
  function closeSheet() {
    if (sheet.hidden) return;
    sheet.hidden = true;
    barBtn.focus({ preventScroll: true });
  }
  // Close with answers not sent: the panel asks first (a closed tab can only get the browser's own question).
  const leaveTitle = h('h5', { class: 'facts-sheet-title', id: `${ids}-leave-title` });
  const leaveStay = h('button', { type: 'button', class: 'button', onclick: () => stayAndSend() }, T.factsLeaveStay);
  const leave = h('div', { class: 'facts-sheet facts-leave', role: 'alertdialog', 'aria-modal': 'true', 'aria-labelledby': leaveTitle.id, 'aria-describedby': `${ids}-leave-note`, hidden: true,
    onkeydown: (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hideLeave(); } else keepTab(e, leave); } },
    h('div', { class: 'facts-sheet-card' }, leaveTitle, h('p', { class: 'facts-hint', id: `${ids}-leave-note` }, T.factsLeaveNote), leaveStay,
      h('button', { type: 'button', class: 'button button-secondary', onclick: () => { leave.hidden = true; closeAnyway(); } }, T.factsLeaveGo)));
  let leaveFrom = null;
  function askLeave(from) {
    const s = sendState();
    leaveFrom = from;
    leaveTitle.textContent = T.factsLeaveTitle(s.n, s.facts);
    leave.hidden = false;
    leaveStay.focus({ preventScroll: true });
  }
  function hideLeave() { leave.hidden = true; leaveFrom?.focus?.({ preventScroll: true }); }
  function stayAndSend() {
    leave.hidden = true;
    if (vouch.on) return sendBatch(pidNow());
    if (!rail()) return openSheet();
    vouchRow.classList.add('is-asked');
    vouchRow.scrollIntoView({ block: 'nearest' });
    vouchBox.focus({ preventScroll: true });
  }
  function closeAnyway() {
    const p = pidNow();
    for (const map of [held, siteMarks, factEdits]) for (const [k] of mineOf(map, p)) map.delete(k);
    noteAreas.clear();
    editAreas.clear();
    cardEdit = null;
    vouch.on = false;
    setOpen(false);
    toggle.focus({ preventScroll: true });
    draw();
  }
  // The panel's Close and Esc come here: with answers not sent, the question first.
  const tryClose = (from) => { if (unsent() && !vouch.sending) askLeave(from); else { setOpen(false); toggle.focus({ preventScroll: true }); } };
  const onUnload = (e) => { if (alive() && (factEdits.size > 0 || [...held.values(), ...siteMarks.values()].some((m) => m.verdict !== 'skip'))) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', onUnload);

  let weekSig = null;
  let weekNow = null; // 55-56: { n, done } of the batch last painted
  let weekItems = [];
  const pending = () => { const p = pidNow(); return mineOf(held, p).length + mineOf(siteMarks, p).length + mineOf(factEdits, p).length; };
  const segOf = (it) => {
    const m = markOf(it);
    if (editOf(it)) return 'is-edited';
    if (m) return m.verdict === 'approved' ? 'is-right' : m.verdict === 'rejected' ? 'is-wrong' : 'is-skip';
    if (it.kind === 'ai' && it.a.verdict) return it.a.verdict === 'approved' ? 'is-right' : 'is-wrong';
    return '';
  };
  // The counts, the box and Send in both places; cheap, so it runs on every keystroke in a correction field.
  function paintSend(pid) {
    if (vouch.pid !== pid && !vouch.sending) { vouch.pid = pid; vouch.on = false; }
    const s = sendState();
    const n = weekItems.length;
    const done = weekItems.filter((it) => segOf(it)).length;
    const doneW = T.factsWeekProgress(done, n);
    for (const [el, w] of [[sideDone, doneW], [barDone, doneW], [sideCounts, T.factsCounts(s.right, s.wrong, s.skips, s.facts)],
      [barNote, s.allSkipped ? T.factsAllSkipped : s.work ? T.factsToSendNote(s.label) : T.factsWeekNothing]]) if (el.textContent !== w) el.textContent = w;
    sideBar.style.setProperty('--week-done', `${n ? Math.round((100 * done) / n) : 0}%`);
    const segs = weekItems.map((it) => `facts-phone-seg ${segOf(it)}`.trim());
    if (barSegs.childNodes.length !== segs.length || segs.some((c, i) => barSegs.childNodes[i].className !== c)) replace(barSegs, segs.map((c) => h('span', { class: c })));
    const day = T.factsVouchDay(dayOf(new Date(), true));
    for (const el of [vouchDay, sheetDay]) if (el.textContent !== day) el.textContent = day;
    vouchBox.checked = vouch.on;
    sheetBox.checked = vouch.on;
    lock(vouchBox, vouch.sending);
    lock(sheetBox, vouch.sending);
    const label = vouch.sending ? T.factsSending : s.label;
    for (const b of [sendBtn, sheetSend]) { if (b.textContent !== label) b.textContent = label; lock(b, !s.can); }
    if (barBtn.textContent !== (vouch.sending ? T.factsSending : s.label)) barBtn.textContent = vouch.sending ? T.factsSending : s.label;
    lock(barBtn, vouch.sending || !(s.work || s.allSkipped));
    const note = vouch.sending ? '' : s.allSkipped ? T.factsAllSkipped : s.work && !vouch.on ? T.factsTickFirst : !s.work ? T.factsWeekNothing : '';
    for (const el of [sendNote, sheetNote]) if (el.textContent !== note) el.textContent = note;
    if (!sheet.hidden) { const t = T.factsSheetTitle(s.label); if (sheetTitle.textContent !== t) sheetTitle.textContent = t; if (!s.work && !vouch.sending) sheet.hidden = true; }
    return pid;
  }
  const weekItem = (it, next) => {
    const from = 'wk-';
    const mark = markOf(it);
    const edit = editOf(it);
    const parts = [];
    let rightL;
    let wrongL;
    let ask;
    if (it.kind === 'ai') {
      const who = nameOf(it.a.llm);
      const title = text(it.f.title);
      const answer = it.a.checking.response.response_text;
      parts.push(h('p', { class: 'facts-week-who' }, T.factsSays(who)));
      if (!edit && cardEdit !== it.key && (!mark || mark.verdict === 'rejected') && !(it.a.verdict && !mark)) {
        // 55-63 (review): "Read all" opens the whole answer in the card itself (page memory: wkFull).
        const fullId = `${ids}-wk-full-${it.key}`;
        const isFull = wkFull.has(it.key);
        const short = h('p', { class: 'facts-week-text', lang: langOf(answer), hidden: isFull }, `“${shortText(answer)}”`);
        const full = h('div', { id: fullId, class: 'facts-week-full', lang: langOf(answer), hidden: !isFull }, mdView(mdBlocks(answer), { headBase: 6 }));
        const read = h('button', {
          type: 'button', class: 'link facts-week-read', 'data-fk': `wk-read-${it.key}`, 'aria-expanded': String(isFull), 'aria-controls': fullId,
          onclick: () => {
            const on = !wkFull.has(it.key);
            if (on) wkFull.add(it.key); else wkFull.delete(it.key);
            short.hidden = on;
            full.hidden = !on;
            read.setAttribute('aria-expanded', String(on));
            read.textContent = on ? T.factsShowLess : T.factsReadAll;
          },
        }, isFull ? T.factsShowLess : T.factsReadAll);
        parts.push(short, full, read);
      }
      parts.push(h('p', { class: 'facts-week-fact' }, h('span', { class: 'facts-week-pre' }, `${T.factsWeekFact} `),
        h('strong', { lang: langOf(edit ? edit.title : title) }, edit ? edit.title : title),
        edit ? h('span', { class: 'facts-week-was' }, ` ${T.factsWas(edit.was)}`) : null), dietLine(factWords(it.f)), priceLine(factWords(it.f), answer));
      [rightL, wrongL, ask] = [T.factsCorrectLabel(who), T.factsWrongLabel(who), T.factsAskAi(who)];
    } else {
      const { row } = it;
      parts.push(h('p', { class: 'facts-week-fact' }, h('span', { class: 'facts-week-pre' }, `${T.factsSiteCardSays} `), h('strong', { lang: row.titleLang }, row.title)), dietLine(row.title));
      [rightL, wrongL, ask] = [T.factsSiteRightLabel(row.title), T.factsSiteWrongLabel(row.title), T.factsAskSite];
    }
    const st = it.kind === 'ai' ? stateOf(it.cid) : {};
    let marks;
    if (cardEdit === it.key) marks = editField(it);
    else if (edit) {
      marks = h('p', { class: 'facts-held' }, h('span', null, T.factsEdited), ' ',
        h('button', { type: 'button', class: 'link facts-week-change', 'data-fk': `${from}change-${it.key}`, onclick: () => undoFactEdit(it) }, T.factsEditUndo));
    } else if (it.kind === 'ai' && st.sending) marks = h('p', { class: 'facts-held' }, T.factsWeekSaving);
    else if (it.kind === 'ai' && it.a.verdict && !mark) marks = h('p', { class: 'facts-held' }, T.factsWeekSaved(it.a.verdict === 'approved'));
    else if (mark) {
      marks = [h('p', { class: 'facts-held' },
        h('span', null, mark.verdict === 'skip' ? T.factsWeekSkipped : T.factsWeekHeld(mark.verdict === 'approved')), ' ',
        h('button', { type: 'button', class: 'link facts-week-change', 'data-fk': `${from}change-${it.key}`, onclick: () => unmarkCard(it, from) }, T.factsChange)),
      mark.verdict === 'rejected' ? noteField(it, from) : null];
    } else {
      marks = [h('p', { class: 'facts-week-ask' }, ask),
        h('div', { class: 'facts-verdict-buttons' }, markButton(it, 'approved', T.factsSiteRight, rightL, from), markButton(it, 'rejected', T.factsSiteWrong, wrongL, from),
          h('button', { type: 'button', class: 'link facts-week-skip', 'data-fk': `${from}skip-${it.key}`, 'aria-disabled': vouch.sending ? 'true' : null,
            onclick: (e) => { if (!locked(e.currentTarget)) markCard(it, 'skip', from); } }, T.factsWeekSkip)),
        it.kind === 'ai' ? h('button', { type: 'button', class: 'link facts-week-editlink', 'data-fk': `${from}editlink-${it.key}`, onclick: () => openCardEdit(it) }, T.factsEditLink) : null];
    }
    const err = it.kind === 'ai' ? st.err : siteErrs.get(it.row.id);
    const done = !!segOf(it);
    return h('li', { class: `facts-week-item is-${it.kind}${done ? ' is-done' : ''}${err ? ' is-error' : ''}${next === it.key ? ' is-next' : ''}`, 'data-week': it.key },
      parts, h('div', { class: 'facts-verdict' }, marks, err ? h('p', { class: 'field-error facts-error' }, err) : null));
  };
  // The batch, or null when it has nothing; rebuilt only when what it shows changes (the focus kept by its data-fk).
  const paintWeek = (pid, waiting = 0) => {
    const w = weekView(pid);
    weekItems = w.items;
    if (!w.items.length && !pending()) { sendSide.hidden = true; phoneBar.hidden = true; return null; }
    const n = w.items.length;
    weekNow = { n, done: w.done };
    const t = T.factsCheckTitle(n);
    if (checkTitle.textContent !== t) checkTitle.textContent = t;
    const c = waiting ? T.factsStillComing(waiting) : '';
    if (comingLine.textContent !== c) comingLine.textContent = c;
    comingLine.hidden = !c;
    const ai = w.items.filter((it) => it.kind === 'ai');
    const site = w.items.filter((it) => it.kind === 'site');
    aiHead.lastChild.textContent = T.factsGroupAiN(ai.length);
    siteHead.lastChild.textContent = T.factsGroupSiteN(site.length);
    aiGroup.hidden = !ai.length;
    siteGroup.hidden = !site.length;
    sendSide.hidden = false;
    phoneBar.hidden = false;
    paintSend(pid);
    const sig = JSON.stringify([pid, vouch.sending, cardEdit, w.next, w.items.map((it) => (it.kind === 'ai'
      ? [it.key, it.f.title, it.f.description, it.a.verdict, it.a.comment, held.get(it.cid)?.verdict ?? null, factEdits.get(it.f.id)?.title ?? null, stateOf(it.cid).sending, stateOf(it.cid).err, it.a.checking.response.response_text]
      : [it.key, it.row.title, siteMarks.get(it.row.id)?.verdict ?? null, siteErrs.get(it.row.id) ?? null]))]);
    if (sig !== weekSig || (!aiList.firstChild && !siteList2.firstChild)) {
      weekSig = sig;
      const ae = document.activeElement;
      const key = ae && weekBox.contains(ae) ? ae.dataset?.fk : null;
      replace(aiList, ai.map((it) => weekItem(it, w.next)));
      replace(siteList2, site.map((it) => weekItem(it, w.next)));
      if (key && !weekBox.contains(document.activeElement)) {
        const card = key.replace(/^wk-[a-z-]+?-(?=[as]\d)/, '');
        (weekBox.querySelector(`[data-fk="${key}"]`) || weekBox.querySelector(`li[data-week="${card}"] button`) || sendBtn)?.focus({ preventScroll: true });
      }
    }
    return weekBox;
  };
  // Send: every mark and fact change held (the batch's and the list's), one request after another; one that fails stays
  // held with its error on its card, the rest leave. Skips leave and go to the end of the queue. Then a new batch.
  async function sendBatch(pid) {
    const s0 = sendState();
    if (!s0.can) return;
    vouch.sending = true;
    sheet.hidden = true;
    newWrite();
    draw();
    let sent = 0;
    let failed = 0;
    let changed = 0;
    const wrongs = s0.wrong - s0.siteEmpty; // a site Wrong with nothing written is not sent
    const skip = skipped.get(pid) || new Set();
    for (const [cid, m] of mineOf(held, pid)) {
      if (m.verdict === 'skip') { held.delete(cid); skip.add(`a${cid}`); continue; }
      await sendVerdict(cid, m.verdict, m.verdict === 'rejected' ? m.note : '');
      if (!alive()) return;
      if (!stateOf(cid).err) { held.delete(cid); sent += 1; } else failed += 1;
    }
    for (const [fid, e] of mineOf(factEdits, pid)) {
      const f = (facts || []).find((x) => x.id === fid);
      if (!f) { factEdits.delete(fid); continue; }
      const req = factBody({ title: e.title, description: text(f.description), placeId: f.place_id });
      const path = factPath(fid);
      if (!req || !path) { factEdits.delete(fid); continue; }
      let data = null;
      let err = null;
      try {
        ({ data } = await api('PATCH', path, req));
      } catch (x) {
        err = x;
      }
      if (!alive()) return;
      if (err) {
        if (err?.isAuth) return;
        if (!(err instanceof ApiError)) console.error(err);
        failed += 1;
        continue;
      }
      factEdits.delete(fid);
      const { row, sure } = factAfterWrite(f, req.fact, data, checkings);
      wroteFact(f.place_id, row, sure, false);
      changed += 1;
    }
    const rows = siteCards(pid);
    for (const [rid, m] of mineOf(siteMarks, pid)) {
      const row = rows.find((r) => r.id === rid);
      if (m.verdict === 'skip') { siteMarks.delete(rid); skip.add(`s${rid}`); continue; }
      const title = m.verdict === 'approved' ? row?.title : m.note.trim();
      // "Wrong" with nothing written: nothing to keep (there is no "rejected" for a website row in the contract).
      if (!row || !title) { siteMarks.delete(rid); continue; }
      const req = factBody({ title, description: '', placeId: pid });
      let data = null;
      let err = null;
      try {
        ({ data } = await api('POST', factsPath(), req));
      } catch (x) {
        err = x;
      }
      if (!alive()) return;
      if (err) {
        if (err?.isAuth) return;
        if (!(err instanceof ApiError)) console.error(err);
        siteErrs.set(rid, err.status === 422 ? anyError(err) || T.factsCouldntAdd : `${T.factsCouldntAdd}${err.status === 0 ? ` ${T.checkConnection}` : ''}`);
        failed += 1;
        continue;
      }
      siteMarks.delete(rid);
      siteErrs.delete(rid);
      const { row: made, sure } = factAfterWrite(null, req.fact, data);
      wroteFact(pid, made, sure, true);
      sent += 1;
    }
    skipped.set(pid, skip);
    vouch.sending = false;
    if (!failed) {
      vouch.on = false;
      noteAreas.clear();
      weekShown.delete(pid);
    }
    say(pid, failed ? T.factsSentPartial(sent, failed) : s0.allSkipped ? T.factsCheckClosed : T.factsSentLine(sent, changed, s0.skips, wrongs > 0));
    draw();
    // Review 55-61: the owner sees what happened — the first card that failed, else the "Sent" line at the top.
    const errCard = weekBox.querySelector('li.is-error');
    if (errCard) errCard.scrollIntoView({ block: 'center' }); else status.scrollIntoView({ block: 'nearest' });
    (errCard?.querySelector('button') || weekBox.querySelector('li.is-next button') || weekBox.querySelector('button') || toggle)?.focus({ preventScroll: true });
  }
  // 55-61: the cards and the Send panel side by side (wide), the bar, the sheet and the question over them.
  const frame = h('div', { class: 'facts-frame' });
  body.replaceChild(frame, col);
  frame.append(col, sendSide);
  body.append(phoneBar);
  section.append(sheet, leave);
  // "Your confirmed facts": read-only, from the lists the page holds; nothing is sent or published.
  const confirmedList = h('ul', { class: 'facts-confirmed-list', role: 'list' });
  // 55-61 (design v4): the title with the count, the order of sources, the facts.
  const confirmedN = h('span', { class: 'facts-group-n' });
  const confirmedBox = h('section', { class: 'facts-confirmed', 'aria-labelledby': `${ids}-confirmed-title` },
    h('div', { class: 'facts-group-head' }, h('h5', { class: 'facts-confirmed-title', id: `${ids}-confirmed-title` }, T.factsConfirmedTitle), confirmedN),
    h('p', { class: 'facts-hint facts-confirmed-rank' }, T.factsConfirmedRank),
    h('p', { class: 'facts-hint facts-confirmed-note' }, T.factsConfirmedNote), confirmedList);
  let confirmedSig = null;
  const paintConfirmed = (pid) => {
    const rows = confirmedFacts(mine(pid), checkings, llms);
    if (!rows.length) return null;
    const cn = T.factsConfirmedN(rows.length);
    if (confirmedN.textContent !== cn) confirmedN.textContent = cn;
    const sig = JSON.stringify(rows.map((r) => [r.fact.id, r.fact.title, r.fact.description, r.at]));
    if (sig !== confirmedSig) {
      confirmedSig = sig;
      replace(confirmedList, rows.map((r) => {
        const title = text(r.fact.title);
        const d = r.at ? new Date(r.at) : null;
        return h('li', { class: 'facts-confirmed-item' },
          h('p', { class: 'facts-confirmed-fact', lang: langOf(title) }, title),
          d && !Number.isNaN(d.getTime()) ? h('p', { class: 'facts-hint' }, T.factsConfirmedWhen(dayOf(d, true))) : null,
          dietLine(factWords(r.fact)));
      }));
    }
    return confirmedBox;
  };
  // "Your website and your facts": siteChecks over the "From your website" rows the page already holds (no request).
  const siteList = h('ul', { class: 'facts-site-list', role: 'list' });
  const siteBox = h('section', { class: 'facts-site', 'aria-labelledby': `${ids}-site-title` },
    h('h5', { class: 'facts-site-title', id: `${ids}-site-title` }, T.factsSiteTitle), siteList,
    h('p', { class: 'facts-hint' }, T.factsSiteNote));
  let siteSig = null;
  const paintSite = (pid) => {
    const raw = siteRows(pid);
    const rows = Array.isArray(raw) ? siteChecks(mine(pid), webOfferingsFor(raw, { id: pid }, []).rows) : [];
    if (!rows.length) return null;
    const sig = JSON.stringify(rows);
    if (sig !== siteSig) {
      siteSig = sig;
      replace(siteList, rows.map((r) => h('li', { class: 'facts-site-item' },
        h('p', { class: 'facts-site-says' }, T.factsSiteSays(r.site)),
        h('p', { class: 'facts-hint' }, r.kind === 'missing' ? T.factsSiteNoFact : T.factsSiteFact(r.fact)),
        dietLine(r.site))));
    }
    return siteBox;
  };
  // "This question" / "This offer" in the menu beside the panel: drawn only for a question or offer that the business's
  // checkings answer by data (response.question_id / offering_id; the fact answers carry null, c:405-410).
  const tied = (pid) => {
    const out = { questions: new Set(), offerings: new Set() };
    const fids = new Set(mine(pid).map((f) => f.id));
    for (const c of checkings) {
      if (!fids.has(c.fact_id) || !c.response || typeof c.response !== 'object') continue;
      if (Number.isInteger(c.response.question_id)) out.questions.add(c.response.question_id);
      if (Number.isInteger(c.response.offering_id)) out.offerings.add(c.response.offering_id);
    }
    return out;
  };

  // The list, rebuilt only when what it shows changes (a check that brings nothing new leaves it alone); the focus goes
  // back to the same control (by its data-fk), else to the same field moved over, else to its fact's first control.
  let listSig = null;
  const paintList = (pid) => {
    const view = mine(pid).map((f) => {
      const as = factAssistants(f, checkings, llms, { noComment });
      const t = tallyOf([f]);
      return {
        f, as, prompt: promptOf(as), waits: as.map((a) => factRowWaiting(a, f, { wrote })), t,
        next: t.answers && !t.toCheck && !t.waiting ? nextToCheck(pid, f.id) : null,
      };
    });
    // The first showing of a business with facts: the newest with something to check open, else the newest.
    if (view.length && !openFacts.has(pid)) openSet(pid).add((view.find((v) => v.t.toCheck) ?? view[0]).f.id);
    const rs = (cid) => { const s = rowState.get(cid); return [s ? [s.changing, s.commenting, s.sending, s.err] : null, held.get(cid)?.verdict ?? null]; };
    const sig = JSON.stringify([pid, view.map(({ f, as, prompt, waits, t, next }) => [f.id, f.title, f.description, prompt, waits, t, next?.f.title ?? null,
      notice?.id === f.id ? notice.words : null,
      editors.has(f.id) ? ['edit', editors.get(f.id).busy] : null, confirming?.id === f.id ? ['delete', confirming.busy, confirming.err] : null,
      as.map((a) => [a.llm.id, a.state, a.earlier, a.checking?.id ?? null, a.verdict, a.comment, a.state === 'answered' ? a.checking.response.response_text : null, a.checking ? rs(a.checking.id) : null])])]);
    if (sig === listSig && listBox.firstChild) return;
    listSig = sig;
    const ae = document.activeElement;
    const inside = !!ae && listBox.contains(ae);
    const key = inside ? ae.dataset?.fk : null;
    const factOf = inside ? ae.closest('li.facts-item')?.dataset.fact : null;
    const range = inside && typeof ae.selectionStart === 'number' ? [ae.selectionStart, ae.selectionEnd] : null;
    const top = body.scrollTop;
    replace(listBox, view.length ? h('ul', { class: 'facts-list', role: 'list' }, view.map((v) => factItem(v, pid))) : null);
    if (body.scrollTop !== top) body.scrollTop = top;
    if (!inside || ae === document.activeElement) return;
    const to = ae.isConnected ? ae : (key && listBox.querySelector(`[data-fk="${key}"]`))
      || (factOf && listBox.querySelector(`li.facts-item[data-fact="${factOf}"] :is(button, input, textarea)`));
    if (!to) return toggle.focus({ preventScroll: true });
    to.focus({ preventScroll: true });
    if (range && to === ae) { try { ae.setSelectionRange(...range); } catch { /* not a text field */ } }
  };
  // The item's status (factsMark), and the answers to check for the folded phone menu (onMark).
  let marked = 0;
  const tellMark = (n) => { if (n !== marked) { marked = n; onMark(n); } };
  const paintMark = (pid) => {
    const m = factsMark(mine(pid), checkings, llms, { wrote });
    if (m.kind === 'start') showMark(T.factsMarkStart);
    else if (m.kind === 'toCheck') showMark(T.factsMarkToCheck(m.n), T.factsMarkToCheckSay(m.n));
    else if (m.kind === 'waiting') showMark(T.factsMarkWaiting, T.factsMarkWaitingSay);
    else if (m.kind === 'done') showMark(T.factsMarkDone, T.factsMarkDoneSay);
    else showMark(T.factsMarkCount(m.n));
    tellMark(m.kind === 'toCheck' ? m.n : 0);
  };
  // The overview: one line that says what to do now, and the screen's one filled button. No live region: the menu's
  // status line says news.
  const paintOverview = (t, week = null) => {
    let line;
    const notes = [];
    if (t.toCheck || week?.n) {
      // 55-55: "This week: 5 small checks" (the batch's size) in place of "N answers to check"; 55-56: the batch all
      // marked (a mark may still wait for Undo) reads as a small finish.
      line = !week ? T.factsToCheck(t.toCheck) : week.done === week.n ? T.factsWeekAllDone(week.n) : T.factsWeekTitle(week.n);
      if (t.waiting) notes.push(T.factsMoreWait(t.waiting));
    } else if (t.waiting) {
      line = T.factsWaitingAll;
      notes.push(T.factsWaitingNote);
      if (t.lost) notes.push(T.factsLost(t.lost));
    } else if (t.answers) {
      line = T.factsDone(t);
      if (t.lost) notes.push(T.factsLost(t.lost));
      notes.push(T.factsDoneNote);
    } else line = T.factsNone;
    if (nowLine.textContent !== line) nowLine.textContent = line;
    if (nowNotes.textContent !== notes.join('')) replace(nowNotes, notes.map((x) => h('p', { class: 'facts-now-note' }, x)));
    const had = document.activeElement === goBtn;
    goBtn.hidden = !t.toCheck;
    if (had && goBtn.hidden) addOpen.focus({ preventScroll: true });
    goBtn.classList.toggle('button-secondary', formOpen);
    addOpen.classList.toggle('button-secondary', formOpen || t.toCheck > 0);
    addOpen.setAttribute('aria-expanded', String(formOpen));
    howBtn.setAttribute('aria-expanded', String(howOpen));
  };
  // In the menu; held unseen (.is-held) until the first load's reply (P4: the row is there from the first draw).
  const mount = () => {
    section.classList.toggle('is-held', facts === null && !loadErr);
    if (section.parentNode !== slot || slot.childNodes.length !== 1) replace(slot, section);
  };
  // The column's children for a state: only what differs is taken out, put in or moved (review of 55-49).
  const fill = (...parts) => {
    const want = parts.flat(Infinity).filter(Boolean);
    if (want.length === col.childNodes.length && want.every((n, i) => col.childNodes[i] === n)) return;
    const ae = document.activeElement;
    const top = body.scrollTop;
    for (const n of [...col.childNodes]) if (!want.includes(n)) n.remove();
    want.forEach((n, i) => {
      // The part with the focus is never moved: what stands before it goes after (and then to its own place).
      if (n.parentNode === col && n.contains(ae)) while (col.childNodes[i] !== n) col.append(col.childNodes[i]);
      else if (col.childNodes[i] !== n) col.insertBefore(n, col.childNodes[i] ?? null);
    });
    if (body.scrollTop !== top) body.scrollTop = top;
    if (ae && ae !== document.activeElement && ae.isConnected) ae.focus({ preventScroll: true });
  };

  let drawnFor = null;
  let errSig = null;
  let wasBare = false; // the business on screen was drawn with no fact
  const paint = () => {
    if (!alive() || gone) return;
    const pid = pidNow();
    if (pid !== drawnFor) {
      // Another business on screen: the one before keeps its own add form text, editor and delete question (`kept`;
      // review of step 2: text typed or sent for one business is never left in another's form, and an editor whose
      // Save is on its way comes back with it); the new one gets its own back, and the line of a write of its own that
      // settled meanwhile (`notes`). The status line and the news were about the one before; the checks stop (the new
      // business's window opens with its first showing, or resumes within it).
      if (drawnFor != null) {
        kept.set(drawnFor, { title: addTitle.value, details: addDetails.value, formOpen, idea, confirming });
        onNews(0);
      }
      const k = kept.get(pid);
      kept.delete(pid);
      addTitle.value = k?.title ?? '';
      addDetails.value = k?.details ?? '';
      formOpen = k?.formOpen ?? false;
      idea = k?.idea ?? null;
      paintIdea();
      confirming = k?.confirming ?? null;
      setStatus(notes.get(pid)?.words ?? '', notes.get(pid)?.quiet ?? false);
      notes.delete(pid);
      pressFailed = null;
      looked = null;
      wasBare = false;
      clearErr(addErr, addTitle);
      const name = text(place()?.title);
      replace(headPlace, name ? ` · ${name}` : null);
      const nameLang = langOf(name);
      if (nameLang) headPlace.setAttribute('lang', nameLang); else headPlace.removeAttribute('lang');
      drawnFor = pid;
      stopTimer();
      if (pid != null && facts !== null && !windows.has(pid)) windows.set(pid, Date.now());
    }
    if (pid == null) return replace(slot);
    if (facts === null) {
      // The first load: the item's row held unseen until its reply (judgement call 55-44, review of step 2: a backend
      // without 1.7.0 never shows the item — its row goes on the 404 — and the items under it never move when it comes);
      // a failure: the item "· couldn't load" and Try again.
      if (!loadErr) {
        if (!loading) load();
        return gone ? undefined : mount();
      }
      if (errSig !== `error ${errSeq}`) {
        errSig = `error ${errSeq}`;
        showMark(T.factsMarkFailed);
        tellMark(0);
        const had = !!errBox && errBox.contains(document.activeElement);
        errBox = errorBlock(T.factsCouldntLoad, T.tryAgain, () => load(), loadErr);
        fill(errBox);
        if (had) focusRetry(errBox);
      }
      lock(errBox.querySelector('button'), loading);
      return mount();
    }
    paintMark(pid);
    paintAdd();
    const bare = !mine(pid).length;
    // Facts that come while the first one is being written (a reload): the form stays open under the owner's hands.
    if (wasBare && !bare && (adding || addTitle.value || addDetails.value)) formOpen = true;
    wasBare = bare;
    // 55-60: the batch also before the first fact, when the website gives cards.
    const tally = tallyOf(mine(pid));
    const weekEl = paintWeek(pid, tally.waiting);
    paintOverview(tally, weekEl ? weekNow : null);
    // 55-67: the facts the owner marked both ways, named once above the check (or the overview).
    const split = factsDisagree(mine(pid), checkings, llms);
    const splitWords = split.length ? T.factsDisagreeNote(split.map((d) => text(d.fact.title))) : '';
    if (splitLine.textContent !== splitWords) splitLine.textContent = splitWords;
    // 55-61: the check's own head says it; the press to the next answer is the next card.
    if (weekEl) goBtn.hidden = true;
    paintList(pid);
    const siteEl = bare ? null : paintSite(pid);
    const confirmedEl = bare ? null : paintConfirmed(pid);
    // After the window, while something is still awaited: "Some answers have not come. · Look for new answers".
    const late = !windowOpen(pid) && awaiting(pid);
    lock(check, asked?.pid === pid);
    const failed = pressFailed ? `${T.factsCouldntLoad}${pressFailed.status === 0 ? ` ${T.checkConnection}` : ''}` : '';
    if (checkErr.textContent !== failed) replace(checkErr, failed);
    addHead.hidden = !bare;
    addCancel.hidden = bare;
    col.classList.toggle('is-start', bare);
    const inForm = addForm.contains(document.activeElement);
    // A press keeps its line until its reply (the focus stays on its button meanwhile); a failed one keeps it only while
    // something is still awaited (review of step 2: a later check that brings every answer ends it).
    const footNow = !bare && (late || (pressFailed && awaiting(pid)) || (reading && document.activeElement === check)) ? foot : null;
    const how = howOpen ? [intro, example] : [];
    // 55-63 (owner, staging 6 Dec 2026): the 55-49 list and the old website block no longer stand open under the check —
    // folded into "All your facts" at the bottom (review: delete, edit and waiting facts live only there).
    if (!bare) {
      const n = `(${mine(pid).length})`;
      if (allCount.textContent !== n) allCount.textContent = n;
      const want = [allBox.firstChild, allBox.children[1], siteEl, listBox].filter(Boolean);
      if (want.length !== allBox.children.length || want.some((n2, i) => allBox.children[i] !== n2)) {
        for (const n2 of [...allBox.children]) if (!want.includes(n2)) n2.remove();
        want.forEach((n2) => allBox.appendChild(n2));
      }
    }
    fill(bare ? [weekEl, intro, example, addForm] : [weekEl ? null : overview, splitWords ? splitLine : null, weekEl, bar, formOpen ? addForm : null, how, confirmedEl,
      allBox, footNow, !footNow && looked === pid ? lookedLine : null]);
    // The form folded with the focus in it: the focus to the press that opens it.
    if (inForm && !addForm.isConnected) addOpen.focus({ preventScroll: true });
    mount();
    clampAll();
    schedule();
    onShown(open);
  };
  const draw = () => steady(paint);

  const close = () => { if (open) setOpen(false); };
  // 55-60 (owner): nothing is sent without Send — a mark not sent when the page goes is dropped with it.
  const stop = () => { stopTimer(); window.removeEventListener('beforeunload', onUnload); };
  return { draw, close, stop, tied: () => tied(pidNow()), isOpen: () => open };
}

// ---------------------------------------------------------------- analytics

// ТЗ v5 §1: the screen's memory, for as long as the analytics screen lives (a route change or a reload drops it):
// `points`: `${place}:${question}:${llm}` → that assistant's answers to that question in time order (timeline());
// `details`: answer id → its GET /analytics_data/:id.json; `inflight`: id → the request on its way (one per id);
// `series`: series key → the GET /analytics_data.json on its way (one per key, review R1/F8); `slots`: the page's two
// places for those (review R3/F7). Nothing of it is stored anywhere else.
const newMem = () => ({ points: new Map(), details: new Map(), inflight: new Map(), series: new Map(), slots: newSlots(2) });
// Owner's decisions of 29 Oct 2026: a question created less than a day ago and with no answers in memory is "Asked
// tonight" (the nightly automation asks it once a night).
const DAY_MS = 24 * 60 * 60 * 1000;
const pointsKey = (placeId, questionId, llmId) => `${placeId}:${questionId}:${llmId}`;
const pointsPath = (placeId, questionId, llmId) => `/analytics_data.json?place_id=${placeId}&question_id=${questionId}&llm_id=${llmId}`;
// GET /suggested_offerings for one business (c:740; required, strictly: the backend's answer to question 85, 11 Nov 2026).
const suggestedPath = (placeId) => `/suggested_offerings?place_id=${placeId}`;

// Review R3/F7: at most `limit` requests on their way at once for the whole page. take() waits for a place; give()
// hands it to the next in line (first come, first served) or frees it.
function newSlots(limit) {
  let busy = 0;
  const line = [];
  return {
    take: () => new Promise((resolve) => { if (busy < limit) { busy += 1; resolve(); } else line.push(resolve); }),
    give: () => { const next = line.shift(); if (next) next(); else busy -= 1; },
  };
}
// What a series request rejects with when, its turn come, nobody wants it any more (the question changed, the dialog
// closed, the screen left): it is never sent. Callers see it only once they are not live themselves.
const STALE = Object.freeze({ stale: true });

// ТЗ v5 A.5/C.3, review R1/F8/R3/F7: one assistant's answers to one question, GET /analytics_data.json, through the
// page's two slots (the chart's queue, an assistant switched on, the matrix and the popup's tabs all share them, so
// never more than two are on their way). A request already on its way for the key is awaited, not sent again:
// `wanted` joins the ones that wait for it, and once its slot comes it is sent only if one of them still wants it.
// The answer lands in memory (one request per key at a time, so an older answer never overwrites a newer one).
function memSeries(mem, placeId, questionId, llmId, wanted = () => true) {
  const key = pointsKey(placeId, questionId, llmId);
  const going = mem.series.get(key);
  if (going) { going.wants.push(wanted); return going.req; }
  const entry = { wants: [wanted], req: null };
  entry.req = (async () => {
    await mem.slots.take();
    try {
      if (!entry.wants.some((f) => f())) throw STALE;
      const { data } = await api('GET', pointsPath(placeId, questionId, llmId));
      const pts = timeline(data);
      mem.points.set(key, pts);
      return pts;
    } finally {
      mem.slots.give();
      if (mem.series.get(key) === entry) mem.series.delete(key);
    }
  })();
  mem.series.set(key, entry);
  return entry.req;
}

// ТЗ v5 §1: one answer's detail, from the page's memory, or one GET /analytics_data/<id>.json kept there once it comes
// (whoever still waits for it). A request already on its way for this id is awaited, not sent again. The popup, the
// PDF and the competitors (D) all read through it.
function memDetail(mem, id) {
  if (mem.details.has(id)) return Promise.resolve(mem.details.get(id));
  let req = mem.inflight.get(id);
  if (!req) {
    req = api('GET', `/analytics_data/${id}.json`).then(({ data }) => { mem.details.set(id, data); return data; })
      .finally(() => mem.inflight.delete(id));
    mem.inflight.set(id, req);
  }
  return req;
}

// ТЗ v5 §1: tasks (functions that return a promise) start in order, at most `limit` at a time. `live()` is asked
// before each start: once it says no, nothing new is sent (a request already on its way is not aborted, api.js has no
// signal; its answer still lands in memory). Resolves to { ok: [{ i, value }], failed: [{ i, err }], stopped }.
export async function queue(tasks, { limit = 1, live = () => true, onStep = () => {} } = {}) {
  const ok = [], failed = [];
  let next = 0, stopped = false;
  const worker = async () => {
    while (next < tasks.length) {
      if (!live()) { stopped = true; return; }
      const i = next++;
      try { ok.push({ i, value: await tasks[i]() }); } catch (err) { failed.push({ i, err }); }
      onStep(i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, tasks.length) }, worker));
  return { ok, failed, stopped };
}

// ТЗ v5 A.3 / ТЗ v6 §2: each assistant's colour, shape and line, by its index among the active ones (the order of
// GET /llms), so an assistant keeps them whatever else is chosen, alone on the chart or with others. `slot` is the
// colour: the class series-<slot> sets --series to --series-<slot> (styles.css). The shape and the dash say it a second
// time (colour vision, forced colours): six shapes, no two alike (review v6 F2/F6: the sixth is a plus, not a second
// circle), so from five assistants on the shape is the cue that never fails. Filled in the assistant's colour = named,
// hollow with its colour = not named; the accent is never on a data mark (it means "your business" only).
export const SERIES_STYLES = [
  { slot: 1, shape: 'circle', dash: null },
  { slot: 2, shape: 'square', dash: '6 4' },
  { slot: 3, shape: 'diamond', dash: '2 3' },
  { slot: 4, shape: 'triangle', dash: '10 3 2 3' },
  { slot: 5, shape: 'triangle-down', dash: '14 4' },
  { slot: 6, shape: 'plus', dash: '1 3' },
];
// Review v6 F12: from the seventh assistant on there is no seventh colour: the neutral ink (slot 0) with the shape and
// dash of the slot it comes round to, so the seventh never looks like the first; an assistant not in the list (none
// should be) takes the neutral circle rather than the first assistant's style.
export const seriesOf = (llm, activeLlms = []) => {
  const i = activeLlms.findIndex((l) => l.id === llm?.id);
  if (i < 0) return activeLlms.length ? { slot: 0, shape: 'circle', dash: null } : SERIES_STYLES[0];
  return i < SERIES_STYLES.length ? SERIES_STYLES[i] : { ...SERIES_STYLES[i % SERIES_STYLES.length], slot: 0 };
};
// The class that colours an assistant's marks (and whatever is inside the element that carries it).
const seriesClass = (llm, activeLlms) => `series-${seriesOf(llm, activeLlms).slot}`;
// Half the box of each shape, in radii: a shape of radius r fits in a square of ±K·r around its centre.
export const SHAPE_K = { circle: 1, square: 0.9, diamond: 1.25, triangle: 1.25, 'triangle-down': 1.25, plus: 1.15 };

// Switches (hotel, offering, question, AI assistants, period) live in the address, so a reload opens the same view.
async function analyticsScreen(ctx) {
  const main = shell({ deep: true, wide: true });
  replace(main, skeleton(1, 'skeleton-title'), skeleton(6));

  let places, offerings, questions, llms;
  // Review C-6: right after sign-in the list just read by the start screen (once; Try again and later visits read it).
  const handed = handedPlaces;
  handedPlaces = null;
  // Owner's decision (2) of 5 Nov 2026: the card "Suggested from AI answers"; its failure never stops the page (the card
  // says so). 11 Nov 2026 (?place_id= required): the card asks for the business on screen once the page has read
  // the user's businesses (never an id from the address before it is known to be theirs), one GET per business while
  // the page lives; a switch back draws from memory (its Try again sends one more).
  try {
    [places, offerings, questions, llms] = (await Promise.all([
      handed ? { data: handed } : api('GET', '/places'),
      api('GET', '/offerings'),
      api('GET', '/questions'),
      api('GET', '/llms'),
    ])).map((r) => records(r.data));
  } catch (err) {
    return handleLoadError(ctx, main, err, render);
  }
  if (!ctx.alive()) return;
  const params = new URLSearchParams(location.search);
  const wanted = (key) => (params.has(key) ? Number(params.get(key)) : null);
  if (wanted('place') != null && !places.some((p) => p.id === wanted('place'))) return notFound(main);
  if (places.length === 0) return navigate(paths.newHotel(), { replace: true });

  const activeLlms = llms.filter((l) => l.active);
  // ТЗ v5 A.1: the chosen assistants, always in the order of GET /llms. Unknown and inactive ids are dropped, repeats
  // merged; with none left, the first active one ("llm=1" links keep working as before).
  const pickLlms = (want) => {
    const ids = new Set([want].flat().filter((v) => v != null && v !== '').map(Number));
    const chosen = activeLlms.filter((l) => ids.has(l.id));
    return chosen.length ? chosen : activeLlms.slice(0, 1);
  };
  const pick = (options, id) => options.find((o) => o.id === id) || options[0] || null;
  const sel = { llms: [] };
  // Review UX8: the choice before "All" was pressed (null: none), for the press that goes back.
  let beforeAll = null;
  // Owner's decision 84 revised (11 Nov 2026, evening): the tag pressed in step 2's tag line, { offering, tag } (ids;
  // null: none, every question shown). One tag at a time; page memory only (not in the address, nothing sent). It is
  // its offer's: step 2 drawn for another offer (a business or an offer switched) drops it (questionsColumn), so
  // coming back finds every question shown; the pressed offer pressed again keeps it.
  let tagFilter = null;
  // Build 55-52 (contract 1.8.1, owner's decision of 4 Dec 2026): step 2's language and time-of-day filters, as the
  // tag's: { offering, key, title } (key: a language id; a dayphase id or 'none'), page memory only, dropped with
  // another offer or when no question carries the value any more.
  let langFilter = null;
  let phaseFilter = null;
  const filtersNow = () => ({ tag: tagFilter?.tag ?? null, lang: langFilter?.key ?? null, phase: phaseFilter?.key ?? null });
  // Build 55-39 P4 (function tags): "More tags (n)" pressed, for the offer whose step 2 is drawn (another offer starts
  // folded again).
  let tagsOpen = false;
  let tagsOpenFor = null;
  // Build 55-68: step 2's "Paused questions (n)" opened, for the offer whose step 2 is drawn (another offer starts
  // folded again).
  let pausedOpen = false;
  let pausedOpenFor = null;
  // tz-1.3.0 §C.1: every question of the offer, the active ones first, then the paused ones (owner's decision (1) of
  // 5 Nov 2026: "active: false" only means out of the nightly automatic updates), each group in the order of GET
  // /questions. The default is the first active one (else the first); a paused one in the address is chosen too.
  const questionsOf = (offering) => (offering ? [
    ...questions.filter((q) => q.offering_id === offering.id && q.active),
    ...questions.filter((q) => q.offering_id === offering.id && !q.active),
  ] : []);
  const resolve = (from) => {
    sel.place = pick(places, from.place);
    const placeOfferings = offerings.filter((o) => o.place_id === sel.place.id);
    sel.offering = pick(placeOfferings, from.offering);
    const offeringQuestions = questionsOf(sel.offering);
    sel.question = pick(offeringQuestions, from.question);
    sel.llms = pickLlms(from.llm);
    return { placeOfferings, offeringQuestions };
  };
  // ТЗ v5 B: the period, from the address only ("period=7" / "period=30"; anything else is all answers).
  let period = periodFromUrl(params.get('period'));
  const ids = () => ({ place: sel.place?.id, offering: sel.offering?.id, question: sel.question?.id,
    llm: sel.llms.map((l) => l.id), period: period ?? undefined });
  // An assistant's name: the product ("Claude"), or its full name where another active one is the same product.
  const nameOf = (llm) => (activeLlms.some((l) => l.id !== llm.id && productName(l) === productName(llm)) ? assistantText(llm) : productName(llm));
  const styleOf = (llm) => seriesOf(llm, activeLlms);
  // Owner's decisions of 29 Oct 2026: an active question is asked by the nightly automation, once a night. "Asked
  // tonight" marks one that is known to have no answers: no assistant's answers to it in memory, and either created
  // less than 24 hours ago or loaded with zero answers for every chosen assistant. A paused one, or one with an
  // answer in memory, never; read from memory only (no request).
  const askedTonight = (q, place = sel.place) => {
    if (!q?.active || !place) return false;
    const loaded = (l) => mem.points.get(pointsKey(place.id, q.id, l.id));
    if (activeLlms.some((l) => loaded(l)?.length)) return false;
    const born = Date.parse(q.created_at);
    if (Number.isFinite(born) && Date.now() - born < DAY_MS) return true;
    return sel.llms.length > 0 && sel.llms.every((l) => loaded(l));
  };
  // Owner's decision of 9 Nov 2026 (insights without the backend): how many AI assistants named the business at least
  // once for question `q` in the chart's period, of those that answered it then: { k, n }, from memory only (no
  // request). null while one of the active assistants' answers to it is not in memory.
  const agreeOf = (q, place = sel.place) => {
    if (!q || !place || !activeLlms.length) return null;
    const all = activeLlms.map((l) => mem.points.get(pointsKey(place.id, q.id, l.id)));
    if (all.some((pts) => !pts)) return null;
    const now = chartNow ?? Date.now();
    const answered = all.map((pts) => inPeriod(pts, period, now)).filter((pts) => pts.length);
    return { k: answered.filter((pts) => pts.some(isNamed)).length, n: answered.length };
  };
  // Step 2 shows it under a question once every active assistant's answers to it are in memory (the matrix loads
  // them all), with two or more assistants that answered: one says nothing about agreement.
  const agreeWords = (q) => {
    const a = activeLlms.length > 1 ? agreeOf(q) : null;
    return a && a.n > 1 ? T.namedByAssistants(a.k, a.n) : '';
  };
  // Step 2 (and an open editor) follow what memory says after each load, in place (the focus stays): the labels only.
  let tonightShown = '';
  const tonightKey = () => questionsOf(sel.offering).map((q) => `${q.id}:${askedTonight(q) ? 1 : 0}:${agreeWords(q)}`).join(',');
  const syncTonight = () => {
    if (!ctx.alive()) return;
    const key = tonightKey();
    if (key === tonightShown) return;
    tonightShown = key;
    for (const q of questionsOf(sel.offering)) {
      const b = main.querySelector(`.switch[data-focus="question-${q.id}"]`);
      if (b) replace(b, questionLabel(q));
    }
    repaintQuestions();
  };
  // §C.1 / 29 Oct 2026 / 5 Nov 2026: a paused question, or one asked tonight, says so on its own line under its text
  // (", " for screen readers only).
  // 9 Nov 2026: "Named by 3 of 4 AI assistants" on a line of its own under them (agreeWords).
  // Build 55-41, step 3 (contract 1.6.0: a question with `point` is a geo question asked from that point, c:737;
  // judgement call 55-41): "Asked from Trafalgar Square" on the first line under the text (the question's own fact,
  // before its status), part of the button's name ("…, Asked from Trafalgar Square, Asked tonight").
  // Build 55-52 (contract 1.8.1, owner's decision of 4 Dec 2026): small badges from the question's data only: its
  // language's title, its time of day ("Morning 8–10 UTC": UTC hours, backend answer of 5 Dec 2026), its days ("Fri, Sun"; none for an
  // empty list). Each with a screen-reader prefix ("Language: French"). null when there is none.
  const qBadges = (q, cls) => {
    const l = questionLanguage(q);
    const p = questionDayphase(q);
    const days = questionWdays(q);
    const items = [
      l ? [T.badgeLanguage, l.title, 'q-badge-lang'] : null,
      p ? [T.badgePhase, T.badgePhaseText(p), 'q-badge-phase'] : null,
      days.length ? [T.badgeDays, days.map(dayShort).join(', '), 'q-badge-days'] : null,
    ].filter(Boolean);
    return items.length ? h('span', { class: cls }, items.map(([sr, words, k], i) => [
      i ? h('span', { class: 'sr-only' }, ', ') : null,
      h('span', { class: `q-badge ${k}` }, h('span', { class: 'sr-only' }, `${sr}: `), words)])) : null;
  };
  // "Asked tonight", or (a time of day or set days: it may not be tonight) "Not asked yet".
  const tonightWords = (q) => (whenAsked(q) ? T.notAskedYet : T.askedTonight);
  // Build 55-52 (contract 1.8.1): the question's badges (language, time of day, days) on a line after "Asked from";
  // a question with a time of day or set days reads "Not asked yet" instead of "Asked tonight".
  const questionLabel = (q) => {
    const geoWords = askedFromText(questionPoint(q));
    const geo = geoWords ? h('span', { class: 'q-status q-geo' }, geoWords) : null;
    const badges = qBadges(q, 'q-status q-badges');
    const mark = !q.active ? h('span', { class: 'q-status q-status-paused' }, T.paused)
      : askedTonight(q) ? h('span', { class: 'q-status q-status-tonight' }, tonightWords(q)) : null;
    const agree = agreeWords(q);
    const line = agree ? h('span', { class: 'q-status q-agree' }, agree) : null;
    return geo || badges || mark || line ? [h('span', { class: 'q-text', lang: questionTextLang(q) }, q.text),
      geo ? [h('span', { class: 'sr-only' }, ', '), geo] : null,
      badges ? [h('span', { class: 'sr-only' }, ', '), badges] : null,
      mark ? [h('span', { class: 'sr-only' }, ', '), mark] : null,
      line ? [h('span', { class: 'sr-only' }, ', '), line] : null] : q.text;
  };

  const mem = newMem();
  // One series, through the page's memory (memSeries: one request per key, two at a time for the whole page).
  const fetchSeries = (place, question, llm, wanted) => memSeries(mem, place.id, question.id, llm.id, wanted);
  // Review F16: the moment the chart's period ends (its last drawing); the matrix counts with the same one, so two
  // screens never disagree on "named k of n in the last 7 days" on a page left open.
  let chartNow = null;

  // Step 4 lives across re-renders: its title with the period beside it, the one live region (#chart-summary, for
  // screen readers) and the chart box, whose content alone changes when the question, the assistants or the period
  // change.
  const chartTitle = h('h3', { id: 'chart-title', class: 'chart-title step' }, T.chartTitle);
  const summary = h('p', { id: 'chart-summary', class: 'sr-only', 'aria-live': 'polite', 'aria-atomic': 'true' });
  const chart = h('div', { class: 'chart-area' });
  const periodKey = (d) => (d ? String(d) : 'all');
  const periodButtons = [[7, T.period7], [30, T.period30], [null, T.periodAll]].map(([d, label]) => h('button', {
    type: 'button', class: 'period-btn', 'aria-pressed': String(d === period), 'data-period': periodKey(d),
    onclick: () => setPeriod(d),
  }, label));
  const periodBox = h('div', { class: 'period', role: 'group', 'aria-label': T.period, hidden: true }, periodButtons);
  const chartHead = h('div', { class: 'chart-head' }, chartTitle, periodBox);
  let chartGen = 0;
  // Per assistant, for the question on screen: { state: 'loading' } or { state: 'error', err }; none = in memory.
  const status = new Map();

  // ТЗ v5 B: a period changes only what is drawn (no request); the address keeps it, the focus stays on its button.
  const setPeriod = (d, { focusAll = false } = {}) => {
    period = d;
    for (const b of periodButtons) b.setAttribute('aria-pressed', String(b.dataset.period === periodKey(d)));
    history.replaceState(null, '', paths.analytics(ids()));
    drawChart();
    if (focusAll) periodButtons[2].focus({ preventScroll: true });
  };

  // The pressed state of one row of switches, in place (the focus and the scroll stay).
  const syncPressed = (key) => {
    for (const b of main.querySelectorAll(`[data-focus^="${key}-"]`)) {
      const on = b.dataset.focus === 'llm-all' ? sel.llms.length === activeLlms.length
        : key === 'llm' ? sel.llms.some((l) => b.dataset.focus === `llm-${l.id}`) : b.dataset.focus === `${key}-${sel[key]?.id}`;
      b.setAttribute('aria-pressed', String(on));
    }
  };
  // Review of P14 (12 Nov 2026): from 960px step 4's question line is hidden, the question being pressed in step 2
  // beside it (ТЗ v3 A, by CSS); while the tag filter leaves the chosen question out of step 2's list, the line shows
  // on every width (the class on the chart box), so step 4 still names it (decision 84 revised: it stays chosen). Set
  // by a tag press and by every chart drawing (a question chosen, a filter dropped: each draws the chart after).
  // Build 55-39 P4 (function tags): step 4's question line then ends " · not tagged “long”" (the dot hidden from screen
  // readers, a comma read instead), so it says why the question is not in step 2's list.
  // Build 55-52: any of step 2's filters (tag, language, time of day) may leave the chosen question out; the tag's
  // words when the tag alone does, else "hidden by the filters".
  const unlisted = () => !!sel.question && !passesQuestionFilters(sel.question, filtersNow());
  const untaggedNote = () => (unlisted() ? h('span', { class: 'chart-untagged' },
    h('span', { class: 'chart-untagged-dot', 'aria-hidden': 'true' }, ' · '), h('span', { class: 'sr-only' }, ', '),
    tagFilter && passesQuestionFilters(sel.question, { ...filtersNow(), tag: null }) ? T.notTagged(tagFilter.title) : T.notInFilters) : null);
  const syncUnlisted = () => {
    chart.classList.toggle('is-unlisted', unlisted());
    const line = chart.querySelector('.chart-question');
    if (!line) return;
    line.querySelector('.chart-untagged')?.remove();
    const note = untaggedNote();
    if (note) line.append(note);
  };

  // ТЗ v6 §4.7: redraws step 1 only (set by show()).
  let drawOfferings = () => {};
  // tz-1.3.0 §B.5: redraws step 2 only (set by show()), after the questions editor changed the questions.
  let drawQuestions = () => {};
  // The open questions editor's list, painted again (set by openQuestions()).
  let repaintQuestions = () => {};
  // tz-1.3.0 §A.4 (review v6 F2): the suggestions added, or being added, for the whole page (newAdds()): one POST at a
  // time for the page.
  const suggestAdds = newAdds();

  // ТЗ v6 §4.7: the page's offerings again (GET /offerings, as on load), and step 1 redrawn alone. If that read fails,
  // the created records (each one of its `pid`'s) are added; else nothing: the offer is there on the next load.
  // Review b28 F1: two Adds in a row send two reads; only the reply to the newest one is used (an older, slower reply
  // would drop the second offer), and the records created since the last reply used are kept for its failure.
  let offeringsRead = 0;
  const createdSince = [];
  const reloadOfferings = async (created, pid) => {
    const mine = ++offeringsRead;
    if (created && Number.isInteger(created.id) && created.place_id === pid && text(created.title).trim()) createdSince.push(created);
    try {
      const { data } = await api('GET', '/offerings');
      if (!ctx.alive() || mine !== offeringsRead) return;
      offerings = records(data);
      createdSince.length = 0;
    } catch (err) {
      if (err?.isAuth || !ctx.alive() || mine !== offeringsRead) return;
      if (!(err instanceof ApiError)) console.error(err);
      if (!createdSince.length) return;
      offerings = [...offerings.filter((o) => !createdSince.some((c) => c.id === o.id)), ...createdSince];
    }
    // Review b28 F3: the first offer of a business with none is chosen, as on load (step 1 pressed, step 2 and step 4
    // for it; it has no question yet, so no request), instead of step 4 still asking to add one.
    if (!sel.offering && offerings.some((o) => o.place_id === sel.place?.id)) {
      resolve({ ...ids(), offering: null, question: null });
      history.replaceState(null, '', paths.analytics(ids()));
      drawOfferings();
      drawQuestions();
      loadChart();
    } else drawOfferings();
    // Review b28 F6: a title the read brought as an offering (added elsewhere) is no longer suggested.
    suggestCard.draw();
    // "From your website" hides and counts by the same titles (decision 83).
    webCard?.draw();
  };

  // Owner's decision (2) of 5 Nov 2026: "Suggested from AI answers" as a card under step 1 (in its column, under "Edit
  // what you offer"); package P3 (owner's decision of 5 Nov 2026): one closed line on every width, open it shows every
  // suggestion of the business on screen as a chip in its own scroll, a chip opens its detail with Add (one POST
  // /offerings, one GET /offerings, step 1 redrawn, the chip gone). Its slot is one node for the page: step 1 is rebuilt
  // around it, so the chips, their states and the focus in them stay.
  // Owner's decision of 9 Nov 2026: the card leaves step 1 for a menu on the left of the page ("Insights"), the first of
  // the blocks that will open from there one by one. From 1024px the menu is fixed at the window's left edge and the
  // card's chips open in a panel beside it, the page moving right (nothing covered); narrower, the menu is a line at
  // the top of the page and the card opens downwards there.
  // Owner's decision 77 (11 Nov 2026; it replaces "only while it holds the card"): the menu shows whenever a business
  // is open, its items in this order: "Suggested from AI answers" (the card, none when there is nothing to suggest),
  // "From your website" (decision 83: not in this build; its block goes right after the card, as a side-block of
  // panelGroup), "Summary of AI answers" (decision 79, decided on 12 Nov 2026: shown whenever a question is chosen, so
  // the menu shows for every business with a chosen question) and "Why am I not in AI answers?" (readers, below). Only
  // a menu with no item at all (nothing to suggest and no reader shown: no question chosen) is not drawn (CSS :has), so
  // there is never an empty "Insights"; nor during the first load (the aside comes with the page's first drawing).
  // `sideSay`: the menu's status line (screen readers only), which reads out "Summary of AI answers · ready" once.
  // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function "menuIA", boards Main and Phone; owner's question
  // 8): two groups, each label (an h3) drawn only while its group has an item (CSS :has). "Your business": the card
  // (whose head is now an h4 under it). "This question": the chosen question under the label (Georgia italic, quoted by
  // CSS, its lang from langOf; set by syncReaders), then the reading items. Stable items sit above conditional ones, as
  // decision 77 orders them, so an item that comes never moves the others. Owner's question 9: on a phone (CSS, under
  // 600px), from 3 items, the menu folds into one row, `sideToggle` (closed by default: the chart stays on the first
  // screen), which carries the news; syncSide counts the items and draws it.
  const suggestSlot = h('div', { class: 'suggest-card-slot' });
  // "From your website" (decision 83, behind WEB_OFFERINGS: false, no slot at all): its item right after the card.
  const webSlot = WEB_OFFERINGS ? h('div', { class: 'web-card-slot' }) : null;
  // Build 55-44, step 2 (owner's decision 1 of 29 Nov 2026; FACTS false: no slot at all): "Facts about your business",
  // whenever a business is open (even with no fact, so the first can be added), unless
  // GET /facts answers 404 (factsBlock).
  // Build 55-49: FACTS_PLACE 'workspace' puts it first in the group (the owner, 30 Nov 2026: facts must be important).
  const factsSlot = FACTS ? h('div', { class: 'facts-card-slot' }) : null;
  const businessSlots = FACTS_PLACE === 'workspace' ? [factsSlot, suggestSlot, webSlot] : [suggestSlot, webSlot, factsSlot];
  const readerList = h('ul', { class: 'side-items', role: 'list' });
  const sideSay = h('p', { class: 'sr-only', role: 'status' });
  // What the status line says: "Summary of AI answers is ready." or, with WEB_OFFERINGS, "New from your website: 2.".
  // Each piece of news is an event, said once as it comes, and the newest one stays (`lineSay`); `wasReady` is the
  // summary's "· ready" as paintMarks last saw it, so its words come only when it turns ready, never again while the
  // mark stays (new rows from a check are said even then).
  let lineSay = '';
  let wasReady = '';
  const sideCaption = h('p', { class: 'side-caption' });
  // Build 55-41, step 3 (c:737; judgement call 55-41): under the question's caption a geo question's "Asked from …" (its
  // own quiet line, outside the quoted caption; empty, so not drawn, for any other question; set by syncReaders).
  const sideGeo = h('p', { class: 'side-caption-geo' });
  // Build 55-41 (contract 1.6.0, c:254-255; judgement call 55-41): a third group between them, "This offer", drawn
  // whenever an offer is chosen in step 1: the offer's title under the label (as the question's, unquoted; set by
  // syncReaders), then its two reading items (readerRows' group 'offer'). Its own classes (not .side-caption /
  // .side-items), so what reads the question's caption and list finds it alone.
  const offerCaption = h('p', { class: 'side-offer-caption' });
  const offerList = h('ul', { class: 'side-offer-items', role: 'list' });
  const sideBody = h('div', { class: 'side-body', id: 'side-body' },
    h('div', { class: 'side-group side-group-business' }, h('h3', { class: 'side-group-title' }, T.sideBusiness), businessSlots),
    h('div', { class: 'side-group side-group-offer' }, h('h3', { class: 'side-group-title' }, T.sideOffer), offerCaption, offerList),
    h('div', { class: 'side-group side-group-question' }, h('h3', { class: 'side-group-title' }, T.sideQuestion), sideCaption, sideGeo, readerList));
  let sideOpen = false; // the folded menu opened on a phone (page memory)
  const sideToggle = h('button', {
    type: 'button', class: 'side-toggle', 'aria-expanded': 'false', 'aria-controls': 'side-body',
    onclick: () => { sideOpen = !sideOpen; syncSide(); },
  });
  // 55-63 (owner): with a panel open beside the menu, "← Back" under "Insights" closes it (as its Close, with the same
  // question when facts are not sent), back to the main screen. Shown by CSS only while a panel is open (from 1024px).
  const sideBack = h('button', {
    type: 'button', class: 'link side-back', 'aria-label': T.sideBackLabel,
    onclick: () => side.querySelector('.side-block.is-open .suggest-close')?.click(),
  }, h('span', { class: 'side-back-arrow', 'aria-hidden': 'true' }, '\u2190'), ' ', T.sideBack);
  const side = h('aside', { class: 'side', 'aria-labelledby': 'side-title' },
    h('h2', { class: 'side-title', id: 'side-title' }, T.sideTitle), sideBack, sideToggle, sideBody, sideSay);
  // Decision 77: one side panel at a time (panelGroup). The card is the only one in this build.
  const panels = panelGroup();
  const suggestCard = suggestBlock({
    slot: suggestSlot, place: () => sel.place, adds: suggestAdds, ids: 'suggest-card',
    alive: () => ctx.alive(), pageAlive: () => ctx.alive(),
    titles: () => offerings.filter((o) => o.place_id === sel.place?.id).map((o) => text(o.title)),
    onAdded: async (created, title, say, pid) => {
      say(T.suggestAddedNote(title));
      await reloadOfferings(created, pid);
    },
    onOpen: () => panels.opened('suggest'),
  });
  panels.add('suggest', () => suggestCard.close());
  // "From your website" (the design spec's function "webOfferings"; WEB_OFFERINGS false: none of it): the card's Add
  // map and its Add's follow-up (the line, one GET /offerings, step 1 redrawn); its own panel in the same group; its
  // news said by the menu's status line; its checks end with the page.
  const webCard = WEB_OFFERINGS ? webBlock({
    slot: webSlot, place: () => sel.place, adds: suggestAdds, alive: () => ctx.alive(),
    titlesOf: (pid) => offerings.filter((o) => o.place_id === pid).map((o) => text(o.title)),
    onAdded: async (created, title, say, pid) => {
      say(T.suggestAddedNote(title));
      await reloadOfferings(created, pid);
    },
    onOpen: () => panels.opened('web'),
    onRows: (pid) => { if (sel.place?.id === pid) factsCard?.draw(); },
    onNews: (n) => {
      if (n > 0) {
        sideSay.textContent = '';
        lineSay = T.webNewSay(n);
      } else if (lineSay !== T.summaryReadySay) lineSay = '';
      paintMarks();
    },
  }) : null;
  if (webCard) {
    panels.add('web', () => webCard.close());
    ctx.onCleanup(() => webCard.stop());
  }
  // "Facts about your business" (build 55-44, step 2; FACTS false: none of it): its own panel in the same group, its
  // news ("Facts: 2 new answers to check.") said once by the menu's status line, its checks ended with the page.
  // Build 55-49: the answers to check, for the folded phone menu ("Insights · 2 to check").
  let factsSaid = '';
  let factsToCheck = 0;
  let factsReady = false; // 55-55: syncTie reads factsCard only once it exists (its first setOpen comes during its build)
  const factsCard = FACTS ? factsBlock({
    slot: factsSlot, place: () => sel.place, llms, nameOf, alive: () => ctx.alive(),
    onOpen: () => panels.opened('facts'),
    onMark: (n) => { factsToCheck = n; syncSide(); },
    // 55-55: the "From your website" rows the page already holds (website ↔ facts), and the menu's question and offer
    // groups hidden beside the open panel unless its checkings belong to them by data (syncTie).
    siteRows: (pid) => webCard?.rows(pid) ?? null,
    onShown: () => { if (factsReady) syncTie(); },
    onNews: (n) => {
      if (n > 0) {
        sideSay.textContent = '';
        lineSay = factsSaid = T.factsNewSay(n);
      } else if (lineSay === factsSaid) lineSay = '';
      paintMarks();
    },
  }) : null;
  factsReady = true;
  if (factsCard) {
    panels.add('facts', () => factsCard.close());
    ctx.onCleanup(() => factsCard.stop());
  }
  // Build 55-55 (owner, 5 Dec 2026): while "Facts about your business" is open, the menu's "This question" and "This
  // offer" show only a question / offer that a checking of the business answers by data (its response's
  // question_id / offering_id); fact answers carry neither (c:405-410), so they are hidden beside a fact check.
  function syncTie() {
    if (!factsReady) return;
    const on = !!factsCard?.isOpen();
    const t = on ? factsCard.tied() : null;
    side.classList.toggle('is-q-off', on && !t.questions.has(sel.question?.id));
    side.classList.toggle('is-o-off', on && !t.offerings.has(sel.offering?.id));
  }

  // Owner's decision 77: the blocks that hold long AI texts are items of the menu for the question chosen in step 2;
  // each opens a wide reading dialog (readingDialog) that names the business, the offer and that question. An item is
  // shown only while a question is chosen and its `shown()` says so (syncReaders, with every final state of step 4):
  // with no question it has nothing to work on. Opening one sends nothing by itself: `fill(sheet, base)` draws its
  // block into the dialog and sends only the one request the block needs, on its own presses (rule Р1; decision 81);
  // it may return { escape, onClose } (sheetDialog's). `base`: the business, offer and question the dialog was opened
  // for (a snapshot). "Summary of AI answers" (decision 79, decided on 12 Nov 2026; package P7 of build 55-37) is shown
  // whenever a question is chosen; its block is summaryBlock (one GET /summaries?question_id= on opening with
  // nothing in memory, one POST /summaries per press of Make), and `mark()` adds " · writing…" / " · ready" to its
  // words (summaryMark). "Why am I not in AI answers?" (decision 81 revised, on backend 94) is shown only while step 4
  // shows answers to the chosen question and none of them gives the business a position (noneRanked of
  // `stepAnswers`); its block is whyBlock (P9: one POST /responses/why_because per press, for the question its dialog
  // names).
  let stepAnswers = null; // the answers step 4 shows now (drawChart), null while it shows none
  let stepLlms = []; // the assistants whose answers those are (build 55-39 P3: the why dialog's chart line)
  let stepWaiting = false; // step 4 waits for a chosen assistant's answers (its loading line or a loading compare row)
  // Build 55-39 P3 (the design spec, function "why"): what the why dialog states about the chart, from what step 4 shows
  // when it opens (a snapshot: the dialog stays as it was when the rule turns false), and its two links. The chart line
  // names the assistants as step 4 does (nameOf), the answers they gave in the period and how many named the business
  // without a place; the period as its button reads it. The intro follows: never named, or named but never given a place.
  const whyContext = (base) => {
    const pts = Array.isArray(stepAnswers) ? stepAnswers : [];
    const name = text(base.place.title);
    const k = pts.filter(isNamed).length;
    const names = stepLlms.map((l) => nameOf(l));
    const their = names.length > 1 ? 'their' : 'its';
    const periodWord = period === 7 ? T.period7 : period === 30 ? T.period30 : T.periodAll;
    const chart = pts.length && names.length
      ? (k ? T.whyChartNamed(andList(names), name, k, pts.length, their, periodWord) : T.whyChartNone(andList(names), name, pts.length, their, periodWord))
      : null;
    return {
      chart, intro: k ? T.whyIntroUnranked(name) : T.whyIntroNone(name), offersHref: paths.offers(base.place.id),
      // The editor opens from step 2's own link: it takes the focus first, so the browser gives it back there (not to
      // the why item) when the editor closes.
      onCreate: () => {
        if (!ctx.alive()) return;
        const link = document.querySelector('.edit-questions');
        link?.focus({ preventScroll: true });
        openQuestions(link);
      },
    };
  };
  // Build 55-39 P4 (function "menuIA", the status grammar): each item reads "Name · status". The status sits in a box of
  // its own (`markEl`) that keeps the width of the item's widest status (`marks`, drawn unseen by CSS from
  // data-reserve), so a status that comes or goes never moves the item's words or the items under it. As the board Main
  // draws it ("answers&nbsp;·&nbsp;ready"), the box goes with the name's last word (`.side-item-tail`, one inline box at
  // most the item's width): in the 200px menu "Summary of AI / answers · ready" wraps with its last word, never leaving
  // an empty line, and under a reader's text spacing the box wraps inside it instead of running out of the menu.
  // Build 55-41 (judgement call 55-41): the items of "This offer" come first (group 'offer': shown whenever an offer is
  // chosen, syncReaders; drawn into its own list), each opening a reading dialog that names the business and the offer
  // only (base.question null); offerBlock draws it. The weighted one's chooser: the active assistants in GET /llms order
  // with step 3's names (nameOf), the first one chosen in step 3 as its default.
  const offerLlms = () => activeLlms.map((l) => ({ id: l.id, name: nameOf(l) }));
  const readerRows = [
    { key: 'existing', group: 'offer', title: T.insightOfferExisting, shown: () => true, mark: () => offerMark('existing', sel.offering?.id), marks: [T.whyAskingMark, T.whyReadyMark], fill: (sheet, base) => offerBlock(sheet, 'existing', base.offering) },
    { key: 'weighted', group: 'offer', title: T.insightOfferWeighted, shown: () => true, mark: () => offerMark('weighted', sel.offering?.id), marks: [T.whyAskingMark, T.whyReadyMark], fill: (sheet, base) => offerBlock(sheet, 'weighted', base.offering, { llms: offerLlms(), first: sel.llms[0]?.id ?? null }) },
    { key: 'summary', title: T.insightSummary, shown: () => true, mark: () => summaryMark(sel.question?.id), marks: [T.summaryWritingMark, T.summaryReadyMark, T.summaryNotReadyMark], fill: (sheet, base) => summaryBlock(sheet, base.question, { llms, nameOf }) },
    { key: 'why', title: T.insightWhy, shown: () => noneRanked(stepAnswers), mark: () => whyMark(sel.question?.id), marks: [T.whyAskingMark, T.whyReadyMark], fill: (sheet, base) => whyBlock(sheet, base.question, whyContext(base)) },
  ].map((block) => {
    const widest = block.marks.reduce((a, m) => (m.length > a.length ? m : a), '');
    const markEl = h('span', { class: 'side-item-mark', 'data-reserve': widest.replace(/^ /, '') });
    const button = h('button', {
      type: 'button', class: 'side-item', 'aria-haspopup': 'dialog', 'data-insight': block.key,
      onclick: () => openReader(block, button),
    }, h('span', { class: 'side-item-label' }, block.title.replace(/\S+$/, ''), h('span', { class: 'side-item-tail' }, block.title.match(/\S+$/)[0], markEl)));
    return { block, button, markEl, row: h('li', { class: 'side-reader', 'data-insight': block.key, hidden: true }, button) };
  });
  offerList.append(...readerRows.filter((r) => r.block.group === 'offer').map((r) => r.row));
  readerList.append(...readerRows.filter((r) => r.block.group !== 'offer').map((r) => r.row));
  // Decision 79: the background checks for a summary asked for on this page, which follow the question chosen in step 2
  // (syncReaders) and stop with the screen.
  const summaryChecks = summaryWatch(ctx);
  // Decision 79: an item's mark ("Summary of AI answers · writing…", "· ready"), in a span of its own inside one inline
  // box (the item is a flex row); "· ready" is also read out once by the menu's status line, as the item's words
  // change silently. Run with every change of the summaries' memory and with syncReaders (the question changed).
  // Build 55-39 P3 (the design spec): the why item's marks too (" · asking…", " · ready": whyMark, run with every change
  // of the AI calls' memory); the summary's " · not ready yet" after 30 minutes. The status line says only "Summary of AI
  // answers is ready." (functions "summary" and "menuIA"), once.
  // Build 55-39 P4 (function "menuIA"): the status after a middle dot hidden from screen readers, in ink-2, only
  // "ready" in 600 (markParts); readers hear ", being written", ", ready to read", else the shown words after a comma.
  const paintMarks = () => {
    let ready = '';
    for (const { block, markEl, row } of readerRows) {
      const mark = block.mark();
      if (markEl.dataset.mark !== mark) {
        markEl.dataset.mark = mark;
        const parts = markParts(mark);
        replace(markEl, parts ? h('span', { class: 'side-item-now' },
          h('span', { class: 'side-item-dot', 'aria-hidden': 'true' }, ' · '),
          h('span', { class: parts.ready ? 'side-item-word is-ready' : 'side-item-word', 'aria-hidden': 'true' }, parts.word),
          h('span', { class: 'sr-only' }, parts.say)) : null);
      }
      if (block.key === 'summary' && mark === T.summaryReadyMark && !row.hidden) ready = T.summaryReadySay;
    }
    // The summary's news when it turns ready (it then takes the place of "New from your website: 2."); gone with its mark.
    if (ready !== wasReady) {
      wasReady = ready;
      if (ready) lineSay = ready;
      else if (lineSay === T.summaryReadySay) lineSay = '';
    }
    if (sideSay.textContent !== lineSay) sideSay.textContent = lineSay;
    syncSide();
  };
  // Owner's question 9 (function "menuIA", PHONE): the items shown (the card, and the reading items not hidden: one held
  // while step 4 reloads keeps its place, so it counts); from 3 the menu is foldable (.is-many; CSS folds it under
  // 600px only). The row reads "Insights · 3 ▾", or "Insights · Summary ready ▾" while the summary item reads "· ready"
  // (readers: "Insights, summary ready to read"); open, "Insights ▴" (the triangles drawn by CSS). A menu that becomes
  // foldable while it is being used (the focus in it, a dialog of its item or the card's panel open) stays open, so the
  // focus never drops to the page. Build 55-41: the items of "This offer" are reading items and count too, so with an
  // offer and a question the phone menu folds (judgement call 55-41, owner's question 9's rule kept).
  const syncSide = () => {
    const n = (suggestSlot.querySelector('.suggest-card') ? 1 : 0) + (webSlot?.querySelector('.web-card') ? 1 : 0)
      + (factsSlot?.querySelector('.facts-card') ? 1 : 0) + readerRows.filter((r) => !r.row.hidden).length;
    const many = n >= 3;
    if (many && !side.classList.contains('is-many')) {
      const ae = document.activeElement;
      if ((ae && ae !== document.body && sideBody.contains(ae)) || sideBody.querySelector('.is-open')) sideOpen = true;
    }
    side.classList.toggle('is-many', many);
    side.classList.toggle('is-expanded', sideOpen);
    sideToggle.setAttribute('aria-expanded', String(sideOpen));
    const sumRow = readerRows.find((r) => r.block.key === 'summary');
    const news = !sumRow.row.hidden && sumRow.block.mark() === T.summaryReadyMark;
    const key = sideOpen ? 'open' : news ? 'news' : factsToCheck ? `facts ${factsToCheck}` : String(n);
    if (sideToggle.dataset.shows === key) return;
    sideToggle.dataset.shows = key;
    replace(sideToggle, h('span', { class: 'side-toggle-word' }, T.sideTitle),
      sideOpen ? null : news
        // "Summary ready": the status grammar's "ready" (the last word) in 600.
        ? [h('span', { class: 'side-toggle-news', 'aria-hidden': 'true' }, ` · ${T.sideNewsSummary.replace(/\S+$/, '')}`,
          h('span', { class: 'is-ready' }, T.sideNewsSummary.match(/\S+$/)[0])), h('span', { class: 'sr-only' }, T.sideNewsSummarySay)]
        // Build 55-49: else the fact answers to check, else the count.
        : factsToCheck ? [h('span', { class: 'side-toggle-news', 'aria-hidden': 'true' }, ` · ${T.factsMarkToCheck(factsToCheck)}`), h('span', { class: 'sr-only' }, T.factsFoldSay(factsToCheck))]
        : [h('span', { class: 'side-toggle-news', 'aria-hidden': 'true' }, ` · ${n}`), h('span', { class: 'sr-only' }, `, ${n}`)]);
  };
  // The card comes and goes with its loads (suggestBlock fills or empties its slot): the count follows it.
  if (typeof MutationObserver === 'function') {
    const slotWatch = new MutationObserver(() => { if (ctx.alive()) syncSide(); });
    slotWatch.observe(suggestSlot, { childList: true });
    if (webSlot) slotWatch.observe(webSlot, { childList: true });
    if (factsSlot) slotWatch.observe(factsSlot, { childList: true });
    ctx.onCleanup(() => slotWatch.disconnect());
  }
  sums.views.add(paintMarks);
  ai.views.add(paintMarks);
  ctx.onCleanup(() => { sums.views.delete(paintMarks); ai.views.delete(paintMarks); });
  // Review of P6's evening rework (12 Nov 2026): while step 4 waits for answers, an item shown before is held — its
  // place kept, unseen (.is-held: not shown, not focusable, not read) — instead of leaving, so the menu (with no card,
  // the whole aside and the page's shift with it) no longer leaves and comes back under the pointer with every load
  // (at 1024 the columns reflowed); the final state decides. Nothing on screen offers it meanwhile (decision 81 revised).
  const syncReaders = () => {
    for (const { block, row } of readerRows) {
      // Build 55-41: an item of "This offer" needs the offer chosen in step 1, the others the question of step 2.
      const on = Boolean((block.group === 'offer' ? sel.offering : sel.question) && block.shown());
      row.classList.toggle('is-held', stepWaiting && !on && !row.hidden);
      if (!row.classList.contains('is-held')) row.hidden = !on;
    }
    // Build 55-39 P4 (owner's question 8): the chosen question under "This question", which explains why these items
    // follow step 2.
    const caption = text(sel.question?.text);
    if (sideCaption.textContent !== caption) sideCaption.textContent = caption;
    const lang = langOf(caption);
    if (lang) sideCaption.setAttribute('lang', lang); else sideCaption.removeAttribute('lang');
    const geo = askedFromText(questionPoint(sel.question));
    if (sideGeo.textContent !== geo) sideGeo.textContent = geo;
    // Build 55-41: the chosen offer under "This offer" (its title as sent, its lang from langOf; no quotes, CSS).
    const offerTitle = text(sel.offering?.title);
    if (offerCaption.textContent !== offerTitle) offerCaption.textContent = offerTitle;
    const offerLang = langOf(offerTitle);
    if (offerLang) offerCaption.setAttribute('lang', offerLang); else offerCaption.removeAttribute('lang');
    summaryChecks.follow(sel.question?.id ?? null);
    paintMarks();
    syncTie();
  };
  const openReader = (block, opener) => {
    // Build 55-41: a dialog of "This offer" is about the offer alone (no question named, none needed).
    const offerOnly = block.group === 'offer';
    const base = { place: sel.place, offering: sel.offering, question: offerOnly ? null : sel.question };
    if (!base.place || !base.offering || (!offerOnly && !base.question)) return;
    let hooks = null;
    // The item reads as pressed while its dialog is open (as the card's head while its panel is).
    opener.classList.add('is-open');
    // P9 (decision 81 revised): an open dialog stays when its item's rule turns false meanwhile (it names its question,
    // and its answer is that question's); closed, the focus goes to step 4's title then (as a matrix cell's does), not
    // to an item that is no longer shown.
    const row = opener.closest('li');
    const sheet = readingDialog({
      key: block.key, title: block.title, ...base, opener, fallback: `.side-item[data-insight="${block.key}"]`,
      escape: () => hooks?.escape?.() ?? false,
      onClose: () => { opener.classList.remove('is-open'); hooks?.onClose?.(); },
      refocus: () => {
        if (!row.hidden && !row.classList.contains('is-held')) return true;
        chartTitle.tabIndex = -1;
        chartTitle.focus({ preventScroll: true });
        return false;
      },
    });
    hooks = block.fill(sheet, base) || null;
  };

  // Re-render the switches for the current selection and load the chart.
  const show = (from) => {
    // Re-rendering replaces the switches: keep the scroll position and the focused control.
    const scrollY = window.scrollY;
    const focusKey = document.activeElement?.dataset?.focus;
    resolve(from);
    history.replaceState(null, '', paths.analytics(ids()));
    setTitle(T.analyticsDocTitle(text(sel.place.title)));
    // A question or an assistant changes only the chart: the switches stay (focus and scroll with them), their
    // pressed state is updated in place. A business or an offer re-renders the columns.
    const choose = (key, value) => {
      // Review UX8: "All" switches every active assistant on (those not in memory load, two at a time); pressed again,
      // it goes back to the choice before it (or the first assistant).
      if (key === 'llm' && value === 'all') {
        const all = sel.llms.length === activeLlms.length;
        const was = sel.llms;
        sel.llms = all ? (beforeAll && beforeAll.length < activeLlms.length ? beforeAll : activeLlms.slice(0, 1)) : activeLlms.slice();
        beforeAll = all ? null : was;
        syncPressed('llm');
        history.replaceState(null, '', paths.analytics(ids()));
        if (all) return drawChart();
        for (const l of sel.llms) if (!was.some((x) => x.id === l.id)) addSeries(l);
        return drawChart();
      }
      if (key === 'llm') {
        // ТЗ v5 A.1: a toggle. A press adds an assistant or takes it away; the last one stays (and says so).
        const l = activeLlms.find((x) => x.id === value);
        if (!l) return;
        const on = sel.llms.some((x) => x.id === value);
        if (on && sel.llms.length === 1) {
          summary.textContent = '';
          summary.textContent = T.keepOne;
          return;
        }
        sel.llms = activeLlms.filter((x) => (x.id === value ? !on : sel.llms.some((s) => s.id === x.id)));
        beforeAll = null;
        syncPressed('llm');
        history.replaceState(null, '', paths.analytics(ids()));
        return on ? drawChart() : addSeries(l);
      }
      if (key === 'question') {
        resolve({ ...ids(), question: value });
        syncPressed('question');
        history.replaceState(null, '', paths.analytics(ids()));
        return loadChart();
      }
      show({ ...ids(), [key]: value, ...(key === 'place' ? { offering: null, question: null } : { question: null }) });
    };
    // Phone: after a tap (detail > 0; Enter, Space and a scripted click give 0) on a question or an assistant, if
    // the chart is still under the screen, bring step 3 to the top: its tabs stay in view to compare assistants.
    const pressed = (key, id) => (e) => {
      const title = document.getElementById('chart-title');
      const below = e.detail > 0 && window.innerWidth < 960 && !!title && title.getBoundingClientRect().top > window.innerHeight;
      choose(key, id);
      if (!below) return;
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('assistant-title')?.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    };

    const switchList = (options, current, key, label) => h('ul', { class: 'switch-list' },
      options.map((o) => h('li', null, h('button', {
        type: 'button', class: 'switch', 'aria-pressed': String(o.id === current?.id), 'data-focus': `${key}-${o.id}`,
        onclick: key === 'question' ? pressed(key, o.id) : () => choose(key, o.id),
      }, label(o)))));

    const hotelSwitch = places.length > 1
      ? h('label', { class: 'hotel-switch' }, h('span', { class: 'switch-label' }, T.hotel),
        h('select', { class: 'select', 'data-focus': 'hotel', onchange: (e) => choose('place', Number(e.target.value)) },
          places.map((p) => h('option', { value: String(p.id), selected: p.id === sel.place.id }, p.title))))
      : h('p', { class: 'hotel-name' }, sel.place.title);
    // Build 55-39 P4 (owner's question 10): top right, the name (or the select) on line 1, the globe and the host on
    // line 2, the host cut at 32ch (the whole of it stays in the text screen readers get); no website, nothing (but the
    // link below, drawn only while WEB_OFFERINGS is true).
    const placeMark = siteMark(sel.place, 'head-site');
    // Owner's question 10, its recommendation accepted: with "From your website" released (WEB_OFFERINGS), a business
    // without a website gets the link "Add your website" there instead (13px, underlined; the offers screen, where the
    // website is added).
    const addSite = WEB_OFFERINGS && !placeMark ? navLink(paths.offers(sel.place.id), T.websiteAdd, 'link head-add-site') : null;
    const placeBox = placeMark || addSite ? h('div', { class: 'place-box' }, hotelSwitch, placeMark || addSite) : hotelSwitch;

    // Review L4 (c): where step 4 explains an empty column ("Nothing to show yet…", "No questions for … yet"), the
    // column itself says nothing more: its button (step 1), or a dash (step 2).
    // ТЗ v6 §4.7: step 1 alone is redrawn when an offer was added from "Who else gets named" (drawOfferings): the
    // business's offerings as they are now, the one pressed kept.
    // Build 55-68 (owner, 12 Dec 2026): under an offer's name, how many of its questions AI check asks now ("1 asked
    // now"); nothing when none is.
    // The words come from CSS (the button's data-asked, ::after), so the offer's name stays the button's text.
    const markAsked = (list) => {
      for (const b of list.querySelectorAll('[data-focus^="offering-"]')) {
        const o = offerings.find((x) => `offering-${x.id}` === b.dataset.focus);
        const n = o ? questionsOf(o).filter((q) => q.active).length : 0;
        if (n) b.dataset.asked = T.offerAskedNow(n);
      }
      return list;
    };
    const offeringsColumn = () => {
      const own = offerings.filter((o) => o.place_id === sel.place.id);
      return h('section', { class: 'col', 'aria-labelledby': 'offerings-title' },
        h('h2', { class: 'col-title step', id: 'offerings-title' }, T.offerings),
        own.length
          ? markAsked(switchList(own, sel.offering, 'offering', (o) => o.title))
          : null,
        navLink(paths.offers(sel.place.id), own.length ? T.editOffer : T.addOptions,
          own.length ? 'link col-link' : 'button button-secondary col-link'));
    };
    let offeringsCol = offeringsColumn();
    // Review v6 F7: a control of step 1 that had the focus has it again in the new column (by its data-focus, or the
    // link under the list), so a keyboard or screen reader user keeps their place when an added offer arrives late.
    drawOfferings = () => {
      const ae = document.activeElement;
      const inside = !!ae && offeringsCol.contains(ae);
      const key = inside ? ae.dataset?.focus : null;
      const col = offeringsColumn();
      offeringsCol.replaceWith(col);
      offeringsCol = col;
      if (inside) {
        // The card is the same node in the new column: a control of it keeps the focus.
        if (suggestSlot.contains(ae) && ae.isConnected) ae.focus({ preventScroll: true });
        else {
          const again = (key && [...col.querySelectorAll('[data-focus]')].find((b) => b.dataset.focus === key))
            || col.querySelector('.col-link') || col.querySelector('[data-focus]');
          again?.focus({ preventScroll: true });
        }
      }
      // P3: the card moved into the new column: its box gets its scroll back (after the focus is back in it, so a chip
      // that goes passes the focus on).
      suggestCard.draw();
      webCard?.draw();
      factsCard?.draw();
    };

    // ТЗ v5 C.1: "Compare all questions" under the questions, where "Edit what you offer" stands in step 1; only when
    // there is something to compare (two questions, or two assistants). The press opens the dialog and loads it.
    // 5 Nov 2026: paused questions count too (they are loaded and charted like the active ones).
    // tz-1.3.0 §B.1: under it "Edit questions" (a button: it opens the editor, no request); with no question at all,
    // "Add a question" in its place (as "Add what you offer" in step 1; replaces the dash of review L4 (c)).
    // §B.5: the column is built again on its own (drawQuestions) after the editor changed the questions.
    const questionsColumn = () => {
      const all = questionsOf(sel.offering);
      const compareLink = all.length && activeLlms.length && (all.length > 1 || activeLlms.length > 1)
        ? h('button', { type: 'button', class: 'link col-link compare-all', onclick: (e) => openMatrix(e.currentTarget) }, T.compareAll)
        : null;
      const editLink = sel.offering ? h('button', {
        type: 'button', class: all.length ? 'link col-link edit-questions' : 'button button-secondary col-link edit-questions',
        onclick: (e) => openQuestions(e.currentTarget),
      }, all.length ? T.createQuestion : T.addQuestion) : null;
      tonightShown = tonightKey();
      // Owner's decision 84 revised (11 Nov 2026, evening, after the backend's answer 99; tags come with GET
      // /questions, c:680-688, and GET /tags is never called): over the list, a quiet line of the tags the offer's
      // questions carry (questionTags: one per id, in the order they first appear in step 2's order, blank titles
      // left out; the title as sent, its lang from langOf), only when there is one. Each tag is a toggle (aria-pressed,
      // in a group named for screen readers): pressed, only the questions with it are listed; pressed again (or
      // another tag), the filter changes; one tag at a time, nothing sent. The chosen question and the chart stay as
      // they are (a chosen question without the tag is chosen still, step 4 names it); "Compare all questions", the
      // editor and the duplicate check count every question of the offer. A filter of another offer, or whose tag no
      // question carries any more (the editor changed the questions), is dropped.
      // Build 55-39 P4 (the design spec accepted on 13 Nov 2026, function tags, option A, boards Main and Tags; owner's
      // question 13): the built toggles made to read as a filter. The words "Filter questions by tag" are the visible
      // label over the chips and the group's name; the first chip "All · 4" (every question of the offer) is pressed
      // while no tag is; each tag says how many of the offer's questions carry it ("short · 2"). While a tag is pressed,
      // a polite status line under the chips: "Showing 2 of 4 questions" (+ " · Show all" on a phone only). More than 8
      // tags: the first 7 (and a pressed one) with "More tags (5)" / "Show fewer". Fix round A of 55-39 (the spec's
      // tags function, accepted): while a tag is pressed, the comment the product owner filled in for it (questionTags'
      // `comment`) shows under the status line, as plain text in its own language, outside the live region; nothing
      // for a blank or absent comment, with All, or with no tag pressed.
      const tags = questionTags(all);
      if (!tagFilter || tagFilter.offering !== sel.offering?.id || !tags.some((t) => t.id === tagFilter.tag)) tagFilter = null;
      if (tagsOpenFor !== sel.offering?.id) { tagsOpen = false; tagsOpenFor = sel.offering?.id ?? null; }
      // Build 55-52 (contract 1.8.1, owner's decision of 4 Dec 2026): over the tags, the same kind of chips for the
      // questions' language and time of day (questionFacets), each row only when the offer's questions have two or more
      // values ("No set time" counts as one); a filter of another offer, or whose value no question has any more, is
      // dropped. All filters together (AND); the one status line says how many show.
      const facets = questionFacets(all);
      const offerId = sel.offering?.id;
      if (!langFilter || langFilter.offering !== offerId || !facets.languages.some((v) => v.key === langFilter.key)) langFilter = null;
      if (!phaseFilter || phaseFilter.offering !== offerId || !facets.phases.some((v) => v.key === phaseFilter.key)) phaseFilter = null;
      const langBox = facets.languages.length > 1 ? facetBox('lang', facets.languages, all) : null;
      const phaseBox = facets.phases.length > 1 ? facetBox('phase', facets.phases, all) : null;
      const tagBox = tags.length ? tagFilterBox(all, tags) : null;
      // The status line lives in the last box drawn.
      const last = tagBox || phaseBox || langBox;
      if (last && !last.querySelector('.q-tags-state')) last.append(filterState());
      syncFilterState(last);
      return h('section', { class: 'col', 'aria-labelledby': 'questions-title' },
        h('h2', { class: 'col-title step', id: 'questions-title' }, T.questions),
        langBox, phaseBox, tagBox,
        all.length ? questionList(all) : null,
        editLink, compareLink);
    };
    // A chip: its name (the tag's title as sent, its lang from langOf; or "All"), the count after a dot drawn by CSS
    // (", " for screen readers, inside the count's box as the card's ", 5": a sibling of the name, Chrome names the
    // button "All , 3"), a toggle (aria-pressed).
    const tagChip = (key, name, n, onclick, lang = null) => h('button', {
      type: 'button', class: key === 'all' ? 'q-tag q-tag-all' : 'q-tag', 'aria-pressed': 'false', 'data-focus': `tag-${key}`, lang, onclick,
    }, h('span', { class: 'q-tag-name' }, name), h('span', { class: 'q-tag-n' }, h('span', { class: 'sr-only' }, ', '), String(n)));
    const TAGS_SHOWN = 7; // more than 8 tags: the first 7 and "More tags (n)"
    const tagFilterBox = (all, tags) => {
      const more = tags.length > TAGS_SHOWN + 1 ? h('button', {
        type: 'button', class: 'link q-tags-more', 'aria-expanded': 'false',
        onclick: () => { tagsOpen = !tagsOpen; syncTags(); },
      }) : null;
      const box = h('div', { class: 'q-filter q-filter-tags' },
        h('p', { class: 'q-tags-label', id: 'tags-label' }, T.tagFilter),
        h('div', { class: 'q-tags', role: 'group', 'aria-labelledby': 'tags-label' },
          tagChip('all', T.tagAll, all.length, () => pressTag(null)),
          tags.map((t) => tagChip(t.id, t.title, tagCount(all, t.id), () => pressTag(t.id), langOf(t.title))),
          more),
        filterState(),
        h('p', { class: 'q-tags-comment', hidden: true }));
      syncTags(box);
      return box;
    };
    // Build 55-52: the status line under the filters ("Showing 2 of 4 questions" + " · Show all" on a phone), in the
    // last filter box; "Show all" lifts every filter.
    const filterState = () => h('div', { class: 'q-tags-state' },
      h('p', { class: 'q-tags-status', role: 'status' }),
      h('span', { class: 'q-tags-dot', 'aria-hidden': 'true' }, ' · '),
      h('button', { type: 'button', class: 'link q-tags-showall', onclick: () => {
        clearFilters();
        questionsCol.querySelector('.q-tag-all')?.focus({ preventScroll: true });
      } }, T.tagShowAll));
    const anyFilter = () => !!(tagFilter || langFilter || phaseFilter);
    const syncFilterState = (scope = questionsCol) => {
      const state = scope?.querySelector('.q-tags-state');
      if (!state) return;
      const all = questionsOf(sel.offering);
      const words = anyFilter() ? T.tagShowing(all.filter((q) => passesQuestionFilters(q, filtersNow())).length, all.length) : '';
      const status = state.querySelector('.q-tags-status');
      if (status.textContent !== words) status.textContent = words;
      state.classList.toggle('is-filtered', anyFilter());
    };
    // Build 55-52: a row of chips for the language or the time of day, as the tag's (the same classes): "All · 5", then
    // each value with how many of the offer's questions have it ("French · 2", "Morning 8–10 · 3", "No set time · 2").
    const facetBox = (kind, values, all) => {
      const labelId = `${kind}-filter-label`;
      const cur = () => (kind === 'lang' ? langFilter : phaseFilter);
      const name = (v) => (kind === 'lang' ? v.title : v.key === 'none' ? T.phaseNone : T.badgePhaseText(v));
      const chip = (key, words, n) => h('button', {
        type: 'button', class: key === 'all' ? 'q-tag q-tag-all' : 'q-tag', 'aria-pressed': String(key === 'all' ? !cur() : cur()?.key === key),
        'data-focus': `${kind}-${key}`, onclick: () => pressFacet(kind, key === 'all' ? null : key, key === 'all' ? '' : words),
      }, h('span', { class: 'q-tag-name' }, words), h('span', { class: 'q-tag-n' }, h('span', { class: 'sr-only' }, ', '), String(n)));
      return h('div', { class: `q-filter q-filter-${kind}` },
        h('p', { class: 'q-tags-label', id: labelId }, kind === 'lang' ? T.langFilter : T.phaseFilter),
        h('div', { class: 'q-tags', role: 'group', 'aria-labelledby': labelId },
          chip('all', T.tagAll, all.length),
          values.map((v) => chip(v.key, name(v), v.n))));
    };
    const syncFacets = () => {
      for (const [kind, f] of [['lang', langFilter], ['phase', phaseFilter]]) {
        for (const b of questionsCol.querySelectorAll(`.q-filter-${kind} .q-tag`)) {
          b.setAttribute('aria-pressed', String(b.dataset.focus === `${kind}-${f ? f.key : 'all'}`));
        }
      }
    };
    // As pressTag: in place, nothing sent, the chart stays.
    const refilter = () => {
      syncTags();
      syncFacets();
      syncFilterState();
      questionsCol.querySelector('.q-lists')?.replaceWith(questionList(questionsOf(sel.offering)));
      syncUnlisted();
    };
    const pressFacet = (kind, key, title) => {
      const cur = kind === 'lang' ? langFilter : phaseFilter;
      const next = key == null || cur?.key === key ? null : { offering: sel.offering?.id, key, title };
      if (kind === 'lang') langFilter = next; else phaseFilter = next;
      refilter();
    };
    const clearFilters = () => { tagFilter = null; langFilter = null; phaseFilter = null; refilter(); };
    // The chips' pressed state, the ones shown, "More tags" and the status line, in place (the focus stays).
    const syncTags = (box = questionsCol.querySelector('.q-filter-tags')) => {
      if (!box) return;
      const all = questionsOf(sel.offering);
      const pressedKey = `tag-${tagFilter ? tagFilter.tag : 'all'}`;
      const chips = [...box.querySelectorAll('.q-tag:not(.q-tag-all)')];
      let hiddenN = 0;
      chips.forEach((b, i) => {
        const on = b.dataset.focus === pressedKey;
        b.setAttribute('aria-pressed', String(on));
        const hide = !tagsOpen && i >= TAGS_SHOWN && chips.length > TAGS_SHOWN + 1 && !on && document.activeElement !== b;
        b.hidden = hide;
        if (hide) hiddenN += 1;
      });
      box.querySelector('.q-tag-all').setAttribute('aria-pressed', String(!tagFilter));
      const more = box.querySelector('.q-tags-more');
      if (more) {
        more.setAttribute('aria-expanded', String(tagsOpen));
        more.textContent = tagsOpen ? T.tagFewer : T.tagMore(hiddenN);
      }
      syncFilterState(box);
      const note = box.querySelector('.q-tags-comment');
      const comment = tagFilter ? questionTags(all).find((t) => t.id === tagFilter.tag)?.comment ?? '' : '';
      if (note.textContent !== comment) note.textContent = comment;
      if (comment && langOf(comment)) note.setAttribute('lang', langOf(comment)); else note.removeAttribute('lang');
      note.hidden = !comment;
    };
    // Step 2's list: every question of the offer, or (a tag pressed) only those with the tag.
    // Build 55-52: and the language and time-of-day filters (all of them together).
    // Build 55-68 (owner, 12 Dec 2026): the questions AI check asks now first; the paused ones under one fold line
    // "Paused questions (n)" (closed; open while the chosen question is one of them). With no question asked now, a
    // quiet line says so and the paused ones are listed open. One box (.q-lists), so a filter press replaces it whole.
    const questionList = (all) => {
      const shown = anyFilter() ? all.filter((q) => passesQuestionFilters(q, filtersNow())) : all;
      const live = shown.filter((q) => q.active);
      const rest = shown.filter((q) => !q.active);
      if (!live.length || !rest.length) {
        const none = !live.length && rest.length && !all.some((q) => q.active) ? h('p', { class: 'q-none-asked' }, T.noneAskedNow) : null;
        return h('div', { class: 'q-lists' }, none, switchList(shown, sel.question, 'question', questionLabel));
      }
      if (pausedOpenFor !== sel.offering?.id) { pausedOpen = false; pausedOpenFor = sel.offering?.id ?? null; }
      const open = pausedOpen || rest.some((q) => q.id === sel.question?.id);
      const restList = switchList(rest, sel.question, 'question', questionLabel);
      restList.id = 'q-paused-list';
      restList.classList.add('q-paused-list');
      restList.hidden = !open;
      const fold = h('button', {
        type: 'button', class: 'link q-paused-fold', 'aria-expanded': String(open), 'aria-controls': 'q-paused-list',
        onclick: () => {
          pausedOpen = restList.hidden;
          restList.hidden = !pausedOpen;
          fold.setAttribute('aria-expanded', String(pausedOpen));
          fold.textContent = pausedOpen ? T.pausedFoldHide(rest.length) : T.pausedFold(rest.length);
        },
      }, open ? T.pausedFoldHide(rest.length) : T.pausedFold(rest.length));
      return h('div', { class: 'q-lists' }, switchList(live, sel.question, 'question', questionLabel), fold, restList);
    };
    // Decision 84 revised: a tag pressed filters step 2 (pressed again: every question). Review of P14 (12 Nov 2026):
    // in place, as the question switches (syncPressed): the tags stay, so the pressed one keeps the focus, and a
    // screen reader's cursor where a press moves no focus (a Safari tap, a VoiceOver double-tap); only the list is
    // drawn again. Nothing is sent, the chart stays.
    // Build 55-39 P4: `id` null is "All" (or "Show all"): every question again.
    const pressTag = (id) => {
      const title = id == null ? null : questionTags(questionsOf(sel.offering)).find((t) => t.id === id)?.title ?? '';
      tagFilter = id == null || tagFilter?.tag === id ? null : { offering: sel.offering?.id, tag: id, title };
      refilter();
    };
    let questionsCol = questionsColumn();
    // §B.5: as drawOfferings: a control of step 2 that had the focus has it again in the new column (by its
    // data-focus, else "Edit questions").
    drawQuestions = () => {
      const ae = document.activeElement;
      const inside = !!ae && questionsCol.contains(ae);
      const key = inside ? ae.dataset?.focus : null;
      const col = questionsColumn();
      questionsCol.replaceWith(col);
      questionsCol = col;
      if (!inside) return;
      const again = (key && [...col.querySelectorAll('[data-focus]')].find((b) => b.dataset.focus === key))
        || col.querySelector('.edit-questions') || col.querySelector('[data-focus]');
      again?.focus({ preventScroll: true });
    };

    // ТЗ v5 A.1: the same row of tabs, now toggles (several may be pressed, each underlined); a quiet hint on the
    // right of step 3's label says so, tied to the group. No shapes on the tabs: the key to the shapes is the table
    // over the chart.
    const many = activeLlms.length > 1;
    const llmBar = activeLlms.length
      ? h('div', { class: 'llm-bar', role: 'group', 'aria-labelledby': 'assistant-title', 'aria-describedby': many ? 'assistant-hint' : null },
        activeLlms.map((l) => h('button', {
          type: 'button', class: 'switch switch-tab', 'aria-pressed': String(sel.llms.some((x) => x.id === l.id)), 'data-focus': `llm-${l.id}`,
          onclick: pressed('llm', l.id),
        }, llmTab(l, activeLlms))),
        // Review UX8: with three or more, one press for all of them.
        activeLlms.length > 2 ? h('button', {
          type: 'button', class: 'switch switch-tab switch-all', 'aria-pressed': String(sel.llms.length === activeLlms.length), 'data-focus': 'llm-all',
          'aria-label': T.assistantAllLabel, onclick: pressed('llm', 'all'),
        }, T.assistantAll) : null)
      : null; // the chart box says "No AI assistants available yet"

    // Review of 9 Nov 2026: the menu is a landmark of its own beside <main> (not inside it, before the page's h1).
    if (side.parentNode !== root) root.insertBefore(side, main);
    replace(main,
      h('div', { class: 'analytics-head' }, h('h1', null, T.analyticsTitle), placeBox),
      h('p', { class: 'analytics-intro' }, T.analyticsIntro),
      h('div', { class: 'analytics' },
        offeringsCol,
        questionsCol,
        h('section', { class: 'col col-chart', 'aria-labelledby': 'assistant-title' },
          // The hint sits on the right of the label's row (its own box, so the column itself stays unpositioned).
          h('div', { class: 'step-head' },
            h('h2', { class: 'col-title step', id: 'assistant-title' }, T.assistant),
            many ? h('p', { id: 'assistant-hint', class: 'assistant-hint' }, T.assistantHint) : null),
          llmBar, chartHead, summary, chart)));
    // The card follows the business on screen (from memory, no request); "From your website" too (its first GET for a
    // business it has not asked for yet: decision 83, with the page).
    suggestCard.draw();
    webCard?.draw();
    // Build 55-44: "Facts about your business" too (with the page, its two GETs; a switch draws from memory).
    factsCard?.draw();
    window.scrollTo(0, scrollY);
    if (focusKey) main.querySelector(`[data-focus="${focusKey}"]`)?.focus({ preventScroll: true });
    loadChart();
  };

  // ТЗ v5 A.5: fresh answers for every chosen assistant (a question, an offer or a business changed, or the chart's
  // Try again): one GET /analytics_data.json each, at most two at a time, one "Loading answers…" for all; the chart
  // is drawn once all have come (a failure shows per assistant). `refocus`: the chart's own Try again held the
  // focus. The retry removes it, so the step 4 title takes the focus while the answers load, and a new failure gives
  // it to the new Try again.
  // Owner's decision (1) of 5 Nov 2026: a paused question loads exactly like an active one (its old answers are
  // shown). §B.4 `missing`: only the assistants whose answers to it are not in memory yet (a new choice after the
  // chosen question was deleted).
  const loadChart = async ({ refocus = false, missing = false } = {}) => {
    const myGen = ++chartGen;
    if (refocus) {
      chartTitle.tabIndex = -1;
      chartTitle.focus({ preventScroll: true });
    }
    status.clear();
    if (!sel.offering || !sel.question || !sel.llms.length) return drawChart();
    const { place, question } = sel;
    const chosen = sel.llms.filter((l) => !missing || !mem.points.has(pointsKey(place.id, question.id, l.id)));
    if (!chosen.length) return drawChart();
    for (const l of chosen) status.set(l.id, { state: 'loading' });
    drawChart();
    const live = () => ctx.alive() && myGen === chartGen;
    const res = await queue(chosen.map((l) => () => fetchSeries(place, question, l, live)), { limit: 2, live });
    if (!ctx.alive() || myGen !== chartGen || res.failed.some((f) => f.err?.isAuth)) return;
    for (const { i } of res.ok) status.delete(chosen[i].id);
    for (const { i, err } of res.failed) {
      if (!(err instanceof ApiError)) console.error(err);
      status.set(chosen[i].id, { state: 'error', err });
    }
    drawChart({ refocus });
  };

  // ТЗ v5 A.5: an assistant switched on: from memory (no request), else one GET /analytics_data.json for it alone;
  // the chart and the table stay meanwhile, its row says "Loading…". A late answer is drawn only for the same
  // question (chartGen). Also the row's own Try again (`refocus`: it held the focus).
  const addSeries = async (llm, { refocus = false } = {}) => {
    const myGen = chartGen;
    const { place, question } = sel;
    if (!place || !question) return drawChart();
    const st = status.get(llm.id);
    if (st?.state === 'loading' || (!st && mem.points.has(pointsKey(place.id, question.id, llm.id)))) return drawChart();
    status.set(llm.id, { state: 'loading' });
    drawChart();
    if (refocus) {
      chartTitle.tabIndex = -1;
      chartTitle.focus({ preventScroll: true });
    }
    try {
      await fetchSeries(place, question, llm, () => ctx.alive() && myGen === chartGen);
      if (!ctx.alive() || myGen !== chartGen) return;
      status.delete(llm.id);
    } catch (err) {
      if (!ctx.alive() || myGen !== chartGen || err?.isAuth) return;
      if (!(err instanceof ApiError)) console.error(err);
      status.set(llm.id, { state: 'error', err });
    }
    drawChart({ refocusRow: refocus ? llm.id : null });
  };

  // Step 4's states (П5): no offer, no questions, no assistant, loading, no answers, no answers in the period, error,
  // the chart — one assistant (as in 55-22) or several (ТЗ v5 A). The question line shows only once there is
  // something to load (and on a phone only: ТЗ v3 A, by CSS); every final state is mirrored in #chart-summary (empty
  // while loading: the loading line speaks for itself). Drawn from memory: no request here.
  // 55-64 (owner, staging 6 Dec 2026): with many assistants the table shows the first four; "Show all N" (page memory).
  let compareAll = false;
  const drawChart = ({ refocus = false, refocusRow = null } = {}) => {
    if (!ctx.alive()) return;
    // ТЗ v5 B.2: the period ends now, at this drawing; the popup filters other assistants with the same moment, and
    // the matrix too (review F16). Review of 9 Nov 2026 (55-33): set before step 2's labels are counted, so its
    // "Named by k of n" uses this drawing's period, not the one before (a page left open over midnight).
    const now = Date.now();
    chartNow = now;
    syncTonight(); // step 2's "Asked tonight" and "Named by k of n" labels, from what memory holds now
    syncUnlisted(); // the question line on every width while step 2's tag filter leaves the chosen question out
    // Decision 81 revised (evening, 11 Nov 2026): the answers this drawing shows, set by the chart's two branches below
    // only (no other state shows answers); the menu's items follow in settle() and loadingLine(), once, so an item that
    // stays shown is never hidden for a moment (its focus kept). Whether it waits for answers: loadingLine() and the
    // compare branch (review of 12 Nov 2026: an item shown before is held meanwhile, syncReaders).
    stepAnswers = null;
    stepLlms = [];
    stepWaiting = false;
    const myGen = chartGen;
    redraw = () => {};
    // Every final state.
    const settle = (summaryText, ...content) => {
      chart.style.minHeight = '';
      replace(chart, content);
      summary.textContent = summaryText;
      syncReaders(); // decision 77: the menu's items for the question chosen in step 2 follow it
    };
    const notice = (...lines) => settle(sentences(lines),
      h('p', { class: 'notice' }, lines[0], lines.slice(1).filter(Boolean).map((line) => h('span', { class: 'notice-more' }, line))));
    // ТЗ v5 F: the first entry, no answer yet: what it is (bold) and what happens; the intro and the key under it say
    // what the dots that come will mean (review UX10: once). Owner's decisions of 29 Oct 2026: for an active question
    // loaded with no answer from any chosen assistant it reads "Asked tonight" (the nightly automation asks it).
    // Review UX6/L4 (b): another assistant is named only when the page holds its answers to this question; the way on is the matrix ("See which questions have answers", the
    // same dialog as "Compare all questions": nothing is fetched before its press). No svg, no period.
    const firstEntry = () => {
      showPeriod(false);
      const known = activeLlms.filter((l) => !sel.llms.some((x) => x.id === l.id) && (mem.points.get(pointsKey(place.id, q.id, l.id)) || []).length)
        .map((l) => nameOf(l));
      // Review F1: "Asked tonight" follows askedTonight(): an active question with an answer in memory (another
      // assistant's) never says it; the chosen ones' empty column then reads as before 29 Oct 2026 (ТЗ v5 F).
      // Owner's decision (1) of 5 Nov 2026: a paused question with no answer from the chosen assistants reads "Paused"
      // / "AI check isn't asking this question now. No answers yet." (no key: no dots will come while it is paused);
      // another assistant's answers in memory are still named, and the matrix is still the way on.
      const paused = !q.active;
      const tonight = !paused && !known.length;
      const who = sel.llms.map((l) => nameOf(l));
      // Build 55-52 (contract 1.8.1): a question with a time of day or set days: "Not asked yet" and when it is asked.
      const when = whenAsked(q);
      const title = paused ? T.paused : tonight ? tonightWords(q) : who.length > 1 ? T.noDataTitleMany(orList(who)) : T.noDataTitle(who[0]);
      const body = paused ? T.pausedNoAnswers : tonight ? (when ? T.askedWhenBody(when) : T.askedTonightBody) : who.length > 1 ? T.noDataBodyMany() : T.noDataBody(who[0]);
      const tail = known.length ? (known.length > 1 ? T.noDataTryMany(andList(known)) : T.noDataTry(known[0])) : null;
      const placeQuestions = questions.filter((x) => x.offering_id === sel.offering.id);
      const way = placeQuestions.length > 1 || activeLlms.length > 1
        ? h('button', { type: 'button', class: 'link notice-action', onclick: (e) => openMatrix(e.currentTarget) }, T.seeWhichAnswered) : null;
      const cls = paused ? 'notice notice-first notice-paused' : tonight ? 'notice notice-first notice-tonight' : 'notice notice-first';
      return settle(sentences([title, body, tail]), head(),
        h('div', { class: cls }, h('p', { class: 'notice-title' }, title),
          h('p', { class: 'notice-more' }, body), tail ? h('p', { class: 'notice-more notice-tail' }, tail) : null, way),
        paused ? null : chartKey(sel.llms.length === 1 ? styleOf(sel.llms[0]).slot : null));
    };
    // ТЗ v5 B.1: the period shows when there is something to filter (a question, an assistant, answers).
    const showPeriod = (on) => { periodBox.hidden = !on; };
    if (!sel.offering) { showPeriod(false); return notice(T.chartNeedsOption); }
    const placeOfferings = offerings.filter((o) => o.place_id === sel.place.id);
    if (!sel.question) {
      showPeriod(false);
      return notice(T.noQuestionsFor(sel.offering.title), T.noQuestionsMore, placeOfferings.length > 1 ? T.chooseOtherOffer : null);
    }
    if (!sel.llms.length) { showPeriod(false); return notice(T.noModels); }
    // A snapshot of the selection: resolve() changes `sel` in place, and a popup opened later must still name
    // the business, offer, question and assistant this chart was drawn for.
    const base = { place: sel.place, offering: sel.offering, question: sel.question };
    const { place, question: q } = base;
    const name = text(place.title);
    // ТЗ v3 A: the question only, in every state. The business, the offer and the assistant are chosen beside it
    // (steps 1–3), so the passport line is gone; the popup still names all of them.
    const head = () => h('p', { class: 'chart-question' }, q.text, untaggedNote());
    // Owner's decision (1) of 5 Nov 2026: a paused question (active false: out of the nightly automatic updates) is
    // loaded and charted like an active one; with answers, one quiet line near the statistics says it is paused and
    // the day of its latest loaded answer ("Answers up to 12 Oct"; the year when it is not this one).
    const dayText = (at) => { const d = new Date(at); return dayOf(d, d.getFullYear() !== new Date().getFullYear()); };
    const pausedLine = (all) => {
      if (q.active) return null;
      const last = all.reduce((a, p) => (!a || Date.parse(p.created_at) > Date.parse(a.created_at) ? p : a), null);
      return last ? T.pausedLine(dayText(last.created_at)) : null;
    };
    const pausedP = (line) => (line ? h('p', { class: 'chart-paused' }, line) : null);
    const days = period;
    const rows = sel.llms.map((llm) => {
      const st = status.get(llm.id);
      const all = st ? null : mem.points.get(pointsKey(place.id, q.id, llm.id)) ?? null;
      return { llm, state: st ? st.state : all ? 'ok' : 'loading', err: st?.err ?? null, all: all ?? [], pts: all ? inPeriod(all, days, now) : [] };
    });
    const open = (p, llmId) => {
      const row = rows.find((r) => r.llm.id === llmId) || rows[0];
      openAnswer(p, { ...base, llm: row.llm }, row.pts, activeLlms, mem, { days, now, llms });
    };
    const loadingLine = () => {
      // While loading, the box keeps its height, so the page under a tapped switch doesn't jump or shrink.
      chart.style.minHeight = chart.isConnected && chart.offsetHeight ? `${chart.offsetHeight}px` : '';
      replace(chart, head(), h('p', { class: 'skeleton loading-line', role: 'status' }, T.loadingAnswers));
      summary.textContent = '';
      stepWaiting = true;
      syncReaders();
    };
    const failed = (err) => {
      showPeriod(false);
      // #chart-summary announces it: no second (assertive) live region on the block.
      const block = errorBlock(T.couldntLoadAnswers, T.tryAgain, (had) => loadChart({ refocus: had }), err);
      block.removeAttribute('role');
      settle([T.couldntLoadAnswers, err?.status === 0 ? T.checkConnection : ''].filter(Boolean).join('. '), head(), block);
      if (refocus) focusRetry(block);
    };
    // ТЗ v5 B.2: answers exist, none in the period: say so, when the latest one is from, and one way back to all.
    // 5 Nov 2026: for a paused question a third line says so (the latest day is already said).
    const emptyPeriod = (latest, who = null) => {
      const day = dayText(latest.created_at);
      const lines = [T.emptyPeriod(days), who ? T.emptyPeriodLatestOf(day, who) : T.emptyPeriodLatest(day), q.active ? null : T.pausedNow].filter(Boolean);
      settle(lines.join(' '), head(), h('div', { class: 'notice notice-period' },
        h('p', null, lines[0]), h('p', { class: 'notice-more' }, lines[1]),
        lines[2] ? h('p', { class: 'notice-more notice-paused-line' }, lines[2]) : null,
        h('button', { type: 'button', class: 'button button-secondary button-inline show-all', onclick: () => setPeriod(null, { focusAll: true }) }, T.showAll)));
    };
    // The svg, the note under it and the line that says the chart shows only the latest answers (review H1/F1), kept
    // for a resize: it redraws them only (the rest of step 4 stays as it is; how many fit depends on the width).
    const capLine = (svgEl) => h('p', { class: 'chart-cap', hidden: !svgEl.capped }, svgEl.capped ? T.chartCap(svgEl.capped.shown, svgEl.capped.total) : '');
    const mount = (draw, k) => {
      let svgEl = draw();
      let note = guideNote(svgEl, k);
      let cap = capLine(svgEl);
      redraw = () => {
        if (!ctx.alive() || myGen !== chartGen || !svgEl.isConnected) return;
        // The same answer keeps the focus: points are matched by id, not by index.
        const focused = svgEl.contains(document.activeElement) ? document.activeElement.closest('g.pt') : null;
        const next = draw();
        svgEl.replaceWith(next);
        svgEl = next;
        const nextNote = guideNote(svgEl, k);
        note.replaceWith(nextNote);
        note = nextNote;
        const nextCap = capLine(svgEl);
        cap.replaceWith(nextCap);
        cap = nextCap;
        if (focused) next.querySelector(`g.pt[data-id="${focused.dataset.id}"]`)?.focus({ preventScroll: true });
      };
      return [svgEl, note, cap];
    };
    const capSaid = (svgEl) => (svgEl.capped ? [T.chartCap(svgEl.capped.shown, svgEl.capped.total)] : []);
    // ТЗ v5 D.1: "Who else gets named", for the assistants drawn (their answers of the period); the press opens it.
    const whoElse = (scope) => h('button', {
      type: 'button', class: 'link who-else', onclick: (e) => openRivals({ base, rows: scope, days, now }, e.currentTarget),
    }, T.whoElse);
    const latestOf = (pts) => pts.reduce((a, p) => (!a || Date.parse(p.created_at) >= Date.parse(a.created_at) ? p : a), null);

    // ---- one assistant: as in build 55-22, on the period's points.
    if (rows.length === 1) {
      const row = rows[0];
      if (row.state === 'loading') return loadingLine();
      if (row.state === 'error') return failed(row.err);
      const { llm } = row;
      if (!row.all.length) return firstEntry();
      showPeriod(true);
      if (!row.pts.length) return emptyPeriod(row.all.at(-1));
      // Time order (Г1): created_at, then id, so two answers with the same time keep one order everywhere;
      // the latest is the last one, the previous the one before it.
      const points = row.pts;
      const latest = points.at(-1);
      const openOne = (p) => open(p, llm.id); // the popup gets this assistant's points of the period (ТЗ v3 Б.5)
      // The visible finding is k of n only (the preview under it shows the latest answer); #chart-summary still
      // reads the latest and the previous answer, so a screen reader loses nothing.
      const standfirst = h('p', { id: 'chart-standfirst', class: 'chart-standfirst' },
        findingPieces(points, llm, name, days).map((piece, i) => (i % 2 ? h('strong', null, piece) : piece)));
      const k = points.filter(isNamed).length;
      // ТЗ v4 4: the statistics, a quiet line right under the finding they extend (review V6: not beside the key,
      // where they read as more key items), and at the end of #chart-summary ("… Usually 3rd. Best 1st.").
      const pieces = statsPieces(answerStats(points));
      const paused = pausedLine(row.all);
      const [svgEl, note, cap] = mount(() => positionChart(points, openOne, chart.clientWidth, { slot: styleOf(llm).slot }), k);
      stepAnswers = points;
      stepLlms = [llm];
      return settle([standfirstPieces(points, llm, name, days).join(''), ...pieces.map((piece) => `${piece}.`), ...(paused ? [paused] : []), ...capSaid(svgEl)].join(' '),
        // Build 55-68 (owner, 12 Dec 2026: the chart sat below the screen): the chart first, right under step 4's
        // label, as with several assistants; the finding, the statistics and the latest answer under it.
        head(),
        chartKey(styleOf(llm).slot),
        svgEl,
        note,
        cap,
        standfirst,
        chartStats(pieces, whoElse([row])),
        pausedP(paused),
        latestPreview(latest, () => openOne(latest)),
        h('p', { class: 'chart-source' }, T.chartZone(zonesOf(points.map((p) => p.created_at)))));
    }

    // ---- two or more assistants (ТЗ v5 A.2–A.4): the mode follows the number chosen, not the data.
    if (rows.every((r) => r.state === 'loading')) return loadingLine();
    if (rows.every((r) => r.state === 'error')) return failed(rows[0].err);
    if (rows.every((r) => r.state === 'ok' && !r.all.length)) {
      return firstEntry();
    }
    showPeriod(rows.some((r) => r.all.length));
    const drawn = rows.filter((r) => r.pts.length);
    if (!drawn.length && rows.every((r) => r.state === 'ok')) {
      // Review L7: whose latest answer it is.
      const last = latestOf(rows.flatMap((r) => r.all));
      return emptyPeriod(last, nameOf(rows.find((r) => r.all.includes(last)).llm));
    }

    // The table over the chart (A.4): one row per chosen assistant, its shape and line the key to the chart.
    const compareRow = (r) => {
      const style = styleOf(r.llm);
      const who = nameOf(r.llm);
      const tr = (...cells) => h('tr', { 'data-llm': r.llm.id, class: `compare-row is-${r.state}` },
        h('th', { scope: 'row', class: 'compare-name' }, seriesIcon(style), h('span', { class: 'compare-who' }, who)), cells);
      if (r.state === 'loading') {
        return tr(h('td', { colspan: '4', class: 'compare-state' }, h('span', { class: 'skeleton compare-loading' }, T.compareLoading)));
      }
      if (r.state === 'error') {
        const retry = h('button', { type: 'button', class: 'link compare-retry',
          onclick: () => addSeries(r.llm, { refocus: document.activeElement === retry }) }, T.tryAgain);
        return tr(h('td', { colspan: '3', class: 'compare-state compare-failed' }, T.compareFailed,
          r.err?.status === 0 ? h('span', { class: 'compare-detail' }, ` ${T.checkConnection}`) : null),
        h('td', { class: 'compare-act' }, retry));
      }
      if (!r.pts.length) {
        return tr(h('td', { colspan: '4', class: 'compare-state' }, r.all.length ? T.compareNoAnswersPeriod(days) : T.compareNoAnswers));
      }
      const k = r.pts.filter(isNamed).length;
      // Review F4/UX4: the matrix's rule (cellPieces), so one ranked answer reads "Best 4th" in both, never "—";
      // named without a place "Not ranked". Each piece stays whole (review M5).
      const place = k ? cellPieces(r.pts).place : null;
      const latest = r.pts.at(-1);
      return tr(
        h('td', { class: 'compare-named' }, h('strong', null, String(k)), T.compareNamed(k, r.pts.length).slice(String(k).length)),
        h('td', { class: place ? 'compare-place' : 'compare-place is-empty' },
          place ? place.split(' · ').map((piece, i) => [i ? ' · ' : '', h('span', { class: 'stat' }, piece)]) : '—'),
        // Review M5: the time, then the result under it (on purpose: never broken anywhere else); the "·" between them
        // is for the copied text only.
        h('td', { class: 'compare-latest' }, h('span', { class: 'compare-when' }, fmtWhen(latest.created_at)), h('span', { class: 'compare-sep' }, ' · '),
          h('span', { class: 'compare-result' }, resultShort(latest))),
        h('td', { class: 'compare-act' }, h('button', {
          type: 'button', class: 'link compare-read', 'aria-label': T.compareReadLabel(who), onclick: () => open(latest, r.llm.id),
        }, T.compareRead)));
    };
    const table = h('table', { id: 'chart-compare', class: 'compare' },
      h('caption', { class: 'compare-caption' }, T.compareCaption(name, T.inLast(days))),
      h('thead', null, h('tr', null,
        T.compareCols.map((c, i) => h('th', { scope: 'col', class: ['compare-name', 'compare-named', 'compare-place', 'compare-latest'][i] }, c)),
        h('th', { scope: 'col', class: 'compare-act' }, h('span', { class: 'sr-only' }, T.compareAction)))),
      h('tbody', null, rows.map(compareRow)));
    // 55-64: from six assistants on, the rows after the fourth fold under "Show all N"; the chart keeps every one.
    const FEW = 4;
    const folds = rows.length > FEW + 1;
    const moreRows = folds ? [...table.tBodies[0].rows].slice(FEW) : [];
    for (const tr of moreRows) tr.hidden = !compareAll;
    const moreBtn = folds ? h('button', {
      type: 'button', class: 'link compare-more', 'aria-expanded': String(compareAll), 'aria-controls': 'chart-compare',
      onclick: () => {
        compareAll = !compareAll;
        for (const tr of moreRows) tr.hidden = !compareAll;
        moreBtn.setAttribute('aria-expanded', String(compareAll));
        moreBtn.textContent = compareAll ? T.compareShowFewer : T.compareShowAll(rows.length);
      },
    }, compareAll ? T.compareShowFewer : T.compareShowAll(rows.length)) : null;
    // #chart-summary: a sentence or two per assistant, in the order of the table.
    const said = rows.map((r) => {
      const who = nameOf(r.llm);
      if (r.state === 'loading') return T.compareSrLoading(who);
      if (r.state === 'error') return T.compareSrFailed(who);
      if (!r.all.length) return T.compareSrNoAnswers(who);
      if (!r.pts.length) return T.compareSrNoAnswersPeriod(who, days);
      const place = r.pts.some(isNamed) ? cellPieces(r.pts).place : null;
      return [standfirstPieces(r.pts, r.llm, name, days, who).join(''), ...(place ? place.split(' · ') : []).map((piece) => `${piece}.`)].join(' ');
    }).join(' ');
    const paused = pausedLine(rows.flatMap((r) => (r.state === 'ok' ? r.all : [])));
    // 55-64 (owner): the chart first, then the table (its key to the shapes) — no scrolling between them.
    const content = [head()];
    const tail = [table, moreBtn ? h('p', { class: 'compare-more-line' }, moreBtn) : null, pausedP(paused)];
    let saidCap = [];
    if (drawn.length) {
      const series = drawn.map((r) => ({ key: r.llm.id, ...styleOf(r.llm), label: nameOf(r.llm), points: r.pts }));
      const k = drawn.reduce((sum, r) => sum + r.pts.filter(isNamed).length, 0);
      const [svgEl, note, cap] = mount(() => positionChart(null, open, chart.clientWidth, { series }), k);
      saidCap = capSaid(svgEl);
      content.push(chartKey(null), svgEl, note, cap);
      tail.push(h('p', { class: 'chart-more' }, whoElse(drawn)), h('p', { class: 'chart-source' }, T.chartZone(zonesOf(drawn.flatMap((r) => r.pts.map((p) => p.created_at))))));
      // Decision 81 revised: only once every chosen assistant's answers are in (none on its way, none failed: an
      // answer the page has not got might give the business a position).
      if (rows.every((r) => r.state === 'ok')) {
        stepAnswers = drawn.flatMap((r) => r.pts);
        stepLlms = drawn.map((r) => r.llm);
      }
    }
    stepWaiting = rows.some((r) => r.state === 'loading');
    settle([said, ...(paused ? [paused] : []), ...saidCap].join(' '), ...content, ...tail);
    if (refocusRow != null) table.querySelector(`tr[data-llm="${refocusRow}"] .compare-retry`)?.focus({ preventScroll: true });
  };

  // ТЗ v5 C.4: a cell of the matrix on the page: its question and that one assistant (several → one), from memory (no
  // request); the address follows, the period stays; the focus goes to step 4's title, brought into view if need be.
  const showCell = (q, llm) => {
    resolve({ ...ids(), question: q.id, llm: [llm.id] });
    syncPressed('question');
    syncPressed('llm');
    history.replaceState(null, '', paths.analytics(ids()));
    chartGen += 1;
    status.clear();
    if (mem.points.has(pointsKey(sel.place.id, sel.question.id, llm.id))) drawChart(); else loadChart();
    chartTitle.tabIndex = -1;
    chartTitle.focus({ preventScroll: true });
    const r = chartTitle.getBoundingClientRect();
    if (r.top < 0 || r.bottom > window.innerHeight) chartTitle.scrollIntoView({ block: 'start' });
  };

  // ---- ТЗ v5 C: "Compare all questions". Every active question of the chosen offer (rows, in the page's order)
  // against every active assistant (columns, in the order of GET /llms): how often each named the business in the
  // chart's period. Requests on the press only: one GET /analytics_data.json per pair not in memory, at most two at a
  // time (one already on its way is awaited, not sent again). Cancel or Esc stop the queue and keep the dialog; Close
  // and leaving the screen stop it too. An answer already on its way when it stops lands in memory and draws nothing.
  const openMatrix = (opener) => {
    if (!ctx.alive() || !sel.place || !sel.offering) return;
    const { place, offering } = sel;
    const name = text(place.title);
    // Owner's decision (1) of 5 Nov 2026: every question of the offer in step 2's order (active first, then paused);
    // a paused row is loaded and counted like the others, with a "Paused" tag under its text.
    const qs = questionsOf(offering);
    const cols = activeLlms.slice();
    const days = period;
    const now = chartNow ?? Date.now();
    // A cell's state: 'ok' (in memory), 'loading' (queued or on its way), 'failed', 'stopped' (not loaded).
    const cells = qs.flatMap((q) => cols.map((l) => ({ q, l, key: pointsKey(place.id, q.id, l.id), state: 'loading', err: null, td: null })));
    // Owner's decision of 9 Nov 2026 (insights without the backend): totals from the loaded cells, no request. A column
    // "All assistants" (per question: named by k of the n assistants that answered it in the period) with two or more
    // assistants; a row "All questions" (per assistant: named in k of the n questions it answered) with two or more
    // questions; where both meet, every pair. Named = at least once in the period (as a cell's filled mark).
    const byLlm = cols.length > 1;
    const byQuestion = qs.length > 1;
    for (const c of cells) if (mem.points.has(c.key)) c.state = 'ok';
    // Review UX5: every pair the page shows now (the question × each chosen assistant) is current, shaded.
    const current = (c) => c.q.id === sel.question?.id && sel.llms.some((l) => l.id === c.l.id);
    // Owner's decisions of 29 Oct 2026: an active question whose cells all came back with no answer is asked by the
    // nightly automation: its row reads "Asked tonight" across the assistants. 5 Nov 2026: a paused one with no answer
    // anywhere reads "Paused" across them (its tag under the text then goes: said once).
    const rowsOf = new Map(); // question id -> { tr, th, tonight } (tonight: the row is one cell across, either word)
    const tonightRow = (q) => cells.filter((c) => c.q === q)
      .every((c) => c.state === 'ok' && !(mem.points.get(c.key) || []).length);
    const idleCell = (q, words) => h('td', {
      class: 'matrix-cell is-inactive', colspan: String(Math.max(cols.length, 1) + (byLlm ? 1 : 0)), 'aria-current': q.id === sel.question?.id ? 'true' : null,
    }, h('span', { class: 'cell-state' }, words));
    const settleRow = (q) => {
      const r = rowsOf.get(q.id);
      if (!r || r.tonight || !tonightRow(q)) return;
      r.tonight = true;
      r.tr.classList.add('matrix-row-idle', q.active ? 'matrix-row-tonight' : 'matrix-row-paused');
      r.th.querySelector('.matrix-tag')?.remove();
      replace(r.tr, r.th, idleCell(q, q.active ? tonightWords(q) : T.paused));
    };
    // ТЗ v6 §2: a cell's mark is its column's assistant's shape in its colour: filled = named at least once in the
    // period, hollow = never.
    const cellMark = (l, k) => {
      const st = styleOf(l);
      return svg('svg', {
        class: `cell-mark series-${st.slot} ${k ? 'cell-mark-named' : 'cell-mark-not'}`, viewBox: '0 0 12 12', width: '12', height: '12',
        'aria-hidden': 'true', focusable: 'false',
      }, svg('path', { class: 'cell-mark-shape', d: shapePath(st.shape, 6, 6, 4.4) }));
    };
    let run = 0;
    let busy = false;
    let picked = false;
    const stop = () => {
      if (!busy) return false;
      run += 1;
      busy = false;
      for (const c of cells) if (c.state === 'loading') { c.state = 'stopped'; drawCell(c); }
      progress();
      return true;
    };
    // The period at the end of the context line; it goes when nothing has answers (review UX11).
    const scope = h('span', { class: 'sheet-scope' }, ' · ', days ? T.matrixScopeLast(days) : T.matrixScopeAll);
    const sheet = sheetDialog({
      cls: 'matrix-dialog', titleId: 'matrix-title', title: T.compareAll, opener, fallback: '.compare-all',
      context: h('p', { class: 'sheet-context' }, dotted([name, text(offering.title)]), scope),
      escape: stop, onClose: () => { run += 1; busy = false; }, refocus: () => !picked,
    });
    const lowerFirst = (w) => w.charAt(0).toLowerCase() + w.slice(1);
    const pick = (c) => {
      picked = true;
      sheet.dialog.close();
      showCell(c.q, c.l);
    };
    const note = h('p', { class: 'sheet-note matrix-note', hidden: true }, T.matrixNote);
    const least = h('p', { class: 'matrix-least', hidden: true });
    const shaded = h('p', { class: 'sheet-note matrix-current', hidden: !cells.some(current) }, T.matrixCurrentNote);
    function drawCell(c) {
      const td = c.td;
      const who = nameOf(c.l);
      td.className = 'matrix-cell';
      td.removeAttribute('aria-current');
      // A cell that is no button says its state in words; on a phone the assistant's name leads its row (CSS).
      const plain = (cls, words) => {
        td.classList.add(cls);
        if (current(c)) td.setAttribute('aria-current', 'true');
        replace(td, h('span', { class: 'cell-who' }, who), h('span', { class: 'cell-state' }, words));
      };
      if (c.state === 'loading') {
        td.classList.add('is-loading');
        return replace(td, h('span', { class: 'cell-who' }, who), h('span', { class: 'skeleton cell-loading' }, T.cellLoading));
      }
      if (c.state === 'failed') return plain('is-failed', T.cellFailed);
      if (c.state === 'stopped') return plain('is-stopped', T.cellNotLoaded);
      const all = mem.points.get(c.key) || [];
      if (!all.length) {
        plain('is-none', T.cellNoAnswers);
        return settleRow(c.q);
      }
      const pts = inPeriod(all, days, now);
      if (!pts.length) return plain('is-none', T.cellNoAnswersPeriod);
      const cp = cellPieces(pts);
      const words = [cp.named, ...(cp.place ? cp.place.split(' · ') : [])].map(lowerFirst).join(', ');
      // Review M5: "Named in 22 of 26" and each place piece stay whole; the mark sits on the first line.
      replace(td, h('button', {
        type: 'button', class: 'cell', 'aria-label': T.cellLabel(c.q.text, who, words), 'aria-current': current(c) ? 'true' : null,
        onclick: () => pick(c),
      },
      h('span', { class: 'cell-who', 'aria-hidden': 'true' }, who),
      h('span', { class: 'cell-lines' },
        h('span', { class: 'cell-named' }, cellMark(c.l, cp.k),
          h('span', { class: 'cell-words' }, cp.named)),
        cp.place ? h('span', { class: 'cell-place' }, cp.place.split(' · ').map((piece, i) => [i ? ' · ' : '', h('span', { class: 'stat' }, piece)])) : null)));
    }
    const cancel = h('button', { type: 'button', class: 'link sheet-cancel', onclick: () => stop() }, T.cancel);
    const barButton = (label, onclick) => h('button', { type: 'button', class: 'button button-secondary button-inline', onclick }, label);
    function progress() {
      const n = cells.length;
      const ok = cells.filter((c) => c.state === 'ok').length;
      const failed = cells.filter((c) => c.state === 'failed');
      const stopped = cells.filter((c) => c.state === 'stopped');
      // ТЗ v5 F: the footnote explains a "No answers yet" cell (no promise of when); a row of "Asked tonight" has none,
      // nor a paused row (no answers come while it is paused: its tag says why).
      note.hidden = !cells.some((c) => c.state === 'ok' && c.q.active && !(mem.points.get(c.key) || []).length && !rowsOf.get(c.q.id)?.tonight);
      syncTonight(); // step 2's labels follow what the matrix loaded
      drawTotals();
      showLeast(!busy && !stopped.length && !failed.length);
      // Review UX11/L4 (d): every pair loaded, none with an answer: no period on the context line. Since the owner's
      // decisions of 29 Oct 2026 (review F2/M1, 30 Oct 2026) the grid stays: each active row then reads "Asked
      // tonight" and each paused one "Paused" (the one-sentence notice that replaced the grid is gone).
      if (!busy && ok === n && cells.every((c) => !(mem.points.get(c.key) || []).length)) scope.remove();
      if (busy) return sheet.setBar(T.loadingOf(Math.min(ok + failed.length + 1, n), n), [cancel]);
      if (stopped.length) return sheet.setBar(T.loadedOf(ok, n), [barButton(T.loadRest, () => load([...stopped, ...failed]))], { focus: true });
      if (failed.length) {
        return sheet.setBar([T.couldntLoadSome(failed.length, n), failed.some((c) => c.err?.status === 0) ? ` ${T.checkConnection}` : ''],
          [barButton(T.tryAgain, () => load(failed))], { focus: true });
      }
      sheet.setBar('', []);
    }
    async function load(which) {
      const myRun = ++run;
      const live = () => ctx.alive() && sheet.alive() && myRun === run;
      for (const c of which) { c.state = 'loading'; c.err = null; drawCell(c); }
      busy = true;
      progress();
      await queue(which.map((c) => async () => {
        try {
          // In memory meanwhile (an answer that was on its way when the queue stopped): no request. One already on its
          // way (the page's, or the popup's) is awaited, not sent again.
          if (!mem.points.has(c.key)) await fetchSeries(place, c.q, c.l, live);
          if (!live()) return;
          c.state = 'ok';
        } catch (err) {
          if (err?.isAuth) { run += 1; return; }
          if (!live()) return;
          if (!(err instanceof ApiError)) console.error(err);
          c.state = 'failed';
          c.err = err;
        }
        drawCell(c);
        progress();
      }), { limit: 2, live });
      if (myRun !== run) return;
      busy = false;
      progress();
    }
    // The row "All questions" (the last of the body, so a phone lays it out as the others) and its cells by column.
    const colTotals = new Map(cols.map((l) => [l.id, h('td', { class: 'matrix-cell matrix-total' })]));
    const corner = byLlm ? h('td', { class: 'matrix-cell matrix-total matrix-total-all' }) : null;
    const totalsRow = byQuestion ? h('tr', { class: 'matrix-row-total' },
      h('th', { scope: 'row', class: 'matrix-q' }, T.matrixAllQuestions), cols.map((l) => colTotals.get(l.id)), corner) : null;
    // A total says its words once every cell it counts is loaded; until then it is empty (a dash when none answered).
    const totalOf = (which) => {
      if (!which.every((c) => c.state === 'ok')) return null;
      const answered = which.map((c) => inPeriod(mem.points.get(c.key) || [], days, now)).filter((pts) => pts.length);
      return { k: answered.filter((pts) => pts.some(isNamed)).length, n: answered.length };
    };
    const putTotal = (td, who, t, words) => replace(td, h('span', { class: 'cell-who' }, who),
      h('span', { class: 'cell-state' }, t == null ? '' : t.n ? words(t.k, t.n) : '\u2014'));
    function drawTotals() {
      if (byLlm) {
        for (const q of qs) {
          const r = rowsOf.get(q.id);
          if (r && !r.tonight) putTotal(r.total, T.matrixAllLlms, totalOf(cells.filter((c) => c.q === q)), T.namedByAssistants);
        }
      }
      if (!byQuestion) return;
      for (const l of cols) putTotal(colTotals.get(l.id), nameOf(l), totalOf(cells.filter((c) => c.l === l)), T.namedInQuestions);
      if (corner) putTotal(corner, T.matrixAllLlms, totalOf(cells), T.matrixTotalAll);
    }
    const totalsNote = h('p', { class: 'sheet-note matrix-totals-note', hidden: !byLlm && !byQuestion }, T.matrixTotalsNote);
    const table = h('table', { class: 'matrix' },
      h('caption', { class: 'sr-only' }, T.matrixCaption(name)),
      h('thead', null, h('tr', null,
        h('th', { scope: 'col', class: 'matrix-q' }, T.matrixQuestion),
        cols.map((l) => h('th', { scope: 'col', class: 'matrix-llm' }, nameOf(l))),
        byLlm ? h('th', { scope: 'col', class: 'matrix-llm matrix-total-head' }, T.matrixAllLlms) : null)),
      h('tbody', null, qs.map((q) => {
        // The tag on its own line under the text (", " for screen readers only), as in step 2.
        const th = h('th', { scope: 'row', class: 'matrix-q' }, h('span', { class: 'q' }, q.text),
          q.active ? null : h('span', { class: 'matrix-tag' }, h('span', { class: 'sr-only' }, ', '), T.paused));
        const total = byLlm ? h('td', { class: 'matrix-cell matrix-total' }) : null;
        const tr = h('tr', { class: q.active ? null : 'matrix-row-paused' }, th, cols.map((l) => {
          const c = cells.find((x) => x.q === q && x.l === l);
          c.td = h('td', { class: 'matrix-cell' });
          return c.td;
        }), total);
        rowsOf.set(q.id, { tr, th, tonight: false, total });
        return tr;
      }), totalsRow));
    // Review UX9: the weakest pair, read from the loaded cells of the period: the lowest share of answers that named
    // the business, a tie to the one with more answers, then the first. Only when two or more cells have answers and
    // the whole table is loaded (not while loading, after a Cancel or with failures).
    function showLeast(on) {
      const scored = on ? cells.map((c) => ({ c, pts: inPeriod(mem.points.get(c.key) || [], days, now) })).filter((x) => x.pts.length)
        .map((x) => ({ ...x, k: x.pts.filter(isNamed).length, n: x.pts.length })) : [];
      if (scored.length < 2) { least.hidden = true; return; }
      const low = scored.reduce((a, b) => (b.k / b.n < a.k / a.n || (b.k / b.n === a.k / a.n && b.n > a.n) ? b : a));
      least.textContent = T.matrixLeast(text(low.c.q.text), nameOf(low.c.l), low.k, low.n);
      least.hidden = false;
    }
    replace(sheet.body, table, least, totalsNote, shaded, note);
    for (const c of cells) drawCell(c);
    const todo = cells.filter((c) => c.state === 'loading');
    if (todo.length) load(todo); else progress();
  };

  // ---- tz-1.3.0 §B: "Edit questions" (owner's decision B, 28 Oct 2026). The questions of the chosen offer, from the
  // page's memory (opening sends nothing): Add (POST /questions), Edit (PATCH /questions/:id), Delete (DELETE
  // /questions/:id, after a plain confirmation), each followed by one GET /questions and step 2 redrawn (§B.5).
  // Blank texts and duplicates within the offer (questionKey: any case, spaces, a trailing ? . !) are refused at the
  // field with no request. One write at a time for the page: a dialog closed and opened again while one is on its way
  // shows its actions aria-disabled and cannot send a second; the write still ends and step 2 is still redrawn.
  let qeBusy = null; // { kind: 'add' | 'save' | 'delete', id?, t?, offering } while a write and its GET /questions are on their way
  // Review C3 F4: a write that failed after its dialog was closed: { offering, op, msg, refused }, shown (and the typed
  // text given back) by the next editor of that offer; `takeQuestionsFailure` lets the one open now take it at once.
  let qeFailed = null;
  // Build 55-52 (contract 1.8.1, owner's decision of 4 Dec 2026): GET /languages and GET /dayphases for the editor's
  // Add form, read once per page on the first open of the editor (in parallel), kept in memory only. state: 'idle' |
  // 'loading' | 'done'; languages / dayphases: the rows, or null when their request failed.
  const lookups = { state: 'idle', languages: null, dayphases: null };
  let lookupsSync = () => {};
  const loadLookups = async () => {
    if (lookups.state === 'loading' || (lookups.state === 'done' && lookups.languages?.length && lookups.dayphases)) return;
    lookups.state = 'loading';
    lookupsSync();
    const want = [lookups.languages?.length ? null : '/languages', lookups.dayphases ? null : '/dayphases'];
    const got = await Promise.allSettled(want.map((path) => (path ? api('GET', path) : Promise.resolve(null))));
    if (got.some((r) => r.status === 'rejected' && r.reason?.isAuth)) { lookups.state = 'idle'; return; }
    for (const r of got) if (r.status === 'rejected' && !(r.reason instanceof ApiError)) console.error(r.reason);
    const rows = (r, of) => (r.status === 'fulfilled' && Array.isArray(r.value?.data) ? r.value.data.map(of).filter(Boolean) : null);
    if (want[0]) lookups.languages = rows(got[0], languageOf);
    if (want[1]) lookups.dayphases = rows(got[1], dayphaseOf);
    lookups.state = 'done';
    if (ctx.alive()) lookupsSync();
  };
  let takeQuestionsFailure = () => {};
  // Review F-S7: a write that ended well after its dialog was closed: its status line goes to the editor of that offer
  // open now (if one is), as a failure does.
  let tellQuestions = () => {};

  // §B.4: the page's questions again; if that read fails (not 401/403), `local()` fixes the page's copy instead and
  // may return a status line. Then step 2 alone is redrawn: the choice stays when its question is still there (the
  // chart drawn again from memory, no request: its question line may have new words); else the first active one is
  // chosen and its answers loaded where they are not in memory (a paused one too: owner's decision (1), 5 Nov 2026).
  // `read`: the list already read again (review C-1: after a 404), so it is not asked twice.
  const reloadQuestions = async (local, read = null) => {
    let note = null;
    try {
      const { data } = read || await api('GET', '/questions');
      if (!ctx.alive()) return null;
      questions = records(data);
    } catch (err) {
      if (err?.isAuth || !ctx.alive()) return null;
      if (!(err instanceof ApiError)) console.error(err);
      note = local();
    }
    const before = sel.question?.id ?? null;
    resolve(ids());
    history.replaceState(null, '', paths.analytics(ids()));
    drawQuestions();
    // Since 5 Nov 2026 a paused question is loaded like an active one, so the same question (even with its active flag
    // changed meanwhile: only its "Paused" words change) is drawn from memory again (no request); an assistant with
    // neither answers in memory nor a load or failure of its own still gets its one request (never a stuck chart).
    const held = (l) => status.has(l.id) || mem.points.has(pointsKey(sel.place.id, sel.question.id, l.id));
    if (before != null && sel.question?.id === before && sel.llms.every(held)) drawChart();
    else loadChart({ missing: true });
    return { note };
  };

  // §B.4: a 422's words for the question's field. Rails' hash: "Question <message>"; the offer gone: say so; a list of
  // full messages: as sent; none: a plain request to check. Review C3 UX-F8: "has already been taken" on the text (in
  // either shape) reads as the duplicate check does: "This question is already in the list". Review C-2: a message
  // on any other key ("base" as it is, another with its name in front) or a bare {"error": "…"} as the server put it;
  // "Please check the question." only when the body has nothing readable.
  // Build 55-39 P4 (function "own"): the backend's "you is not question owner" (backend 90) in the page's words, never
  // the raw string.
  const qeRefusal = (err) => {
    if (notOwnerRefusal(err?.body)) return T.qeNotOwner;
    const errors = err?.body?.errors;
    const taken = (m) => /^(text )?has already been taken\.?$/i.test(m.trim());
    if (Array.isArray(errors)) { const msg = fieldError(err); if (msg) return taken(msg) ? T.qeTaken : msg; }
    else if (errors && typeof errors === 'object') {
      if (fieldError(err, 'offering') || fieldError(err, 'offering_id')) return T.qeOfferGone;
      if (fieldError(err, 'language') || fieldError(err, 'language_id')) return T.qeLanguageMissing; // 55-52
      const msg = fieldError(err, 'text');
      if (msg) return /^has already been taken\.?$/i.test(msg.trim()) ? T.qeTaken : `${T.qeField} ${msg}`;
    }
    return anyError(err) || T.qeCheck;
  };

  const openQuestions = (opener) => {
    if (!ctx.alive() || !sel.place || !sel.offering) return;
    const { place, offering } = sel;
    const listOf = () => questionsOf(offering);
    let editing = null; // { id, el, input, err, save, cancel } while a question's text is being edited
    let confirming = null; // { id, el, del, keep, err } while a Delete waits for its confirmation

    // An error line under a field (role=alert) and, for a failure that may pass, its own Try again.
    const errorLine = (id) => {
      const p = h('p', { id, class: 'field-error qe-error', role: 'alert' });
      const retry = h('button', { type: 'button', class: 'link qe-retry', hidden: true }, T.tryAgain);
      let again = null;
      retry.addEventListener('click', () => again?.());
      return { p, retry, set(msg, onRetry = null) { replace(p, msg || ''); again = onRetry; retry.hidden = !onRetry; } };
    };
    // §B.3: the message under the field, tied to it; the focus stays in the field; the next keystroke clears it.
    // Review UX-2: the status line of an earlier write goes with it (no grey "Question added." beside a red refusal).
    const fieldErr = (line, input, hintId, msg) => {
      statusLine.textContent = '';
      line.set(msg);
      input.setAttribute('aria-describedby', [line.p.id, hintId].filter(Boolean).join(' '));
      input.focus({ preventScroll: true });
    };
    const clearErr = (line, input, hintId) => {
      line.set('');
      if (hintId) input.setAttribute('aria-describedby', hintId); else input.removeAttribute('aria-describedby');
    };

    const sheet = sheetDialog({
      cls: 'questions-dialog', titleId: 'questions-dialog-title', title: T.editQuestions, opener, fallback: '.edit-questions',
      context: h('p', { class: 'sheet-context' }, dotted([text(place.title), text(offering.title)])),
      // §B.6: Esc closes an open Edit first (the focus back on its row's Edit), then an open confirmation ("Keep it",
      // the focus on its row's Delete); only then the dialog. While a write is on its way the form stays.
      escape: () => {
        if (editing) { if (!qeBusy) cancelEdit(); return true; }
        if (confirming) { if (!qeBusy) keepIt(); return true; }
        return false;
      },
    });

    const listBox = h('div', { class: 'qe-list-box' });
    const othersLine = h('p', { class: 'sheet-note qe-others', hidden: true }, T.qeOthers);
    const statusLine = h('p', { class: 'qe-status', role: 'status' });
    // Review C3 F4: a write for another offer's questions on its way: this dialog's actions wait, and say why.
    const waitLine = h('p', { class: 'muted qe-wait', hidden: true }, T.qeWaitOther);
    const addErr = errorLine('qe-add-error');
    const addInput = h('input', {
      type: 'text', id: 'qe-add-input', class: 'input input-inline qe-input', autocomplete: 'off', 'aria-describedby': 'qe-add-hint',
      oninput: () => clearErr(addErr, addInput, 'qe-add-hint'),
    });
    const addButton = h('button', { type: 'submit', class: 'button button-secondary button-inline qe-add-button' }, T.qeAdd);
    // Build 55-52 (contract 1.8.1 c:318-319, owner's decision of 4 Dec 2026): the question's language (GET /languages,
    // required: never sent without it; one language is chosen already) and its time of day (GET /dayphases, optional:
    // "Any time" sends none). While they load the selects wait; no languages: Add waits, with Try again; no times of
    // day: that select is hidden and a question is added for any time.
    const langErr = errorLine('qe-lang-error');
    const langSelect = h('select', { id: 'qe-lang', class: 'input qe-select', required: true, 'aria-describedby': 'qe-lang-hint',
      onchange: () => clearErr(langErr, langSelect, 'qe-lang-hint') });
    const phaseSelect = h('select', { id: 'qe-phase', class: 'input qe-select' });
    const phaseField = h('div', { class: 'qe-select-field' },
      h('label', { for: 'qe-phase', class: 'field-label qe-select-label' }, T.qePhaseLabel), phaseSelect);
    const lookupLine = h('p', { class: 'muted qe-lookup', role: 'status' });
    const lookupRetry = h('button', { type: 'button', class: 'link qe-retry', hidden: true, onclick: () => loadLookups() }, T.tryAgain);
    const selectRow = h('div', { class: 'qe-select-row' },
      h('div', { class: 'qe-select-field' },
        h('label', { for: 'qe-lang', class: 'field-label qe-select-label' }, T.qeLanguageLabel), langSelect,
        h('p', { id: 'qe-lang-hint', class: 'field-hint qe-hint' }, T.qeLanguageHint), langErr.p),
      phaseField);
    const langReady = () => lookups.state === 'done' && !!lookups.languages?.length;
    // Review 55-61: what the owner chose survives a Try again of the lists (while they load, the selects are emptied).
    const kept = new Map();
    const fillSelects = () => {
      if (!sheet.alive()) return;
      const options = (box, first, rows, words) => {
        const was = box.value || (rows.length ? kept.get(box) ?? '' : '');
        replace(box, [h('option', { value: '' }, first), rows.map((r) => h('option', { value: String(r.id) }, words(r)))]);
        if (rows.some((r) => String(r.id) === was)) box.value = was;
      };
      if (lookups.state !== 'done') {
        options(langSelect, T.qeLanguagesLoading, [], () => '');
        options(phaseSelect, T.qePhaseAny, [], () => '');
        langSelect.disabled = true;
        phaseSelect.disabled = true;
        lookupLine.textContent = lookups.state === 'loading' ? T.qeLanguagesLoading : '';
        lookupRetry.hidden = true;
      } else {
        const langs = lookups.languages || [];
        options(langSelect, T.qeLanguageChoose, langs, (l) => l.title);
        if (langs.length === 1) langSelect.value = String(langs[0].id);
        langSelect.disabled = !langs.length;
        const phases = lookups.dayphases;
        options(phaseSelect, T.qePhaseAny, phases || [], (p) => T.qePhaseOption(p));
        phaseSelect.disabled = false;
        phaseField.hidden = !phases;
        lookupLine.textContent = [langs.length ? '' : T.qeLanguagesFailed, phases ? '' : T.qePhasesFailed].filter(Boolean).join(' ');
        lookupRetry.hidden = !!(langs.length && phases);
      }
      if (!langReady() || qeBusy) addButton.setAttribute('aria-disabled', 'true'); else addButton.removeAttribute('aria-disabled');
    };
    for (const box of [langSelect, phaseSelect]) box.addEventListener('change', () => kept.set(box, box.value));
    const addForm = h('form', { class: 'qe-add', novalidate: true, onsubmit: (e) => { e.preventDefault(); submitAdd(); } },
      h('label', { for: 'qe-add-input', class: 'field-label own-label qe-add-label' }, T.qeAddLabel),
      h('p', { id: 'qe-add-hint', class: 'field-hint qe-hint' }, T.qeAddHint),
      selectRow, lookupLine, lookupRetry,
      h('div', { class: 'own-form qe-add-row' }, addInput, addButton),
      addErr.p, addErr.retry);

    const rowOf = (id) => listBox.querySelector(`li.qe-row[data-q="${id}"]`);
    const focusIn = (id, cls) => rowOf(id)?.querySelector(cls)?.focus({ preventScroll: true });
    // Owner's decision 76 (11 Nov 2026): a question that reads own: false gets no Edit, no Delete and no write.
    const readOnly = (id) => readOnlyQuestion(questions.find((x) => x.id === id));
    // §B.6 + decision 76: the focus that leaves a row (deleted, or its controls gone) goes to the nearest row after it
    // in `order` (the ids as listed before) that has Edit, else the nearest before it, else the Add field.
    const focusNear = (order, id) => {
      const i = order.indexOf(id);
      const next = [...order.slice(i + 1), ...order.slice(0, Math.max(i, 0)).reverse()].find((x) => rowOf(x)?.querySelector('.qe-edit'));
      if (next != null) focusIn(next, '.qe-edit'); else addInput.focus({ preventScroll: true });
    };

    // The list, built again from the page's questions (active first, then paused, as in step 2). An open form
    // or confirmation is the same element across repaints, so what was typed stays (and its focus with it).
    function paint() {
      if (!sheet.alive()) return;
      const all = listOf();
      // Decision 76: a form or confirmation open on a question that now reads own: false closes; nothing is sent.
      const open = (id) => all.some((q) => q.id === id && !readOnlyQuestion(q));
      if (editing && !open(editing.id)) editing = null;
      if (confirming && !open(confirming.id)) confirming = null;
      const ae = document.activeElement;
      // Review F3: a row's Edit or Delete is built again; the focus goes back to the same control of the same row.
      const aeRow = ae?.matches?.('li.qe-row .qe-edit, li.qe-row .qe-delete')
        ? { id: ae.closest('li.qe-row').dataset.q, cls: ae.classList.contains('qe-edit') ? '.qe-edit' : '.qe-delete' } : null;
      const lock = qeBusy ? 'true' : null;
      const mine = (kind) => qeBusy?.kind === kind && qeBusy.offering === offering.id;
      waitLine.hidden = !qeBusy || qeBusy.offering === offering.id;
      othersLine.hidden = !all.some(readOnlyQuestion);
      const row = (q) => {
        // 29 Oct 2026: "Asked tonight" for an active question known to have no answers (as in step 2).
        // Build 55-41, step 3 (c:737; judgement call 55-41): a geo question's "Asked from …" under its text, as in step
        // 2. Read-only: POST and PATCH /questions carry no point_id (c:295-298), so the bodies stay text and
        // offering_id (+ active on Add) and a saved question keeps its point (the local copy changes its text only).
        const geo = askedFromText(questionPoint(q));
        const fixed = readOnlyQuestion(q);
        // Build 55-52 (contract 1.8.1): its language, time of day and days as badges, read-only (PATCH sends text and
        // offering_id only: the contract's question params are the create rule; backend question 141, answered 5 Dec 2026: kept as set).
        const main = h('div', { class: 'qe-main' }, h('p', { class: 'qe-text', lang: questionTextLang(q) }, q.text),
          geo ? h('span', { class: 'qe-status-mark qe-geo' }, geo) : null,
          qBadges(q, 'qe-status-mark qe-badges'),
          !q.active ? h('span', { class: 'qe-status-mark qe-status-paused' }, T.paused)
            : askedTonight(q, place) ? h('span', { class: 'qe-status-mark qe-status-tonight' }, tonightWords(q)) : null,
          fixed ? h('span', { class: 'qe-readonly-note' }, T.qeReadOnly) : null);
        // Decision 76: own: false → the text, its status and the quiet line only; Tab passes the row by.
        if (fixed) return h('li', { class: 'qe-row is-readonly', 'data-q': String(q.id) }, main);
        if (editing?.id === q.id) return h('li', { class: 'qe-row is-editing', 'data-q': String(q.id) }, editing.el);
        if (confirming?.id === q.id) return h('li', { class: 'qe-row is-confirming', 'data-q': String(q.id) }, main, confirming.el);
        return h('li', { class: 'qe-row', 'data-q': String(q.id) }, main,
          h('div', { class: 'qe-actions' },
            h('button', { type: 'button', class: 'link qe-edit', 'aria-label': T.qeEditLabel(q.text), 'aria-disabled': lock, onclick: () => startEdit(q.id) }, T.qeEdit),
            h('button', { type: 'button', class: 'link qe-delete', 'aria-label': T.qeDeleteLabel(q.text), 'aria-disabled': lock, onclick: () => startDelete(q.id) }, T.qeDelete)));
      };
      replace(listBox, all.length
        ? h('ul', { class: 'qe-list', 'aria-labelledby': 'questions-dialog-title' }, all.map(row))
        : h('p', { class: 'muted qe-none' }, T.qeNone));
      addButton.textContent = mine('add') ? T.qeAdding : T.qeAdd;
      for (const b of [addButton, editing?.save, editing?.cancel, confirming?.del, confirming?.keep]) {
        if (!b) continue;
        if (lock) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      }
      if (!langReady()) addButton.setAttribute('aria-disabled', 'true'); // Build 55-52: no language to send yet
      if (editing) editing.save.textContent = mine('save') ? T.qeSaving : T.qeSave;
      if (confirming) confirming.del.textContent = mine('delete') ? T.qeDeleting : T.qeDelete;
      if (ae && ae !== document.activeElement && ae.isConnected && sheet.dialog.contains(ae)) ae.focus({ preventScroll: true });
      else if (ae && !ae.isConnected) {
        const same = aeRow && listBox.querySelector(`li.qe-row[data-q="${aeRow.id}"] ${aeRow.cls}`);
        (same || sheet.dialog).focus({ preventScroll: true });
      }
    }
    repaintQuestions = () => paint();

    function startEdit(id) {
      const q = questions.find((x) => x.id === id);
      if (qeBusy || !q || readOnlyQuestion(q)) return; // decision 76
      confirming = null;
      statusLine.textContent = ''; // review UX-2
      const err = errorLine('qe-edit-error');
      // Review J1 (29 Oct 2026): the hint for every question, as the line before Delete: a paused one may have
      // answers from before it was paused.
      const hintId = 'qe-edit-hint';
      const input = h('input', {
        type: 'text', class: 'input input-inline qe-input', value: text(q.text), autocomplete: 'off', 'aria-label': T.qeField,
        'aria-describedby': hintId, oninput: () => clearErr(err, input, hintId),
      });
      const save = h('button', { type: 'submit', class: 'button button-secondary button-inline qe-save' }, T.qeSave);
      const cancel = h('button', { type: 'button', class: 'link qe-cancel', onclick: () => { if (!qeBusy) cancelEdit(); } }, T.cancel);
      // §B.2: a question keeps its answers under the new words (backend question 36): said over the buttons.
      const el = h('form', { class: 'qe-edit', novalidate: true, onsubmit: (e) => { e.preventDefault(); submitEdit(); } },
        input, err.p, err.retry,
        h('p', { id: hintId, class: 'field-hint qe-hint' }, T.qeEditHint),
        // Backend answers of 5 Dec 2026: language and time of day are kept as set (PATCH sends text only).
        h('p', { class: 'field-hint qe-hint qe-fixed-settings' }, T.qeFixedSettings),
        h('div', { class: 'qe-form-actions' }, save, cancel));
      editing = { id, el, input, err, hintId, save, cancel };
      paint();
      input.focus({ preventScroll: true });
      input.select();
    }
    function cancelEdit() {
      const id = editing?.id;
      editing = null;
      paint();
      focusIn(id, '.qe-edit');
    }
    function startDelete(id) {
      if (qeBusy || !questions.some((x) => x.id === id) || readOnly(id)) return; // decision 76
      editing = null;
      statusLine.textContent = ''; // review UX-2
      const err = errorLine('qe-delete-error');
      const del = h('button', { type: 'button', class: 'button button-secondary button-inline qe-confirm-delete',
        onclick: () => send({ kind: 'delete', id }) }, T.qeDelete);
      const keep = h('button', { type: 'button', class: 'link qe-keep', onclick: () => { if (!qeBusy) keepIt(); } }, T.qeKeep);
      // A plain confirmation in the row (no native confirm()), the focus on the safe answer. The line about collected
      // answers is shown for every question (29 Oct 2026; review C3 UX-F1 had it for active ones only): a paused one
      // may have been asked before it was paused.
      const el = h('div', { class: 'qe-confirm' },
        h('p', { class: 'qe-confirm-title' }, T.qeDeleteTitle),
        h('p', { class: 'muted qe-confirm-more' }, T.qeDeleteMore),
        h('div', { class: 'qe-form-actions' }, del, keep), err.p, err.retry);
      confirming = { id, el, del, keep, err };
      paint();
      keep.focus({ preventScroll: true });
    }
    function keepIt() {
      const id = confirming?.id;
      confirming = null;
      paint();
      focusIn(id, '.qe-delete');
    }

    function submitAdd() {
      if (qeBusy) return;
      const t = addInput.value.trim();
      if (!t) return fieldErr(addErr, addInput, 'qe-add-hint', T.qeBlank);
      if (listOf().some((x) => questionKey(x.text) === questionKey(t))) return fieldErr(addErr, addInput, 'qe-add-hint', T.nameTaken(t));
      // Build 55-52: no languages read: nothing is sent (the line over the field says why, with Try again).
      if (!langReady()) return;
      const languageId = Number(langSelect.value);
      if (!lookups.languages.some((l) => l.id === languageId)) return fieldErr(langErr, langSelect, 'qe-lang-hint', T.qeLanguageMissing);
      const dayphaseId = phaseSelect.value && !phaseField.hidden ? Number(phaseSelect.value) : null;
      send({ kind: 'add', t, languageId, dayphaseId });
    }
    function submitEdit() {
      if (qeBusy || !editing) return;
      const { id, input, err, hintId } = editing;
      const q = questions.find((x) => x.id === id);
      if (!q || readOnlyQuestion(q)) return cancelEdit(); // decision 76: closed, nothing sent
      const t = input.value.trim();
      if (!t) return fieldErr(err, input, hintId, T.qeBlank);
      if (t === text(q.text).trim()) return cancelEdit(); // nothing changed: no request
      if (listOf().some((x) => x.id !== id && questionKey(x.text) === questionKey(t))) return fieldErr(err, input, hintId, T.nameTaken(t));
      send({ kind: 'save', id, t });
    }

    // One write and its GET /questions. Contract 1.3.1 c:206-209 + owner's decisions of 29 Oct 2026: create sends
    // {"question": {text, offering_id, active: true}} (the nightly automation asks it from tonight); update sends
    // {"question": {text, offering_id}} only (there is no way to switch a question on or off here). Ids in paths
    // come from the API only.
    // Build 55-52 (contract 1.8.1 c:315-319): create adds language_id (required) and dayphase_id (when one is
    // chosen) through questionCreateBody (null without a language: nothing sent); update is unchanged (the contract
    // has no update params for questions; backend question 141, answered 5 Dec 2026: kept as set).
    async function send(op) {
      if (qeBusy) return;
      // Owner's decision 76 (11 Nov 2026): never a PATCH or DELETE for a question that reads own: false, also from a
      // form, a confirmation or a Try again built before the list said so; paint() closes whatever is open on it.
      if (op.kind !== 'add' && readOnly(op.id)) return paint();
      const createBody = op.kind === 'add'
        ? questionCreateBody({ text: op.t, offeringId: offering.id, languageId: op.languageId, dayphaseId: op.dayphaseId }) : null;
      if (op.kind === 'add' && !createBody) return;
      const line = op.kind === 'add' ? addErr : op.kind === 'save' ? editing?.err : confirming?.err;
      line?.set('');
      statusLine.textContent = '';
      const order = listOf().map((q) => q.id);
      qeBusy = { ...op, offering: offering.id };
      repaintQuestions(); // the open sheet (this one, or one opened again meanwhile)
      const body = { question: { text: op.t, offering_id: offering.id } };
      let created = null, failure = null, gone = false, fixed = false, read = null;
      try {
        if (op.kind === 'add') ({ data: created } = await api('POST', '/questions', createBody));
        else if (op.kind === 'save') await api('PATCH', `/questions/${op.id}`, body);
        else await api('DELETE', `/questions/${op.id}`);
      } catch (err) {
        if (err?.isAuth) { qeBusy = null; return; }
        if (!(err instanceof ApiError)) console.error(err);
        failure = err;
      }
      // Review C-1: a 404 on PATCH/DELETE alone doesn't say the question is gone (the contract says nothing of it; a
      // backend that scopes records answers 404 for one it won't change). GET /questions decides: not listed any more
      // → gone (Delete: done; Save: "removed elsewhere"); still listed, or not read → the failure, with Try again and
      // the form kept. Decision 76: still listed but now own: false → that list is taken (the row turns read-only, its
      // form or confirmation closes, no Try again: nothing more is sent) and the status line says the write failed.
      // Build 55-39 P4 (function "own"): a 422 "you is not question owner" reads the list again the same way: still
      // listed and now own: false → the row turns read-only, its form closes with nothing re-sent, the status line says
      // "This question was added by someone else, so it can't be changed." and the focus goes to the nearest row with
      // Edit, else the Add field. Otherwise (still own: true, gone, or not read) it stays a refusal: those words under
      // its field, with no Try again. Fix round A of 55-39: backend 90 names no status ("не 2xx и не 403"), so the
      // refusal is known by its text on any non-2xx that reaches here (401 / 403 sign out in api.js; a lost
      // connection carries no body), never only on a 422.
      const notOwner = !!failure && failure.status !== 0 && notOwnerRefusal(failure.body);
      if ((failure?.status === 404 || notOwner) && op.kind !== 'add' && ctx.alive()) {
        try {
          read = await api('GET', '/questions');
        } catch (err) {
          if (err?.isAuth) { qeBusy = null; return; }
          if (!(err instanceof ApiError)) console.error(err);
        }
        const left = read && records(read.data).find((x) => x.id === op.id);
        if (read && !left && !notOwner) {
          failure = null;
          gone = op.kind === 'save';
        } else if (readOnlyQuestion(left)) {
          failure = null;
          fixed = notOwner ? 'owner' : true;
        } else read = null;
      }
      if (!ctx.alive()) { qeBusy = null; return; }
      if (failure) {
        qeBusy = null;
        const refused = failure.status === 422 || notOwner;
        const couldnt = op.kind === 'add' ? T.qeCouldntAdd : op.kind === 'save' ? T.qeCouldntSave : T.qeCouldntDelete;
        const msg = refused ? qeRefusal(failure) : `${couldnt}${failure.status === 0 ? ` ${T.checkConnection}` : ''}`;
        const ae = document.activeElement;
        const had = !ae || ae === document.body || ae === sheet.dialog || (sheet.alive() && sheet.dialog.contains(ae));
        repaintQuestions();
        // Review C3 F4: closed meanwhile: kept for the next editor of this offer (perhaps the one open now).
        if (!sheet.alive()) {
          qeFailed = { offering: offering.id, op, msg, refused };
          return takeQuestionsFailure();
        }
        const now = op.kind === 'add' ? addErr : op.kind === 'save' && editing?.id === op.id ? editing.err
          : op.kind === 'delete' && confirming?.id === op.id ? confirming.err : null;
        if (!now) return;
        now.set(msg, refused ? null : () => send(op));
        if (!had) return;
        if (refused && op.kind === 'add') fieldErr(addErr, addInput, 'qe-add-hint', msg);
        else if (refused && op.kind === 'save') fieldErr(editing.err, editing.input, editing.hintId, msg);
        else if (refused) { now.p.tabIndex = -1; now.p.focus({ preventScroll: true }); }
        else now.retry.focus({ preventScroll: true });
        return;
      }
      const local = () => {
        if (op.kind === 'add') {
          if (!(created && Number.isInteger(created.id) && created.offering_id === offering.id && typeof created.text === 'string')) return T.qeAddedLater;
          questions = [...questions.filter((x) => x.id !== created.id), created];
        } else if (op.kind === 'save' && !gone) questions = questions.map((x) => (x.id === op.id ? { ...x, text: op.t } : x));
        else questions = questions.filter((x) => x.id !== op.id);
        return null;
      };
      const res = await reloadQuestions(local, read);
      qeBusy = null;
      if (!res) return;
      if (op.kind === 'add' && addInput.value.trim() === op.t) addInput.value = '';
      if (op.kind === 'save' && editing?.id === op.id) editing = null;
      if (op.kind === 'delete' && confirming?.id === op.id) confirming = null;
      const ae = document.activeElement;
      const had = !ae || ae === document.body || (sheet.alive() && sheet.dialog.contains(ae));
      repaintQuestions();
      // After Add: what the page now knows of the new question (the reply's record, else the same text in this offer);
      // one that came back inactive (a backend that dropped `active`) says it is paused, which is true.
      const added = op.kind === 'add' ? (Number.isInteger(created?.id) && questions.find((x) => x.id === created.id))
        || listOf().find((x) => questionKey(x.text) === questionKey(op.t)) || null : null;
      // Build 55-52: when it will be asked (its time of day and days; else the chosen time of day), else "tonight".
      const chosenPhase = op.kind === 'add' ? (lookups.dayphases || []).find((p) => p.id === op.dayphaseId) ?? null : null;
      const when = op.kind === 'add' ? whenAsked(added ?? { dayphase: chosenPhase, wdays: [] }) : null;
      const addedWords = added && added.active !== true ? T.qeAddedIdle : when ? T.qeAddedWhen(when) : T.qeAdded;
      const words = res.note || (gone ? T.qeGone : fixed === 'owner' ? T.qeNotOwner : fixed ? (op.kind === 'save' ? T.qeCouldntSave : T.qeCouldntDelete)
        : op.kind === 'add' ? addedWords : op.kind === 'save' ? T.qeSaved : T.qeDeleted);
      // Review F-S7: closed meanwhile: the editor of this offer open now (perhaps opened again) gets the words.
      if (!sheet.alive()) return tellQuestions(offering.id, words);
      statusLine.textContent = words;
      if (!had) return;
      // §B.6: after Add the focus stays in the field; after Save on the row's Edit; after Delete on the next row's
      // Edit, else the one before, else the Add field. Decision 76: rows with no Edit (own: false) are passed by, and a
      // saved question that came back own: false sends the focus the same way.
      if (op.kind === 'add') return addInput.focus({ preventScroll: true });
      if (op.kind === 'save' && !gone && rowOf(op.id)?.querySelector('.qe-edit')) return focusIn(op.id, '.qe-edit');
      focusNear(order, op.id);
    }

    // Review C3 F4: a write of this offer that failed while no editor was open: its message where it would have been
    // shown, with its Try again (not for a 422), and the typed text back in its field.
    function takeFailure() {
      if (!sheet.alive() || !qeFailed || qeFailed.offering !== offering.id || qeBusy) return;
      const { op, msg, refused } = qeFailed;
      qeFailed = null;
      let line = null, input = null, hintId = null;
      // Decision 76: a question that reads own: false since then gets no form back (its failure is dropped, as a gone
      // one's).
      if (op.kind === 'add') {
        if (!addInput.value.trim()) addInput.value = op.t;
        [line, input, hintId] = [addErr, addInput, 'qe-add-hint'];
      } else if (op.kind === 'save' && questions.some((x) => x.id === op.id) && !readOnly(op.id)) {
        startEdit(op.id);
        editing.input.value = op.t;
        [line, input, hintId] = [editing.err, editing.input, editing.hintId];
      } else if (op.kind === 'delete' && questions.some((x) => x.id === op.id) && !readOnly(op.id)) {
        startDelete(op.id);
        line = confirming.err;
      }
      if (!line) return;
      line.set(msg, refused ? null : () => send(op));
      if (input) {
        input.setAttribute('aria-describedby', [line.p.id, hintId].filter(Boolean).join(' '));
        input.focus({ preventScroll: true });
      }
    }
    takeQuestionsFailure = () => takeFailure();
    tellQuestions = (offeringId, words) => { if (sheet.alive() && offeringId === offering.id) statusLine.textContent = words; };

    // Build 55-39 P4 (function "own", board OwnQuestions): while any listed row is read-only, one sentence follows the
    // intro (paint() shows or hides it); "Add a question" stays active at the bottom whatever the rows are.
    replace(sheet.body,
      h('p', { class: 'sheet-note qe-intro' }, T.qeIntro(text(offering.title))),
      othersLine, waitLine, listBox, addForm, statusLine);
    lookupsSync = fillSelects;
    fillSelects();
    loadLookups();
    paint();
    // §B.6: an empty list: straight into the Add field (else the focus stays on the dialog, as in every sheet).
    if (!listOf().length) addInput.focus({ preventScroll: true });
    takeFailure();
  };

  // ---- ТЗ v5 D: "Who else gets named". For the question on screen and the assistants drawn, the latest answers of
  // the period (up to 14 each, newest first): their details, from memory (the popup and the PDF keep them there) or
  // one GET /analytics_data/<id>.json at a time, strictly in turn, in the order of GET /llms. Cancel or Esc stop the
  // queue and keep the dialog (the table is built from what was read); Close and leaving the screen stop it too.
  const RIVALS_PER_LLM = 14;
  const RIVALS_ROWS = 15;
  const openRivals = ({ base, rows, days, now }, opener) => {
    if (!ctx.alive()) return;
    const { place, question } = base;
    const parts = rows.filter((r) => r.pts.length).map((r) => ({ llm: r.llm, who: nameOf(r.llm), pts: r.pts, take: r.pts.slice(-RIVALS_PER_LLM).reverse() }));
    // An answer's state: 'ok' (its detail in memory), 'loading', 'failed', 'stopped' (not loaded).
    const items = parts.flatMap((part) => part.take.map((p) => ({ p, part, state: mem.details.has(p.id) ? 'ok' : 'loading', err: null })));
    const n = items.length;
    let run = 0;
    let busy = false;
    let expanded = null; // { btn, tr } of the business whose answers are listed
    const collapse = (refocus) => {
      if (!expanded) return false;
      const { btn, tr } = expanded;
      expanded = null;
      tr.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
      if (refocus) btn.focus({ preventScroll: true });
      return true;
    };
    const stop = () => {
      if (!busy) return false;
      run += 1;
      busy = false;
      for (const it of items) if (it.state === 'loading') it.state = 'stopped';
      progress();
      render();
      return true;
    };
    // The answers the table is built from: the plan while loading, then what could be read (review M4: one scope only,
    // so "From 8 of 10 ChatGPT answers" when two failed, and no second "Based on" line).
    const scope = h('span', { class: 'rivals-scope' });
    const showScope = (read = null) => {
      scope.textContent = T.rivalsFrom(andList(parts.map((part) => T.rivalsPart(part.take.length, part.pts.length, part.who,
        read ? read.filter((it) => it.part === part).length : part.take.length))), T.inLast(days));
    };
    showScope();
    const sheet = sheetDialog({
      cls: 'rivals-dialog', titleId: 'rivals-title', title: T.whoElse, opener, fallback: '.who-else',
      context: h('p', { class: 'sheet-context' }, h('span', { class: 'q' }, text(question.text)), ' · ', scope),
      // Esc: the popup on top closes itself first; then the open list of answers, then the loading, then the dialog.
      escape: () => collapse(true) || stop(), onClose: () => { run += 1; busy = false; },
    });
    const area = h('div', { class: 'rivals-area' });
    // Owner's decision (2) of 5 Nov 2026: "Suggested from AI answers" is no longer here (the card under step 1).
    replace(sheet.body, area);
    const cancel = h('button', { type: 'button', class: 'link sheet-cancel', onclick: () => stop() }, T.cancel);
    const barButton = (label, onclick) => h('button', { type: 'button', class: 'button button-secondary button-inline', onclick }, label);
    function progress() {
      const ok = items.filter((it) => it.state === 'ok').length;
      const failed = items.filter((it) => it.state === 'failed');
      const stopped = items.filter((it) => it.state === 'stopped');
      if (busy) return sheet.setBar(T.rivalsLoading(Math.min(ok + failed.length + 1, n), n), [cancel]);
      if (stopped.length) return sheet.setBar(T.rivalsLoaded(ok, n), [barButton(T.loadRest, () => load([...stopped, ...failed]))], { focus: true });
      if (failed.length) {
        // Each time is one unbroken piece, so the line breaks only after a "; " (as the PDF's).
        const whens = failed.slice().sort((a, b) => Date.parse(a.p.created_at) - Date.parse(b.p.created_at) || a.p.id - b.p.id)
          .map((it) => fmtWhen(it.p.created_at));
        const words = T.rivalsFailed(failed.length, n, whens.join('; '));
        const at = words.indexOf(whens.join('; '));
        return sheet.setBar([words.slice(0, at), whens.map((w, k) => [k ? '; ' : '', h('span', { class: 'sheet-when' }, w)]),
          words.slice(at + whens.join('; ').length), failed.some((it) => it.err?.status === 0) ? ` ${T.checkConnection}` : ''],
        [barButton(T.tryAgain, () => load(failed))], { focus: true });
      }
      sheet.setBar('', []);
    }
    async function load(which) {
      const myRun = ++run;
      const live = () => ctx.alive() && sheet.alive() && myRun === run;
      for (const it of which) { it.state = 'loading'; it.err = null; }
      busy = true;
      progress();
      await queue(which.map((it) => async () => {
        try {
          await memDetail(mem, it.p.id);
          if (!live()) return;
          it.state = 'ok';
        } catch (err) {
          if (err?.isAuth) { run += 1; return; }
          if (!(err instanceof ApiError)) console.error(err);
          if (!live()) return;
          it.state = 'failed';
          it.err = err;
        }
        progress();
      }), { limit: 1, live });
      if (myRun !== run) return;
      busy = false;
      progress();
      render();
    }
    // "In 4 of 5 answers", "Usually 1st", "Best 1st": the words around the value show on a phone only (.ph).
    const around = (words, core) => {
      const at = words.indexOf(core);
      return [h('span', { class: 'ph' }, words.slice(0, at)), core, h('span', { class: 'ph' }, words.slice(at + core.length))];
    };
    // ---- ТЗ v6 §4.3: "What AI says about you", from the details read above only.
    const extraSection = (id, title, ...content) => h('section', { class: 'rivals-extra', 'aria-labelledby': id },
      h('h3', { id, class: 'rivals-extra-title' }, title), content);
    const quiet = (words) => h('p', { class: 'notice rivals-extra-notice' }, words);
    function aboutSection(row) {
      const name = text(place.title).trim();
      const groups = row ? aboutQuotes(row) : [];
      const head = (...content) => extraSection('rivals-about-title', T.aboutTitle, content);
      if (!row || !row.x) return head(quiet(T.aboutNone(name)));
      if (!groups.length) return head(quiet(T.aboutNoQuotes(name, row.x, row.n)));
      const many = parts.length > 1;
      // An answer that said it: the same popup as a date in the table opens, its detail from memory.
      const answerBtn = (hit) => {
        const part = parts.find((x) => x.llm.id === hit.llm) || parts[0];
        const when = fmtWhen(hit.p.created_at);
        return h('button', {
          type: 'button', class: 'link about-answer', 'aria-label': T.aboutAnswerLabel(part.who, when),
          onclick: () => openAnswer(hit.p, { ...base, llm: part.llm }, part.pts, activeLlms, mem, { days, now, llms }),
        }, T.aboutAnswer(many ? part.who : '', when));
      };
      const said = (hits) => {
        const line = h('p', { class: 'about-said' }, T.aboutSaidIn(hits.length));
        hits.slice(0, 4).forEach((hit, i) => line.append(...(i ? [' · '] : []), answerBtn(hit)));
        const rest = hits.slice(4);
        if (rest.length) {
          // "4 more" opens the rest in its place and goes; the focus on the first of them.
          const more = h('button', {
            type: 'button', class: 'link about-answer about-more',
            onclick: () => {
              const btns = rest.map(answerBtn);
              more.replaceWith(...btns.flatMap((b, i) => (i ? [' · ', b] : [b])));
              btns[0].focus({ preventScroll: true });
            },
          }, T.aboutMore(rest.length));
          line.append(' · ', more);
        }
        return line;
      };
      return head(h('p', { class: 'sheet-note about-intro' }, T.aboutIntro),
        groups.map((g) => h('div', { class: 'about-group' }, h('blockquote', { class: 'about-quote' }, quoteNodes(g.text)), said(g.hits))));
    }

    function render() {
      expanded = null;
      const read = items.filter((it) => it.state === 'ok');
      const answers = read.map((it) => ({ p: it.p, r: mem.details.get(it.p.id), llm: it.part.llm.id }));
      const { rows: list, hidden: hiddenSites } = rivalRows(answers, place, question);
      // L-2g: the websites and apps left out of the list, one quiet line under it.
      const hiddenNote = hiddenSites ? h('p', { class: 'sheet-note rivals-hidden' }, T.hiddenSites(hiddenSites)) : null;
      showScope(read);
      if (!read.length) return replace(area);
      if (!list.some((r) => r.x > 0)) return replace(area, h('p', { class: 'notice rivals-none' }, T.rivalsNone), hiddenNote);
      const many = parts.length > 1;
      // Review UX7: no business ranked in more than half of the answers: the "Usually" column goes, a line says why.
      const usualCol = list.some((r) => r.usual != null);
      const cols = T.rivalsCols.map((c, i) => [c, ['rival-business', 'rival-named', 'rival-usual', 'rival-best'][i]]).filter(([, cls]) => usualCol || cls !== 'rival-usual');
      const trs = [];
      list.forEach((row, i) => {
        const id = `rival-${i}`;
        const hidden = i >= RIVALS_ROWS && !row.ours;
        let tr = null;
        let answers = null;
        const nameBtn = row.x ? h('button', {
          type: 'button', class: 'rival-name', 'aria-expanded': 'false', 'aria-controls': `${id}-answers`,
          onclick: () => {
            const was = expanded?.tr === answers;
            collapse(false);
            if (was) return;
            answers.hidden = false;
            nameBtn.setAttribute('aria-expanded', 'true');
            expanded = { btn: nameBtn, tr: answers };
          },
        }, row.title) : h('span', { class: 'rival-name-text' }, row.title);
        const usual = row.usual != null ? ord(row.usual) : null;
        const best = row.best != null ? ord(row.best) : null;
        tr = h('tr', { class: `rival-row${row.ours ? ' is-ours' : ''}`, 'data-key': row.key, hidden },
          h('th', { scope: 'row', class: 'rival-business' }, nameBtn,
            row.ours ? [h('span', { class: 'sr-only' }, ' — '), h('span', { class: 'tag' }, T.yourHotel)] : null,
            row.x ? mapLink(row.title, row.map || row.postcode) : null,
            row.alsoWritten?.length ? h('span', { class: 'also-written' }, T.alsoWritten(row.alsoWritten)) : null),
          h('td', { class: 'rival-named' }, around(T.rivalsPhone(row.x, row.n), T.rivalsOf(row.x, row.n)),
            many ? h('span', { class: 'rival-by' }, parts.filter((part) => row.byLlm.has(part.llm.id))
              .map((part) => T.rivalsByLlm(part.who, row.byLlm.get(part.llm.id).x, row.byLlm.get(part.llm.id).n)).join(' · ')) : null),
          usualCol ? h('td', { class: usual ? 'rival-usual' : 'rival-usual is-empty' }, usual ? around(T.statsUsually(usual), usual) : T.dash) : null,
          h('td', { class: best || row.x ? 'rival-best' : 'rival-best is-empty' }, best ? around(T.statsBest(best), best) : row.x ? T.rivalsNoPlace : T.dash));
        // Review L5: the answers under one heading per assistant ("ChatGPT · 10", with two or more), each a date and a
        // place only.
        const list1 = (part, hits, labelId) => h('ul', { class: 'rival-answer-list', 'aria-labelledby': labelId }, hits.map((hit) => h('li', null, h('button', {
          type: 'button', class: 'rival-answer',
          onclick: () => openAnswer(hit.p, { ...base, llm: part.llm }, part.pts, activeLlms, mem, { days, now, llms }),
        }, T.rivalsAnswer(fmtWhen(hit.p.created_at), hit.pos != null ? ord(hit.pos) : T.rivalsAnswerNoPlace)))));
        const groups = parts.map((part) => ({ part, hits: row.hits.filter((hit) => hit.llm === part.llm.id) })).filter((g) => g.hits.length);
        answers = h('tr', { id: `${id}-answers`, class: 'rival-answers', hidden: true },
          h('td', { colspan: String(cols.length) },
            h('p', { id: `${id}-answers-title`, class: 'rival-answers-title' }, T.rivalsAnswers),
            many ? groups.map((g, k) => h('div', { class: 'rival-answer-group' },
              h('p', { id: `${id}-answers-${k}`, class: 'rival-group-title' }, T.rivalsGroup(g.part.who, g.hits.length)),
              list1(g.part, g.hits, `${id}-answers-title ${id}-answers-${k}`)))
              : list1(parts[0], row.hits, `${id}-answers-title`)));
        // The owner's row below the first 15: shown as the 16th, after a "⋯" (the rows between it stay hidden).
        if (row.ours && i > RIVALS_ROWS) trs.push(h('tr', { class: 'rival-gap', 'aria-hidden': 'true' }, h('td', { colspan: String(cols.length) }, '⋯')));
        trs.push(tr, answers);
      });
      // Named by the dialog's title (no caption repeating it).
      const table = h('table', { class: 'rivals', 'aria-labelledby': 'rivals-title' },
        h('thead', null, h('tr', null, cols.map(([c, cls]) => h('th', { scope: 'col', class: cls }, c)))),
        h('tbody', null, trs));
      const more = list.length > RIVALS_ROWS ? h('button', {
        type: 'button', class: 'link rivals-all',
        onclick: () => {
          for (const tr of table.querySelectorAll('tr.rival-row[hidden]')) tr.hidden = false;
          table.querySelector('tr.rival-gap')?.remove();
          const first = table.querySelectorAll('tr.rival-row')[RIVALS_ROWS];
          const target = first?.querySelector('.rival-name') || sheet.dialog;
          more.remove();
          target.focus({ preventScroll: true });
        },
      }, T.rivalsShowAll(list.length)) : null;
      replace(area, table, more, hiddenNote, h('p', { class: 'sheet-note' }, usualCol ? T.rivalsUsualNote : T.rivalsUsualNone),
        aboutSection(list.find((r) => r.ours)));
    }
    const todo = items.filter((it) => it.state === 'loading');
    if (todo.length) load(todo); else render();
  };

  // Re-lay the chart out when its box changes width (phone rotation, window resize).
  let redraw = () => {};
  let lastWidth = 0;
  const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const w = Math.round(chart.clientWidth);
    if (w && Math.abs(w - lastWidth) > 8) { lastWidth = w; redraw(); }
  }) : null;
  resizeObserver?.observe(chart);
  ctx.onCleanup(() => resizeObserver?.disconnect());

  ctx.onCleanup(() => {
    const d = document.querySelector('dialog.answer-dialog');
    d?.cleanupPrint?.();
    d?.close();
    // ТЗ v5 C/D: leaving the screen closes the sheets too, which stops their queues.
    for (const sheet of document.querySelectorAll('dialog.sheet-dialog')) sheet.close();
  });
  const wantedLlms = params.has('llm') ? params.get('llm').split(',').filter((v) => v.trim() !== '').map(Number) : null;
  show({ place: wanted('place'), offering: wanted('offering'), question: wanted('question'), llm: wantedLlms });
  settleFocus(); // after the first render only: show() and loadChart() never move the focus to the h1
}

// ТЗ v5 C/D: a sheet over the analytics page, built like the answer popup: a native modal <dialog> (the page under it
// is inert), the focus on the dialog itself, a full-screen sheet under 600px. On top, sticky: the head (title and
// Close), the context line and the progress line (role=status; empty and flat while idle). Under it the body.
// `escape()` takes an Esc first (true: it did something and the dialog stays); `onClose()` runs once it is closed;
// the focus then goes back to `opener` (or `fallback`, when the opener was redrawn), unless `refocus()` says no.
// A click on the backdrop closes it, a drag that merely ends there doesn't. `actions` (build 55-39 P3, the reading
// windows): a list of nodes for the head, left of Close, in a box of their own (returned as `actions`, so a block can
// add its own later); without it Close stands alone.
function sheetDialog({ cls, titleId, title, context = null, opener = null, fallback = null, escape = () => false, onClose = () => {}, refocus = () => true, actions = null }) {
  const close = h('button', { type: 'button', class: 'link dialog-close', onclick: () => dialog.close() }, h('span', { class: 'dialog-close-word' }, T.close), h('span', { class: 'dialog-close-x', 'aria-hidden': 'true' }));
  const actionBox = Array.isArray(actions) ? h('div', { class: 'dialog-actions' }, ...actions, close) : null;
  const head = h('div', { class: 'dialog-head' }, h('h2', { id: titleId }, title), actionBox ?? close);
  const barText = h('p', { class: 'sheet-progress-text', role: 'status' });
  const barActions = h('div', { class: 'sheet-progress-actions' });
  const bar = h('div', { class: 'sheet-progress is-idle' }, barText, barActions);
  const body = h('div', { class: 'sheet-body' });
  const dialog = h('dialog', { class: `sheet-dialog ${cls}`, 'aria-labelledby': titleId },
    h('div', { class: 'sheet-top' }, head, context, bar), body);
  // The progress line: its words, and its buttons (the same elements are kept, so a focused Cancel stays focused).
  // `focus`: a new button (Try again, Load the rest) takes the focus when it was on the line or on the dialog.
  const setBar = (words, buttons = [], { focus = false } = {}) => {
    const ae = document.activeElement;
    const had = !ae || ae === document.body || ae === dialog || bar.contains(ae);
    replace(barText, words);
    const same = buttons.length === barActions.children.length && buttons.every((b, i) => barActions.children[i] === b);
    if (!same) replace(barActions, buttons);
    bar.classList.toggle('is-idle', !buttons.length && !barText.textContent);
    if (!dialog.open) return;
    if (focus && had && buttons.length) buttons[0].focus({ preventScroll: true });
    else if (ae && !ae.isConnected) dialog.focus({ preventScroll: true });
  };
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => { pressedOutside = e.target === dialog; });
  dialog.addEventListener('click', (e) => { if (e.target === dialog && pressedOutside) dialog.close(); });
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && escape()) { e.preventDefault(); e.stopPropagation(); }
  });
  dialog.addEventListener('cancel', (e) => { if (escape()) e.preventDefault(); });
  dialog.addEventListener('close', () => {
    onClose();
    const lost = !document.activeElement || document.activeElement === document.body || dialog.contains(document.activeElement);
    dialog.remove();
    if (!lost || !refocus()) return;
    const to = opener?.isConnected ? opener : fallback ? document.querySelector(fallback) : null;
    to?.focus({ preventScroll: true });
  });
  document.body.append(dialog);
  dialog.showModal();
  dialog.tabIndex = -1;
  dialog.focus({ preventScroll: true });
  return { dialog, body, setBar, actions: actionBox, context, alive: () => dialog.isConnected && dialog.open };
}

// Owner's decision 77 (11 Nov 2026): the wide reading dialog of an Insights block that holds a long AI text ("Summary of
// AI answers", decision 79; "Why am I not in AI answers?", decision 81): a sheetDialog (modal, Close and Esc, the
// focus back on `opener`, a full-screen sheet under 600px) that is wider and of a fixed height from 600px (styles.css:
// tables have room, and the frame does not jump when a text arrives). Its head is the block's title (h2: an AI text's
// own headings come under it, mdView's headBase 3); its context line names the business, the offer and the question
// chosen in step 2 ("WOLK · cheesecake · “Where …?”", the quotes drawn by CSS as in the other sheets; the question with
// its lang from langOf). Opening it sends nothing; the block draws into `body` (and may use setBar).
// Build 55-39 P3 (the design spec accepted on 13 Nov 2026, owner's question 5): the reading-window family. From 840 × 600
// the same 95% frame as the answer popup (95vw × 95dvh, styles.css), its body a centred grid (a 220px rail, a 40px gap, a
// reading column of at most 680px) that scrolls on its own under the head and the context; under that one column, the
// rail a row over it. The block adds its own head actions (`actions`, left of Close: "Copy text"), lines under the
// context line and its band (`context`, the box .reading-context) and fills `body` with readingGrid's rail and column.
// Fix round B of 55-39 (the spec's principle "Sticky regions set scroll-padding-top…", WCAG 2.4.11): under 840 × 600
// only the head sticks; its height (it may wrap) is kept in --head-h, through the CSSOM as the popup's --top-h, and is
// the sheet's scroll-padding-top there (styles.css), so a control reached by Tab never hides under it.
// Build 55-41: the windows of "This offer" pass no question (null): the context line names the business and the offer.
// Build 55-41, step 3 (c:737; judgement call 55-41): a geo question's "Asked from Trafalgar Square" on a quiet line of
// its own under the context line (why and summary; the question of step 2, as GET /questions sent it).
function readingDialog({ key, title, place, offering, question, opener, fallback, escape, onClose, refocus }) {
  const geo = question ? askedFromText(questionPoint(question)) : '';
  const sheet = sheetDialog({
    cls: `reading-dialog reading-${key}`, titleId: `reading-${key}-title`, title, opener, fallback, escape, onClose, refocus, actions: [],
    context: h('div', { class: 'reading-context' }, h('p', { class: 'sheet-context' }, dotted([text(place.title), text(offering.title)]),
      question ? [' · ', h('span', { class: 'q', lang: langOf(question.text) }, text(question.text))] : null),
    geo ? h('p', { class: 'sheet-context-geo' }, geo) : null),
  });
  const head = sheet.dialog.querySelector('.dialog-head');
  const setHeadH = () => sheet.dialog.style.setProperty('--head-h', `${Math.round(head.offsetHeight)}px`);
  const headSize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => setHeadH()) : null;
  headSize?.observe(head);
  sheet.dialog.addEventListener('close', () => headSize?.disconnect());
  setHeadH();
  return sheet;
}

// Build 55-39 P3: the parts the reading windows share. `readingGrid()`: the body's rail and column. `readingBand()`: the
// band under the context box, the whole width (tint; its status line and its alert line stay in the page when empty, so
// they are heard when they speak, and the band takes no room then). `copyPair(cls, onPress)`: "Copy text" twice — in the head (from
// 600px) and in the rail's row (a phone: the head has no room) —, one shown at a time by CSS, the label kept on both.
// `placeKeep(el, parent, before)`: moves a control into `parent` keeping the focus on it. `dotLine(el, parts)`: a label's
// parts with middle dots between them, hidden from screen readers, which read the label with commas instead.
function readingGrid(sheet) {
  const rail = h('div', { class: 'reading-rail' });
  const col = h('div', { class: 'reading-col' });
  sheet.body.append(h('div', { class: 'reading-grid' }, rail, col));
  return { rail, col };
}
// 55-63 (owner): "How this works" at the top of a reading window's column — what it is for, three steps, what to know.
// Open until the window has a reply, then folded (unless the owner opened or closed it himself). Sends nothing.
function howBlock({ lead, steps, note }) {
  let touched = false;
  const el = h('details', { class: 'reading-how', open: true },
    h('summary', { class: 'reading-how-title', onclick: () => { touched = true; } }, T.readingHowTitle),
    h('p', { class: 'reading-how-lead' }, lead),
    h('ol', { class: 'reading-how-steps', role: 'list' }, steps.map((step, i) => h('li', null,
      h('span', { class: 'reading-how-n', 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')), h('span', null, step)))),
    note ? h('p', { class: 'reading-how-note' }, note) : null);
  return { el, settle: (has) => { if (!touched && el.open === has) el.open = !has; } };
}
function readingBand(sheet, ...parts) {
  const band = h('div', { class: 'reading-band is-idle' }, ...parts);
  sheet.context.after(band);
  const sync = () => band.classList.toggle('is-idle', ![...band.children].some((el) => !el.hidden && el.textContent));
  return { band, sync };
}
function copyPair(cls, onPress) {
  const make = (where) => {
    const label = h('span', { class: 'copy-label' }, T.summaryCopy);
    return { label, button: h('button', { type: 'button', class: `link copy-btn reading-copy reading-copy-${where} ${cls}`, 'data-label': T.summaryCopy, hidden: true, onclick: onPress }, label) };
  };
  const head = make('head');
  const row = make('row');
  return {
    head: head.button, row: row.button,
    show: (on) => { head.button.hidden = !on; row.button.hidden = !on; },
    say: (words) => { head.label.textContent = words; row.label.textContent = words; },
  };
}
function placeKeep(el, parent, before = null) {
  if (el.parentNode === parent && (before ? el.nextSibling === before : !before)) return;
  const had = document.activeElement === el;
  parent.insertBefore(el, before);
  if (had) el.focus({ preventScroll: true });
}
function dotLine(el, parts) {
  const list = parts.filter(Boolean);
  const name = list.map((p) => (typeof p === 'string' ? p : p.textContent)).join(', ');
  if (el.getAttribute('aria-label') === name && el.textContent === list.map((p) => (typeof p === 'string' ? p : p.textContent)).join(' · ')) return;
  el.setAttribute('aria-label', name);
  replace(el, list.flatMap((p, i) => (i ? [h('span', { class: 'reading-dot', 'aria-hidden': 'true' }, ' · '), p] : [p])));
}

// Owner's decisions 80 and 81 (11 Nov 2026): the page's AI calls (why_because; since build 55-37 P8 also decision 80's
// continue_chat) go one at a time for the whole page, and their answers stay in memory until the page is reloaded
// (never in storage; a screen left and opened again finds them). `busy`: the call on its way ({ kind, questionId }; a
// follow-up's also { root, target, message, popup, stopped }), null when none; `why`: question id → its why replies
// received on this page and the outcome of its calls (whyOf; build 55-39 P3: the replies are kept, owner's question 6);
// `views`: the paint functions of the blocks on screen (the follow-up blocks of the popup and the menu's marks too), run
// whenever any of it, or the follow-ups' memory (`chats`, which holds the question's GET /responses), changes.
const ai = { busy: null, why: new Map(), views: new Set() };
const aiChanged = () => { for (const paint of ai.views) paint(); };
// A question's why memory: `got` the replies received here ({ id, response_text, at: the browser's clock at the press },
// in the order they came); `failed` the latest call failed; `failure` / `shown` the failures so far and those a dialog
// has shown (each is shown, and alerted, by one dialog only: review of P9, 12 Nov 2026); `ready` a reply came while no
// dialog of the question was open (the item reads "· ready" until one is); `open` the dialogs of the question open now.
const whyOf = (qid) => {
  if (!ai.why.has(qid)) ai.why.set(qid, { got: [], failed: false, failure: 0, shown: 0, ready: false, open: 0 });
  return ai.why.get(qid);
};
// The why item's mark (design spec, function "why"): " · asking…" while the question's call is on its way, " · ready"
// once its reply came while no dialog of the question was open (until one is opened), else none.
const whyMark = (qid) => (ai.busy?.kind === 'why' && ai.busy.questionId === qid ? T.whyAskingMark : ai.why.get(qid)?.ready ? T.whyReadyMark : '');

// Owner's decision 81, revised on the evening of 11 Nov 2026 (backend 94: the product owner's prompt asks roughly "why
// am I not in the results"); contract c:253, c:304-306; reshaped in build 55-39 P3 by the design spec the owner accepted
// on 13 Nov 2026 (function "why", boards Why and Phone; owner's questions 5, 6 and 15) and contract 1.5.1's category
// (owner's decisions of 13 Nov 2026). The block of "Why am I not in AI answers?" in its reading window, for `question`:
// the one the dialog names (a snapshot), so a reply is only ever drawn under its own question, whatever is chosen in
// step 2 meanwhile. `chart`: the chart line (what step 4 showed when the dialog opened; null: none), `intro`: the line
// before asking (its variant), `offersHref` / `onCreate`: "Edit what you offer" (the offers screen) and "Create a
// question" (the dialog closes, the questions editor opens).
// - The earlier replies come from the question's GET /responses rows with category "why_because" (whyReplies), so the
//   latest stored one shows after a reload with no AI call: the list is P1's (readChats: once per question per page),
//   read on this press when the page has never read it (as the popup: after a failure only the popup's Try again reads
//   it again); a failed read leaves the replies of this page and "Ask AI why". Fix round A of 55-39: while the read is
//   on its way the column is drawn as "nothing asked" (the intro and "Ask AI why", the spec's only state for an opened
//   dialog), never held empty: the whole unpaginated list can be slow, and a read that hangs would leave the window
//   with no button. An Ask pressed meanwhile and stored replies that land later merge (whyReplies), and the column
//   turns into "Reply n · newest" + "Ask again"; a stored reply that lands takes no focus.
// - Before any reply: the intro and the primary "Ask AI why". After one: the rail holds "Ask again" (outlined) and the
//   note; the column the newest reply under "Reply n · <time> · newest" (its created_at, or "today, 14:22 (this
//   session)"; "newest" from two replies), drawn with mdView (its # as h4 under that h3), then the footer and the two
//   links, then "Earlier replies (n)", closed, the earlier ones newest on top. "Copy text" (the head; the rail's row on
//   a phone) copies the newest reply.
// - "Ask AI why" / "Ask again" sends ONE POST /responses/why_because {"question_id": id} (askWhy; flat, backend 87);
//   while any AI call of the page is on its way it is aria-disabled (the focus stays) and the band says so, with no
//   time promised; the reply before it stays until the new one comes, then folds under "Earlier replies". A reply takes
//   the focus from Ask or the dialog, never from where the person has moved on to (there the band says it has come).
//   Any failure (answeredReply's rule): the owner's words (T.aiFailed) in the band as an alert, the replies kept; 401 /
//   403 and a redirect sign out (api.js). A dialog closed while its call is on its way lets it finish: the reply, or
//   the failure, is there when the dialog opens again (the item reads "· ready" meanwhile). Returns sheetDialog's hooks.
// Second fix of round C of 55-39: the earlier replies drawn per timer turn once "Earlier replies" is opened (whyBlock).
const EARLIER_STEP = 8;
function whyBlock(sheet, question, { chart = null, intro = '', offersHref = null, onCreate = null } = {}) {
  const qid = question.id;
  const st = whyOf(qid);
  st.open += 1;
  st.ready = false; // opened: seen
  const skip = st.shown; // failures shown by an earlier dialog
  const list = chatList(qid);
  // Fix round A of 55-39: only an id the contract's path can carry (as the popup and askWhy: never "/api/v2null").
  if (isIdNo(qid) && !list.rows && !list.reading && !list.checkedAt) readChats(qid).catch(() => {});
  const say = (el, words) => { if (el.textContent !== words) el.textContent = words; };

  // The head's "Copy text", the chart line, the band.
  const status = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const copy = copyPair('why-copy', () => copyNow());
  sheet.actions.prepend(copy.head);
  if (chart) sheet.context.append(h('p', { class: 'reading-chart' }, chart));
  const wait = h('p', { id: 'why-wait', class: 'why-wait', role: 'status' });
  const error = h('p', { id: 'why-error', class: 'why-error', role: 'alert' });
  const band = readingBand(sheet, wait, error);

  // The rail ("Ask again", "Copy text" on a phone, the note) and the column (the intro and Ask before a reply; the
  // newest reply, the footer and links, the earlier replies after).
  const { rail, col } = readingGrid(sheet);
  const ask = h('button', {
    type: 'button', class: 'button why-ask', 'aria-describedby': 'why-wait why-error', onclick: () => askWhy(qid),
  }, T.whyAsk);
  const railRow = h('div', { class: 'reading-rail-row' }, copy.row);
  const note = h('p', { class: 'reading-note why-note', hidden: true }, T.whyNote);
  rail.append(railRow, note);
  const before = h('div', { class: 'why-before', hidden: true }, h('p', { class: 'why-intro' }, intro), ask);
  // The newest reply takes the focus when it comes (tabindex -1: never a Tab stop), so a screen reader reads it next.
  const label = h('h3', { class: 'reading-label why-reply-label' });
  const answer = h('div', { class: 'why-answer', tabindex: '-1' });
  const offerLink = offersHref ? navLink(offersHref, T.editOffer, 'link why-link') : null;
  const createLink = onCreate ? h('button', {
    type: 'button', class: 'link why-link why-create',
    onclick: () => { sheet.dialog.close(); onCreate(); },
  }, T.createQuestion) : null;
  const after = h('div', { class: 'why-after', hidden: true }, h('p', { class: 'why-footer' }, T.whyFooter),
    offerLink || createLink ? h('p', { class: 'why-links' }, offerLink,
      offerLink && createLink ? h('span', { class: 'why-links-dot', 'aria-hidden': 'true' }, ' · ') : null, createLink) : null);
  let open = false; // "Earlier replies" opened in this dialog
  const toggleWords = h('span', null);
  const toggleMark = h('span', { class: 'reading-earlier-mark', 'aria-hidden': 'true' }, '▸');
  const toggle = h('button', {
    type: 'button', class: 'reading-earlier-toggle why-earlier-toggle', 'aria-expanded': 'false', 'aria-controls': 'why-earlier', hidden: true,
    // Polish of 55-39 (album shot 33: on a phone the first earlier reply opened just under the screen, its heading at
    // 861px of 844, so the press showed nothing new): opened, the first earlier reply is brought into view, the nearest
    // way (nothing moves when it is in view already, as at 1440), with no animation under reduced motion; the focus
    // stays on the toggle.
    onclick: () => {
      open = !open;
      paint();
      const first = open && !earlier.hidden ? earlier.firstElementChild : null;
      if (!first) return;
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      first.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    },
  }, toggleWords, toggleMark);
  const earlier = h('div', { id: 'why-earlier', class: 'reading-earlier why-earlier', hidden: true });
  // Fix round C of 55-39: the question's list (GET /responses) could not be read, so the stored replies are unknown (not
  // none): a quiet line at the column's end with its own Try again (one read per press, as the popup's; held while it
  // runs), the connection line on a network error, said once in the block's status line. Asking stays possible.
  const retry = h('button', {
    type: 'button', class: 'link why-retry',
    onclick: () => { if (!list.reading && isIdNo(qid)) readChats(qid).catch(() => {}); },
  }, T.tryAgain);
  const listDetail = h('p', { class: 'why-list-detail', hidden: true }, T.checkConnection);
  const listBox = h('div', { class: 'why-list-failed', hidden: true }, h('p', { class: 'why-list-line' }, T.whyListFailed, ' ', retry), listDetail);
  col.append(before, answer, after, toggle, earlier, listBox);
  const how = howBlock({ lead: T.howWhyLead, steps: T.howWhySteps(!!chart), note: T.howWhyNote });
  col.prepend(how.el);
  sheet.body.append(status);
  // Comprehensive check of 55-41 (album shot 10 at 390): a reply's table cut at its box's edge gets the summary's fade
  // and "Scroll sideways →" (sideHints, build 55-39 P3); its ResizeObserver re-checks as earlier replies are drawn.
  const hints = sideHints(col);

  const whenOf = (r) => (typeof r.created_at === 'string' && fmtWhen(r.created_at)) || (r.at ? T.chatSessionTime(timeOf(new Date(r.at))) : '');
  // "Copy text" (as the summary's): the newest reply as mdPlain gives it; "Copied" for 2 s and "Text copied." read out;
  // with no clipboard, or a refusing one, the text in a selected read-only box over the reply.
  let shown = null; // the newest reply on screen
  let copyTimer = null;
  let copyFail = [];
  const resetCopy = () => {
    clearTimeout(copyTimer);
    copy.say(T.summaryCopy);
    for (const el of copyFail) el.remove();
    copyFail = [];
  };
  const copyNow = async () => {
    if (!shown) return;
    const at = shown;
    const words = mdPlain(at.response_text);
    let ok = false;
    try {
      if (typeof navigator.clipboard?.writeText === 'function') { await navigator.clipboard.writeText(words); ok = true; }
    } catch { ok = false; }
    if (!sheet.alive() || shown?.id !== at.id) return;
    resetCopy();
    if (ok) {
      copy.say(T.copied);
      status.textContent = '';
      status.textContent = T.whyCopied;
      copyTimer = setTimeout(() => copy.say(T.summaryCopy), 2000);
      return;
    }
    const fail = h('p', { id: 'why-copy-note', class: 'copy-note', role: 'status' }, T.copyFailText);
    const box = h('textarea', { class: 'copy-fallback', readonly: true, rows: 6, 'aria-labelledby': 'why-copy-note' }, words);
    answer.before(fail, box);
    copyFail = [fail, box];
    box.focus({ preventScroll: true });
    box.select();
  };

  const repliesMemo = memoBy();
  let waited = false; // this question's call was on its way at this dialog's last paint
  let told = false; // a reply came while the focus was elsewhere: the band says so until the next call
  let earlierKey = null;
  let earlierRun = 0; // the earlier replies' drawing under way (a newer one stops it)
  let listSaid = null; // the list's failure the status line has said
  const paint = () => {
    const mine = ai.busy?.kind === 'why' && ai.busy.questionId === qid;
    const replies = repliesMemo([list.rows, st.got.length], () => whyReplies(list.rows, qid, st.got)); // before the list's read: the replies of this page
    const newest = replies.at(-1) ?? null;
    if (ai.busy) ask.setAttribute('aria-disabled', 'true'); else ask.removeAttribute('aria-disabled');
    say(ask, newest ? T.whyAskAgain : T.whyAsk);
    ask.classList.toggle('button-secondary', !!newest);
    if (newest) placeKeep(ask, railRow, copy.row); else placeKeep(ask, before);
    before.hidden = !!newest;
    how.settle(!!newest);
    note.hidden = !newest;
    rail.classList.toggle('is-empty', !newest);
    copy.show(!!newest);
    after.hidden = !newest;
    const failed = !mine && st.failed && st.failure > skip;
    if (failed) st.shown = st.failure;
    say(error, failed ? T.aiFailed : '');
    const arrived = waited && !mine;
    waited = mine;
    if (ai.busy) told = false;
    if ((newest?.id ?? null) !== (shown?.id ?? null)) {
      resetCopy();
      const ae = document.activeElement;
      replace(answer, newest ? [label, mdView(mdBlocks(newest.response_text), { headBase: 4 })] : null);
      if (arrived && newest) {
        if (!ae || ae === document.body || ae === ask || ae === sheet.dialog || !ae.isConnected) answer.focus({ preventScroll: true });
        else told = true;
      }
    }
    shown = newest;
    if (newest) dotLine(label, [T.whyReply(replies.length), whenOf(newest), replies.length > 1 ? h('span', { class: 'reading-newest' }, T.whyNewest) : null]);
    // The earlier replies, newest on top (independent re-runs, not a conversation: no list numbering of their own). Fix
    // round C of 55-39: drawn once "Earlier replies" is opened (folded, nothing of them is seen or read): the stored
    // list grows every night, and 113 folded replies cost the opening ~50 ms of script and 9,000 nodes.
    // Second fix of round C: opened, the first EARLIER_STEP are drawn at once and the rest EARLIER_STEP a timer turn
    // after another, appended under them (nothing in view moves), so the press answers at once (113 replies drawn in one
    // go took ~70 ms of script and ~120 ms to the next frame); a newer list or a closed dialog stops the chain.
    const older = replies.slice(0, -1).map((r, i) => ({ r, n: i + 1 })).reverse();
    const key = older.map(({ r, n }) => `${r.id}:${n}:${whenOf(r)}`).join('|');
    if (open && key !== earlierKey) {
      earlierKey = key;
      const run = ++earlierRun;
      const item = ({ r, n }) => {
        const head = h('h3', { class: 'reading-label' });
        dotLine(head, [T.whyReply(n), whenOf(r)]);
        return h('section', { class: 'reading-earlier-item' }, head, mdView(mdBlocks(r.response_text), { headBase: 4 }));
      };
      replace(earlier, older.slice(0, EARLIER_STEP).map(item));
      const more = (from) => {
        if (run !== earlierRun || !sheet.alive() || from >= older.length) return;
        earlier.append(...older.slice(from, from + EARLIER_STEP).map(item));
        setTimeout(() => more(from + EARLIER_STEP), 0);
      };
      if (older.length > EARLIER_STEP) setTimeout(() => more(EARLIER_STEP), 0);
    }
    toggle.hidden = !older.length;
    say(toggleWords, T.whyEarlier(older.length));
    toggle.setAttribute('aria-expanded', String(open && older.length > 0));
    say(toggleMark, open ? '▾' : '▸');
    earlier.hidden = !open || !older.length;
    say(wait, mine ? T.whyWaiting : ai.busy ? T.aiWaitOther : told ? T.whyAnswered : '');
    band.sync();
    // The list's failure (a read that answered, or one signing out, says nothing); kept while its Try again runs.
    const failedRead = !list.rows && !!list.failed && !list.failed.isAuth;
    const retrying = !list.rows && !!list.reading && !listBox.hidden;
    if (failedRead && list.failed !== listSaid) {
      listSaid = list.failed;
      status.textContent = '';
      status.textContent = T.whyListFailed;
    }
    if (failedRead) listDetail.hidden = list.failed.status !== 0;
    if (retrying) retry.setAttribute('aria-disabled', 'true'); else retry.removeAttribute('aria-disabled');
    const hadRetry = document.activeElement === retry;
    listBox.hidden = !failedRead && !retrying;
    // Read at last: the focus on its Try again goes to Ask (the dialog's action), never to the page.
    if (hadRetry && listBox.hidden) ask.focus({ preventScroll: true });

    hints.sync();
  };
  ai.views.add(paint);
  aiChanged(); // this block's first paint; the item loses "· ready"
  return {
    onClose: () => {
      ai.views.delete(paint);
      st.open -= 1;
      clearTimeout(copyTimer);
      hints.stop();
    },
  };
}

// One why_because call for a question (whyBlock's Ask): nothing while another AI call of the page is on its way. The
// reply is kept with the browser's clock at the press (its time until a list read brings its created_at).
async function askWhy(questionId) {
  if (ai.busy || !Number.isSafeInteger(questionId) || questionId <= 0) return;
  const at = Date.now();
  ai.busy = { kind: 'why', questionId };
  aiChanged();
  let reply = null;
  try {
    const { data } = await api('POST', whyBecausePath(), { question_id: questionId });
    reply = answeredReply(data);
  } catch (err) {
    if (!(err instanceof ApiError)) console.error(err);
    if (err?.isAuth) { ai.busy = null; return; } // signed out (api.js): its screen has closed the dialog
  }
  const st = whyOf(questionId);
  if (reply) {
    if (!st.got.some((x) => x.id === reply.id)) st.got.push({ id: reply.id, response_text: reply.response_text, at });
    st.failed = false;
    if (!st.open) st.ready = true;
  } else {
    st.failed = true;
    st.failure += 1;
  }
  ai.busy = null;
  aiChanged();
}

// Build 55-41 (contract 1.6.0: c:254-255 the two buttons, c:308-315 their params and {:id, :response_text} replies,
// c:606-608 GET /responses?offering_id=, c:616-619 a row's offering_id, c:666-671 its category; judgement
// calls 55-41 under the owner's standing rule "build every function of the contract", modelled on the why block): the
// page memory of the two offer windows, per offering id, until the page is reloaded (never storage), as `ai.why` is per
// question. `list`: the offering's GET /responses?offering_id= ({ rows, reading, failed, checkedAt }, as chatList's;
// read once per offer per page and shared by both windows, readOfferList); `existing` / `weighted`: each button's
// replies received here and the outcome of its calls, as whyOf's ({ got: [{ id, response_text, at, llmId }], failed,
// failure, shown, ready, open }); the weighted one also `chosen` (the assistant chosen under "Assistant", kept for the
// offer) and `fresh` (the assistants whose reply came while another one, or no window, was shown: their chip reads
// " · ready" until it is chosen). Review of step 2: the weighted window's failures are per assistant, `failedBy`
// (assistant id → the number of its last failed call, until its next reply) and `shownBy` (assistant id → the last of
// them a window showed): a failure is that assistant's, shown while it is chosen, never above another one's column.
// Their calls are AI calls of the page (ai.busy { kind: 'existing' | 'weighted', offeringId, llmId }): one at a time
// with why_because and continue_chat (owner's decisions 80 and 81).
const offerAi = new Map();
const offerOf = (oid) => {
  if (!offerAi.has(oid)) {
    const calls = () => ({ got: [], failed: false, failure: 0, shown: 0, ready: false, open: 0 });
    offerAi.set(oid, { list: { rows: null, reading: null, failed: null, checkedAt: 0 }, existing: calls(),
      weighted: { ...calls(), chosen: null, fresh: new Set(), failedBy: new Map(), shownBy: new Map() } });
  }
  return offerAi.get(oid);
};
// An offer item's mark, as whyMark: " · asking…" while its call for the offer is on its way, " · ready" once its reply
// came while no window of that item was open (until one is), else none.
const offerMark = (kind, oid) => (ai.busy?.kind === kind && ai.busy.offeringId === oid ? T.whyAskingMark : offerAi.get(oid)?.[kind].ready ? T.whyReadyMark : '');

// One GET /responses?offering_id= for an offering (contract 2.0.0 c:721: "для получения списка ответов на запросы по
// existing_offering, weighted_offering"): on a window's first opening on the page and on its Try again; a read on its
// way is awaited, not sent again. The last read's rows are kept; a failure is kept until the next read starts.
function readOfferList(oid) {
  const list = offerOf(oid).list;
  if (list.reading) return list.reading;
  // Only an id the contract's path can carry (never "?offering_id=null"), and never with question_id (2.0.0 c:722).
  const path = offeringResponseListPath(oid);
  if (!path) return Promise.reject(new ApiError(0, null, ''));
  list.failed = null;
  list.reading = (async () => {
    try {
      const { data } = await api('GET', path);
      list.rows = responseRows(data);
    } catch (err) {
      if (!(err instanceof ApiError)) console.error(err);
      list.failed = err;
      throw err;
    } finally {
      list.reading = null;
      list.checkedAt = Date.now();
      aiChanged();
    }
  })();
  aiChanged();
  return list.reading;
}

// Build 55-41 (the sources above; judgement calls 55-41): the block of "How AI answers see this offer" (`kind`
// 'existing': POST /responses/existing_offering) or "How each AI sees this offer" ('weighted': POST
// /responses/weighted_offering, one assistant at a time) in its reading window, for `offering`: the one the window names
// (a snapshot), so a reply is only ever drawn under its own offer, whatever step 1 chooses meanwhile. The why window's
// look (.reading-offer, styles.css) and its grammar:
// - The earlier replies are the offering's GET /responses?offering_id= rows with category existing_offering /
//   weighted_offering (offerReplies), so they survive a reload with no AI call: the list is read once per offer per page
//   (readOfferList), on the first opening of either window. While it is on its way the column is "nothing asked" (the
//   intro and Ask), never an empty window; a failed read: "Couldn't load earlier replies." + Try again at the column's
//   end (as the why block's), asking stays possible.
// - existing: before any reply the intro and the primary "Ask AI"; after one the rail holds "Ask again" (outlined), the
//   column the newest reply under "Reply n · <time> · newest" (mdView, its # as h4), then "Earlier replies (n)",
//   folded, newest on top, drawn EARLIER_STEP a timer turn once opened. "Copy text" copies the newest.
// - weighted: the rail starts with "Assistant" (over "Ask … again" there: at 1440 the rail is the window's controls, on a
//   phone the row over the text), one radio chip per active assistant of GET /llms in its order (`llms`: { id, name };
//   the arrows move between them, as radios do); the default the first assistant chosen in step 3 (`first`), else the
//   first; the choice kept for the offer. Changing it sends nothing: the column shows that
//   assistant's replies only (rows whose llm_id is it, c:618), its Ask "Ask Claude" / "Ask Claude again", each
//   reply's head naming it. A chip reads " · asking…" while its call is on its way and " · ready" when its reply came
//   while another one was shown (until it is chosen). No active assistant: "No AI assistant is switched on." and no Ask.
//   Review of step 2 (judgement call 55-41): the column is the chosen assistant's in all things. A call for another
//   chip is "another AI answer" here (the band: "Waiting for another AI answer…"); its reply leaves the column as it is
//   and screen readers hear "Claude, ready to read" (the chip's own words) as it comes; a failure is its assistant's,
//   shown while that assistant is chosen (and kept for it until its next reply).
// - Ask sends ONE POST (askOffer). While any AI call of the page is on its way Ask is aria-disabled (the focus stays)
//   and the band says so; a reply takes the focus from Ask or the window only (elsewhere the band says it has come); any
//   failure is the owner's words (T.aiFailed) in the band as an alert, the replies kept; 401 / 403 sign out (api.js). A
//   window closed while its call is on its way lets it finish: the reply, or the failure, waits in page memory (the item
//   reads "· ready" meanwhile). Returns sheetDialog's hooks.
function offerBlock(sheet, kind, offering, { llms = [], first = null } = {}) {
  const oid = offering.id;
  const mem = offerOf(oid);
  const st = mem[kind];
  const list = mem.list;
  const weighted = kind === 'weighted';
  const category = weighted ? 'weighted_offering' : 'existing_offering';
  st.open += 1;
  st.ready = false; // opened: seen
  const skip = st.shown; // failures shown by an earlier window
  const skipBy = weighted ? new Map(st.shownBy) : null; // the same, per assistant (weighted)
  if (isIdNo(oid) && !list.rows && !list.reading && !list.checkedAt) readOfferList(oid).catch(() => {});
  // The assistant chosen before for this offer while it is still active, else step 3's first, else the first active.
  if (weighted && !llms.some((l) => l.id === st.chosen)) st.chosen = (llms.find((l) => l.id === first) ?? llms[0])?.id ?? null;
  const nameFor = (id) => llms.find((l) => l.id === id)?.name ?? '';
  const say = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  sheet.dialog.classList.add('reading-offer');

  // The head's "Copy text", the band.
  const status = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const copy = copyPair('offer-copy', () => copyNow());
  sheet.actions.prepend(copy.head);
  const wait = h('p', { id: 'offer-wait', class: 'offer-wait', role: 'status' });
  const error = h('p', { id: 'offer-error', class: 'offer-error', role: 'alert' });
  const band = readingBand(sheet, wait, error);

  // The rail (the chooser, "Ask again", "Copy text" on a phone) and the column (the intro and Ask before a reply; the
  // newest reply and the earlier ones after).
  const { rail, col } = readingGrid(sheet);
  const noLlm = weighted && !llms.length;
  const ask = h('button', {
    type: 'button', class: 'button offer-ask', 'aria-describedby': 'offer-wait offer-error',
    onclick: () => askOffer(kind, oid, weighted ? st.chosen : null),
  });
  const railRow = h('div', { class: 'reading-rail-row' }, copy.row);
  const before = h('div', { class: 'offer-before', hidden: true },
    h('p', { class: 'offer-intro' }, weighted ? T.offerWeightedIntro : T.offerExistingIntro),
    noLlm ? h('p', { class: 'offer-none' }, T.offerNoAssistant) : ask);
  let open = false; // "Earlier replies" opened in this window (folded again when another assistant is chosen)
  const chips = weighted ? llms.map((l) => {
    const mark = h('span', { class: 'offer-llm-mark' });
    const input = h('input', {
      type: 'radio', class: 'offer-llm-input', name: `offer-llm-${oid}`, value: String(l.id), checked: l.id === st.chosen,
      onchange: () => {
        if (!input.checked || st.chosen === l.id) return;
        st.chosen = l.id;
        open = false;
        paint();
      },
    });
    return { id: l.id, mark, label: h('label', { class: 'offer-llm' }, input, h('span', { class: 'offer-llm-name' }, l.name), mark) };
  }) : [];
  const chooser = chips.length ? h('fieldset', { class: 'offer-llms' }, h('legend', { class: 'offer-llms-legend' }, T.offerAssistant),
    h('div', { class: 'offer-llms-row' }, chips.map((c) => c.label))) : null;
  rail.append(...[chooser, railRow].filter(Boolean));
  // The newest reply takes the focus when it comes (tabindex -1: never a Tab stop), so a screen reader reads it next.
  const label = h('h3', { class: 'reading-label offer-reply-label' });
  const answer = h('div', { class: 'offer-answer', tabindex: '-1' });
  const toggleWords = h('span', null);
  const toggleMark = h('span', { class: 'reading-earlier-mark', 'aria-hidden': 'true' }, '▸');
  const toggle = h('button', {
    type: 'button', class: 'reading-earlier-toggle offer-earlier-toggle', 'aria-expanded': 'false', 'aria-controls': 'offer-earlier', hidden: true,
    // Opened, the first earlier reply is brought into view the nearest way (as the why block's), the focus kept.
    onclick: () => {
      open = !open;
      paint();
      const firstOne = open && !earlier.hidden ? earlier.firstElementChild : null;
      if (!firstOne) return;
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      firstOne.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    },
  }, toggleWords, toggleMark);
  const earlier = h('div', { id: 'offer-earlier', class: 'reading-earlier offer-earlier', hidden: true });
  // The offer's list could not be read: its stored replies are unknown (not none), as the why block's.
  const retry = h('button', {
    type: 'button', class: 'link offer-retry',
    onclick: () => { if (!list.reading && isIdNo(oid)) readOfferList(oid).catch(() => {}); },
  }, T.tryAgain);
  const listDetail = h('p', { class: 'offer-list-detail', hidden: true }, T.checkConnection);
  const listBox = h('div', { class: 'offer-list-failed', hidden: true }, h('p', { class: 'offer-list-line' }, T.whyListFailed, ' ', retry), listDetail);
  col.append(before, answer, toggle, earlier, listBox);
  const how = weighted
    ? howBlock({ lead: T.howWeightedLead(text(offering.title)), steps: T.howWeightedSteps, note: T.readingHowKept })
    : howBlock({ lead: T.howExistingLead(text(offering.title)), steps: T.howExistingSteps(text(offering.title)), note: `${T.readingHowKept} ${T.howExistingOther}` });
  col.prepend(how.el);
  sheet.body.append(status);
  // Comprehensive check of 55-41 (album shot 10 at 390): a reply's table cut at its box's edge gets the summary's fade
  // and "Scroll sideways →" (sideHints, build 55-39 P3); its ResizeObserver re-checks as earlier replies are drawn.
  const hints = sideHints(col);

  const whenOf = (r) => (typeof r.created_at === 'string' && fmtWhen(r.created_at)) || (r.at ? T.chatSessionTime(timeOf(new Date(r.at))) : '');
  // "Copy text" (as the why block's): the newest reply shown, as mdPlain gives it; "Copied" for 2 s and "Text copied."
  // read out; with no clipboard, or a refusing one, the text in a selected read-only box over the reply.
  let shown = null;
  let copyTimer = null;
  let copyFail = [];
  const resetCopy = () => {
    clearTimeout(copyTimer);
    copy.say(T.summaryCopy);
    for (const el of copyFail) el.remove();
    copyFail = [];
  };
  const copyNow = async () => {
    if (!shown) return;
    const at = shown;
    const words = mdPlain(at.response_text);
    let ok = false;
    try {
      if (typeof navigator.clipboard?.writeText === 'function') { await navigator.clipboard.writeText(words); ok = true; }
    } catch { ok = false; }
    if (!sheet.alive() || shown?.id !== at.id) return;
    resetCopy();
    if (ok) {
      copy.say(T.copied);
      status.textContent = '';
      status.textContent = T.whyCopied;
      copyTimer = setTimeout(() => copy.say(T.summaryCopy), 2000);
      return;
    }
    const fail = h('p', { id: 'offer-copy-note', class: 'copy-note', role: 'status' }, T.copyFailText);
    const box = h('textarea', { class: 'copy-fallback', readonly: true, rows: 6, 'aria-labelledby': 'offer-copy-note' }, words);
    answer.before(fail, box);
    copyFail = [fail, box];
    box.focus({ preventScroll: true });
    box.select();
  };

  const repliesMemo = memoBy();
  let waited = false; // this window's kind of call for the offer was on its way at its last paint
  let waitedFor = null; // the assistant that call was for (weighted)
  let told = false; // a reply came while the focus was elsewhere: the band says so until the next call
  let earlierKey = null;
  let earlierRun = 0;
  let listSaid = null;
  const paint = () => {
    const b = ai.busy;
    const mine = b?.kind === kind && b.offeringId === oid;
    const chosen = weighted ? st.chosen : null;
    // This column's call: in the weighted window only the chosen assistant's (review of step 2).
    const here = mine && (!weighted || b.llmId === chosen);
    // existing: every reply of the offer's button; weighted: the chosen assistant's only (none without an assistant).
    const replies = repliesMemo([list.rows, st.got.length, chosen],
      () => (weighted && chosen === null ? [] : offerReplies(list.rows, oid, category, st.got, chosen)));
    const newest = replies.at(-1) ?? null;
    const who = weighted ? nameFor(chosen) : '';
    if (b) ask.setAttribute('aria-disabled', 'true'); else ask.removeAttribute('aria-disabled');
    say(ask, weighted ? (newest ? T.offerWeightedAskAgain(who) : T.offerWeightedAsk(who)) : newest ? T.whyAskAgain : T.offerExistingAsk);
    ask.classList.toggle('button-secondary', !!newest);
    if (!noLlm) {
      if (newest) placeKeep(ask, railRow, copy.row); else placeKeep(ask, before);
    }
    before.hidden = !!newest;
    how.settle(!!newest);
    rail.classList.toggle('is-empty', !newest && !chooser);
    copy.show(!!newest);
    // A failure is shown by one window (as the why block's); weighted: the chosen assistant's only, counted as shown
    // once it was on screen, so a failure that came while another assistant was chosen waits for its own.
    const failNo = weighted ? (st.failedBy.get(chosen) ?? 0) : st.failed ? st.failure : 0;
    const failed = !here && failNo > (weighted ? (skipBy.get(chosen) ?? 0) : skip);
    if (failed) { if (weighted) st.shownBy.set(chosen, failNo); else st.shown = failNo; }
    say(error, failed ? T.aiFailed : '');
    const arrived = waited && !mine;
    const arrivedHere = arrived && (!weighted || waitedFor === chosen);
    // A reply for an assistant not chosen (it is in `fresh`: its chip reads " · ready"): read out, the column kept.
    if (arrived && !arrivedHere && st.fresh.has(waitedFor)) {
      status.textContent = '';
      status.textContent = `${nameFor(waitedFor)}${T.readyToReadSay}`;
    }
    waited = mine;
    waitedFor = mine ? b.llmId : null;
    if (b) told = false;
    // The chosen assistant's replies are on screen: its chip's " · ready" goes. Each chip's mark in markParts' grammar
    // (the dot and the word hidden from screen readers, which hear ", asking…" / ", ready to read").
    if (chosen !== null) st.fresh.delete(chosen);
    for (const c of chips) {
      const m = mine && b.llmId === c.id ? T.whyAskingMark : st.fresh.has(c.id) ? T.whyReadyMark : '';
      if (c.mark.dataset.mark === m) continue;
      c.mark.dataset.mark = m;
      const parts = markParts(m);
      replace(c.mark, parts ? [h('span', { class: parts.ready ? 'offer-llm-now is-ready' : 'offer-llm-now', 'aria-hidden': 'true' }, ` · ${parts.word}`),
        h('span', { class: 'sr-only' }, parts.say)] : null);
    }
    if ((newest?.id ?? null) !== (shown?.id ?? null)) {
      resetCopy();
      const ae = document.activeElement;
      replace(answer, newest ? [label, mdView(mdBlocks(newest.response_text), { headBase: 4 })] : null);
      if (arrivedHere && newest) {
        if (!ae || ae === document.body || ae === ask || ae === sheet.dialog || !ae.isConnected) answer.focus({ preventScroll: true });
        else told = true;
      }
    }
    shown = newest;
    if (newest) dotLine(label, [T.whyReply(replies.length), who, whenOf(newest), replies.length > 1 ? h('span', { class: 'reading-newest' }, T.whyNewest) : null]);
    // The earlier replies, newest on top, drawn once "Earlier replies" is opened: the first EARLIER_STEP at once, the
    // rest EARLIER_STEP a timer turn after another (as the why block's); a newer list or a closed window stops it.
    const older = replies.slice(0, -1).map((r, i) => ({ r, n: i + 1 })).reverse();
    const key = `${chosen}|${older.map(({ r, n }) => `${r.id}:${n}:${whenOf(r)}`).join('|')}`;
    if (open && key !== earlierKey) {
      earlierKey = key;
      const run = ++earlierRun;
      const item = ({ r, n }) => {
        const head = h('h3', { class: 'reading-label' });
        dotLine(head, [T.whyReply(n), who, whenOf(r)]);
        return h('section', { class: 'reading-earlier-item' }, head, mdView(mdBlocks(r.response_text), { headBase: 4 }));
      };
      replace(earlier, older.slice(0, EARLIER_STEP).map(item));
      const more = (from) => {
        if (run !== earlierRun || !sheet.alive() || from >= older.length) return;
        earlier.append(...older.slice(from, from + EARLIER_STEP).map(item));
        setTimeout(() => more(from + EARLIER_STEP), 0);
      };
      if (older.length > EARLIER_STEP) setTimeout(() => more(EARLIER_STEP), 0);
    }
    toggle.hidden = !older.length;
    say(toggleWords, T.whyEarlier(older.length));
    toggle.setAttribute('aria-expanded', String(open && older.length > 0));
    say(toggleMark, open ? '▾' : '▸');
    earlier.hidden = !open || !older.length;
    say(wait, here ? T.whyWaiting : b ? T.aiWaitOther : told ? T.whyAnswered : '');
    band.sync();
    // The list's failure (a read that answered, or one signing out, says nothing); kept while its Try again runs.
    const failedRead = !list.rows && !!list.failed && !list.failed.isAuth;
    const retrying = !list.rows && !!list.reading && !listBox.hidden;
    if (failedRead && list.failed !== listSaid) {
      listSaid = list.failed;
      status.textContent = '';
      status.textContent = T.whyListFailed;
    }
    if (failedRead) listDetail.hidden = list.failed.status !== 0;
    if (retrying) retry.setAttribute('aria-disabled', 'true'); else retry.removeAttribute('aria-disabled');
    const hadRetry = document.activeElement === retry;
    listBox.hidden = !failedRead && !retrying;
    // Read at last: the focus on its Try again goes to Ask (or the window, with no Ask), never to the page.
    if (hadRetry && listBox.hidden) (noLlm ? sheet.dialog : ask).focus({ preventScroll: true });

    hints.sync();
  };
  ai.views.add(paint);
  aiChanged(); // this block's first paint; the item loses "· ready"
  return {
    onClose: () => {
      ai.views.delete(paint);
      st.open -= 1;
      clearTimeout(copyTimer);
      hints.stop();
    },
  };
}

// One existing_offering or weighted_offering call (offerBlock's Ask): nothing while another AI call of the page is on
// its way, for an offering id that is not one, or (weighted) without an assistant id. The bodies are flat (backend 87)
// and carry the params of c:308-315 only. The reply ({:id, :response_text}, c:310 / c:315) is kept with the browser's
// clock at the press and the assistant asked (its time until a list read brings its created_at). Any failure, a lost
// connection (0, 502, 504) too, is the owner's words, as askWhy's: such a reply may have been stored, and the offer's
// list shows it when it is read again (Try again after a failed read, or a reload).
async function askOffer(kind, offeringId, llmId = null) {
  const weighted = kind === 'weighted';
  if (ai.busy || (!weighted && kind !== 'existing') || !isIdNo(offeringId) || (weighted && !isIdNo(llmId))) return;
  const at = Date.now();
  ai.busy = { kind, offeringId, llmId: weighted ? llmId : null };
  aiChanged();
  let reply = null;
  try {
    const { data } = weighted
      ? await api('POST', weightedOfferingPath(), { offering_id: offeringId, llm_id: llmId })
      : await api('POST', existingOfferingPath(), { offering_id: offeringId });
    reply = answeredReply(data);
  } catch (err) {
    if (!(err instanceof ApiError)) console.error(err);
    if (err?.isAuth) { ai.busy = null; return; } // signed out (api.js): its screen has closed the window
  }
  const st = offerOf(offeringId)[kind];
  if (reply) {
    if (!st.got.some((x) => x.id === reply.id)) st.got.push({ id: reply.id, response_text: reply.response_text, at, llmId: weighted ? llmId : null });
    st.failed = false;
    if (!st.open) st.ready = true;
    if (weighted) {
      st.fresh.add(llmId); // a window showing that assistant clears it at once (offerBlock's paint)
      st.failedBy.delete(llmId); // its own failure only (review of step 2)
    }
  } else {
    st.failed = true;
    st.failure += 1;
    if (weighted) st.failedBy.set(llmId, st.failure); // that assistant's (review of step 2)
  }
  ai.busy = null;
  aiChanged();
}

// Owner's decision 80 (11 Nov 2026; contract c:251-252, c:300-302, c:606-671; the backend's answers 87 and 92/93 of 11
// Nov 2026), reshaped by the design spec the owner accepted on 13 Nov 2026 (docs/design-1.5.0/result.json, function
// "chat"; owner's questions 0, 1, 2, 15) and the owner's decisions of 13 and 14 Nov 2026 (contract 1.5.1's category; the
// late reply): the follow-up chat on an answer of the popup. POST /responses/:id/continue_chat {"message": text} (flat,
// backend 87) is one of the page's synchronous AI calls (ai.busy, shared with the why block: one at a time for the
// whole page). The same assistant as the answer's replies and the whole chain goes to the model (backend 92); a reply
// the backend got is stored and a later GET /responses lists it, a call to the model that failed has to be sent again
// (backend 92/93). Page memory until reload (never storage):
// `lists`: question id → its GET /responses?question_id= ({ rows: responseRows of the last read, null before one
//   answered; reading: the read on its way, never two; failed: the last read's ApiError; checkedAt: when the last read
//   ended, answered or not, for the late-reply checks });
// `sent`: question id → the replies received here, as rows ({ id, base_response_id: the id the message was sent to,
//   created_at: null, request_text: the message as sent, response_text, at: the browser's clock at the press }: the
//   reply is only {id, response_text}, c:302, so its base and its request_text are what the page sent; assumed); a
//   reply found in a list read is kept as that row;
// `threads`: the opened answer's id → { qid; draft: the text in its field; failure: { kind: 'failed' (the owner's
//   words: "not answered") | 'lost' ("Stop waiting" pressed, no connection, a 502 or a 504: "stopped waiting", check
//   first) | 'notFound' (checked and not listed: "no reply yet", Send free), target, message, at: the press, endedAt:
//   when the call ended, checkErr: the last pressed check's ApiError, seen: a block has shown it }; checking: a pressed
//   check on its way }.
const chats = { lists: new Map(), sent: new Map(), threads: new Map() };
const chatList = (qid) => {
  if (!chats.lists.has(qid)) chats.lists.set(qid, { rows: null, reading: null, failed: null, checkedAt: 0 });
  return chats.lists.get(qid);
};
const chatSent = (qid) => {
  if (!chats.sent.has(qid)) chats.sent.set(qid, []);
  return chats.sent.get(qid);
};
const chatThread = (id, qid) => {
  if (!chats.threads.has(id)) chats.threads.set(id, { qid, draft: '', failure: null, checking: false });
  return chats.threads.get(id);
};
// Fix round C of 55-39 (the real GET /responses carries full texts and grows every night): what a paint derives from a
// question's list — the follow-up line and its other threads, the strip's counts, the why replies — is worked out once
// per list read and reply received, not on every repaint (aiChanged repaints every AI view of the page). `memoBy()`
// keeps the last value with its keys (compared by identity): a read's rows array is never changed in place (a read
// gives a new one), `sent` and `got` only grow (their length is the key).
const memoBy = () => {
  let keys = null;
  let value;
  return (now, make) => {
    if (!keys || keys.length !== now.length || keys.some((k, i) => k !== now[i])) { keys = now; value = make(); }
    return value;
  };
};
// No connection (status 0, an aborted request too) or a proxy / gateway that gave up (502, 504): the reply may have been
// stored (the spec's "Connection dropped (status 0, 502 or 504)"; any other non-2xx is the backend's AI error, backend
// 93: nothing stored, the owner's words).
const CHAT_LOST = new Set([0, 502, 504]);
// Owner's decision of 14 Nov 2026: a late reply is looked for every 2 minutes for up to 30 minutes after its call ended,
// while the answer popup is open.
const CHAT_EVERY_MS = 2 * 60 * 1000;
const CHAT_LIMIT_MS = 30 * 60 * 1000;
const CHAT_SLACK_MS = 30 * 1000;
const isIdNo = (n) => Number.isSafeInteger(n) && n > 0;
const lateTurn = (th) => th.failure?.kind === 'lost' || th.failure?.kind === 'notFound';

// One GET /responses?question_id= for a question (the popup's first opening for it, Try again, "Check for the reply",
// the late-reply checks); a read on its way is awaited, not sent again. The last read's rows are kept; a failure is
// kept until the next read starts. Each answered read settles the turns whose reply was lost (settleLate).
function readChats(qid) {
  const list = chatList(qid);
  if (list.reading) return list.reading;
  // Fix round A of 55-39: no request outside /api/v2/ (contract 2.0.0 c:15) for an id responseListPath can't carry.
  const path = responseListPath(qid);
  if (!path) return Promise.reject(new ApiError(0, null, ''));
  list.failed = null;
  list.reading = (async () => {
    try {
      const { data } = await api('GET', path);
      list.rows = responseRows(data);
      settleLate(qid);
    } catch (err) {
      if (!(err instanceof ApiError)) console.error(err);
      list.failed = err;
      throw err;
    } finally {
      list.reading = null;
      list.checkedAt = Date.now();
      aiChanged();
    }
  })();
  aiChanged();
  return list.reading;
}

// After a read of the question's list: a turn of the question whose reply was lost ("stopped waiting" or "no reply
// yet") takes its reply when the list has one (followUpReply: continues the id it was sent to, request_text the
// message as sent, category continue_chat or none); a listed reply with no text is the owner's words.
function settleLate(qid) {
  const rows = chatList(qid).rows;
  const sent = chatSent(qid);
  for (const th of chats.threads.values()) {
    const f = th.failure;
    if (th.qid !== qid || !lateTurn(th)) continue;
    const row = followUpReply(rows, f.target, f.message, new Set(sent.map((x) => x.id)));
    if (!row) continue;
    if (!isIdNo(row.id) || !row.response_text?.trim()) {
      th.failure = { ...f, kind: 'failed', checkErr: null, seen: false };
      continue;
    }
    sent.push(row);
    th.failure = null;
    if (th.draft.trim() === f.message) th.draft = '';
  }
}

// One continue_chat call (the composer's Send / ⌘↵): nothing while another AI call of the page is on its way, to an id
// that is not one (continueChatPath: the opened answer's or a reply's, both read from the user's own data) or with a
// blank message. The field empties at the press; the reply is kept also when nobody waits for it any more (the popup
// closed or another answer opened): it is drawn wherever its answer is open, now or later, never as an analytics point
// (backend 86). "Stop waiting" aborts the request (stopChat): the call ends as a lost one, and the page then looks for
// the reply in GET /responses. A reply without a usable id or text, or any other non-2xx: the owner's words, the text
// back in the field.
async function sendChat({ qid, root, target, message }) {
  const path = continueChatPath(target);
  if (ai.busy || !path || !isIdNo(qid) || typeof message !== 'string' || !message.trim()) return;
  const th = chatThread(root, qid);
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const at = Date.now();
  ai.busy = { kind: 'chat', questionId: qid, root, target, message, at, stopped: false, abort: () => ctrl?.abort() };
  th.failure = null;
  th.draft = '';
  aiChanged();
  let reply = null;
  let err = null;
  try {
    const { data } = await api('POST', path, { message }, { signal: ctrl?.signal });
    reply = answeredReply(data);
  } catch (e) {
    err = e;
    if (!(e instanceof ApiError)) console.error(e);
    if (e?.isAuth) { ai.busy = null; return; } // signed out (api.js): its screen has closed the popup
  }
  const stopped = !!ai.busy?.stopped;
  if (reply && isIdNo(reply.id)) {
    chatSent(qid).push({ id: reply.id, base_response_id: target, created_at: null, request_text: message, response_text: reply.response_text, at });
  } else {
    th.failure = { kind: stopped || (err && CHAT_LOST.has(err.status)) ? 'lost' : 'failed', target, message, at, endedAt: Date.now(), checkErr: null, seen: false };
    if (!th.draft.trim()) th.draft = message;
  }
  ai.busy = null;
  aiChanged();
}

// "Check for the reply" (after "Stop waiting" or a lost connection): one GET /responses (readChats, which settles the
// turn when the reply is listed); not listed, the turn says "no reply yet" and Send is free again, aimed at the newest
// stored turn of that read (so a late reply never makes a branch). A failed read keeps "Check for the reply", with its
// own line.
async function checkChat(qid, root) {
  const th = chatThread(root, qid);
  const f = th.failure;
  if (th.checking || f?.kind !== 'lost' || !isIdNo(qid)) return;
  th.checking = true;
  f.checkErr = null;
  aiChanged();
  let failed = null;
  try { await readChats(qid); } catch (err) { failed = err; }
  th.checking = false;
  if (failed?.isAuth) return;
  if (th.failure === f) {
    if (failed) f.checkErr = failed;
    else f.kind = 'notFound';
  }
  aiChanged();
}

// "Stop waiting": the request is aborted (the spec: "the request is aborted, shown only once the call has ended"); the
// call then ends as a lost one (sendChat) and the turn offers "Check for the reply".
function stopChat() {
  const b = ai.busy;
  if (b?.kind !== 'chat' || b.stopped) return;
  b.stopped = true;
  b.abort?.();
  aiChanged();
}

// The late-reply checks of one answer popup (owner's decision of 14 Nov 2026): while it is open, a turn of its question
// whose reply was lost (stopped, dropped, or checked and not found) is looked for in GET /responses every 2 minutes, up
// to 30 minutes after its call ended; never at the opening, never two reads less than 2 minutes apart (the next one
// 2 minutes after the latest of: the call's end, the last read of the list, the popup's opening). One setTimeout
// chain; `stop` ends it (the popup closed). A failed check says nothing (the next one 2 minutes later).
function lateWatch(qid, gone) {
  const openedAt = Date.now();
  let timer = null;
  let due = 0;
  const pending = () => [...chats.threads.values()].filter((th) => th.qid === qid && lateTurn(th) && Number.isFinite(th.failure.endedAt));
  const sync = () => {
    if (gone()) return stop();
    if (chatList(qid).reading) return; // its end (checkedAt) sets the next one
    const list = pending();
    const last = Math.max(openedAt, chatList(qid).checkedAt, ...list.map((th) => th.failure.endedAt));
    const next = last + CHAT_EVERY_MS;
    // Each check counts from the end of the read before it, so the 15th falls a little after the 30 minutes (the reads'
    // own time); half a minute of slack keeps it.
    if (!list.some((th) => next <= th.failure.endedAt + CHAT_LIMIT_MS + CHAT_SLACK_MS)) return stop();
    if (timer !== null && due === next) return;
    clearTimeout(timer);
    due = next;
    timer = setTimeout(() => {
      timer = null;
      if (gone()) return;
      readChats(qid).catch(() => {});
    }, Math.max(0, next - Date.now()));
  };
  const stop = () => { clearTimeout(timer); timer = null; due = 0; };
  return { sync, stop };
}

// The follow-up chat of answer `rootId` (the point open in the popup, `point`) of question `qid`, answered by `llm`
// (the tab: the original's assistant). Drawn into `box` (a section under the original's lines, outside .answer-full,
// so the mention's plates, Copy answer and the PDF stay on the original) and `composer` (the column's last child, so
// it can stay pinned at the column's bottom); `parts` are the popup's own places it fills: the column's title, the
// head links, the label over the original, the left column's kicker, the search field's name, the jump link under the
// verdict. One question (no follow-up) looks like the popup before, plus the composer; two or more read from the
// original down, numbered ("Follow-up 1 · 10 Nov, 11:16 · newest"), the original labelled and set apart by the ink
// rule; from two follow-ups the head line is the jump links. The list is read once per question when the popup first
// opens (readChats; Send is held until it has loaded); Send goes to the newest stored turn, or to the answer when there
// is none. Enter is a new line; ⌘+Enter / Ctrl+Enter sends (a fine pointer only; never during an IME composition).
// While it waits the navigation is free. Returns { drop, repaint, syncCurrent }.
function followUpBlock({ box, composer, parts, qid, rootId, point, llm, llms, dialog, say, held, pinned, phone, onThread }) {
  const th = chatThread(rootId, qid);
  const stale = th.failure?.kind === 'failed' && th.failure.seen ? th.failure : null; // the owner's words, shown before
  const who = productName(llm);
  const whoFull = llmLabel(llm);
  const fine = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;
  const mac = /Mac|iPhone|iPad/i.test(navigator.userAgentData?.platform || navigator.platform || '');
  const known = new Set(chatSent(qid).map((x) => x.id)); // the replies here when the block was drawn, then as painted
  const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const into = (el, block = 'start') => el.scrollIntoView({ block, behavior: reduce() ? 'auto' : 'smooth' });
  const put = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  const flag = (el, on) => (on ? el.setAttribute('aria-disabled', 'true') : el.removeAttribute('aria-disabled'));
  let newestLink = false; // a reply came while the focus was elsewhere: the note row offers the way to it
  let blank = false; // Send pressed on a blank field: "Type a question." until the next keystroke
  // A heading's parts with middle dots between them; the dots are hidden from screen readers, which read the heading's
  // name with commas instead.
  const dotted = (el, parts) => {
    const list = parts.filter(Boolean);
    const name = list.map((p) => (typeof p === 'string' ? p : p.textContent)).join(', ');
    if (el.getAttribute('aria-label') === name) return;
    el.setAttribute('aria-label', name);
    replace(el, list.flatMap((p, i) => (i ? [h('span', { class: 'chat-dot', 'aria-hidden': 'true' }, ' · '), p] : [p])));
  };
  const time = (words) => (words ? h('span', { class: 'chat-time' }, words) : null);
  const sessionTime = (at) => T.chatSessionTime(timeOf(new Date(at)));
  const turnTime = (row) => (typeof row.created_at === 'string' && fmtWhen(row.created_at)) || (row.at ? sessionTime(row.at) : '');
  // The assistant that replied: contract 1.5.1's llm_id when the row names one of GET /llms, else the original's
  // (backend 92: a follow-up is answered by the same assistant as the original).
  const replyWho = (row) => llmLabel((Number.isInteger(row.llm_id) && llms.find((l) => l.id === row.llm_id)) || llm);

  // The list's state under the original: loading, or the failure with Try again.
  const listNote = h('div', { class: 'chat-list-note' });
  // The thread: the ink rule, the section line, the other threads (branches), the turns.
  const sectionTitle = h('span', { class: 'chat-section-title' });
  const sectionLine = h('p', { class: 'chat-section-line', tabindex: '-1' }, sectionTitle, h('span', { class: 'chat-section-note' }, T.chatSectionNote));
  const branch = h('div', { class: 'chat-branched', hidden: true });
  const list = h('ol', { class: 'chat-thread', role: 'list' });
  const thread = h('div', { class: 'chat-section', hidden: true }, sectionLine, branch, list);
  replace(box, listNote, thread);

  // The turn on its way or without a reply: its heading, the question, its line and its button, the owner's words.
  const pendTitle = h('h4', { class: 'chat-turn-title', tabindex: '-1' });
  const pendAsked = h('p', { class: 'chat-asked' });
  // Fix round B of 55-39 (WCAG 4.1.3): the turn's line is the description of "Check for the reply", so a lost reply's
  // words ("Stopped waiting. The reply may still come.") are read with the button as the focus lands on it.
  const pendLine = h('span', { id: 'chat-pend-line', class: 'chat-turn-words' });
  const stop = h('button', { type: 'button', class: 'link chat-stop', onclick: () => stopChat() }, T.chatStop);
  const check = h('button', {
    type: 'button', class: 'button button-secondary button-inline chat-check', 'aria-describedby': 'chat-pend-line', onclick: () => checkChat(qid, rootId),
  }, T.chatCheck);
  const error = h('p', { class: 'chat-error', role: 'alert' });
  const pendLi = h('li', { class: 'chat-turn chat-pending' }, h('div', { class: 'chat-turn-head' }, pendTitle), pendAsked,
    h('p', { class: 'chat-turn-line' }, pendLine, stop), check, error);

  // The composer: its title (the field's label) and note, the field, Send.
  const label = h('label', { class: 'mentions-title chat-ask', for: 'chat-field' });
  const note = h('p', { id: 'chat-note', class: 'chat-note' });
  const newestBtn = h('button', { type: 'button', class: 'link chat-newest-link', onclick: () => toNewest() }, T.chatNewestLink);
  const autosize = () => {
    if (typeof CSS === 'undefined' || CSS.supports?.('field-sizing', 'content')) return;
    field.style.setProperty('--chat-field-h', 'auto');
    field.style.setProperty('--chat-field-h', `${field.scrollHeight + 2}px`);
  };
  const field = h('textarea', {
    id: 'chat-field', class: 'chat-field', rows: '1', placeholder: T.chatPlaceholder, 'aria-describedby': 'chat-note',
    oninput: () => { th.draft = field.value; blank = false; autosize(); paint(); },
    // Owner's question 2: Enter is a new line (the browser's own); ⌘+Enter or Ctrl+Enter sends, never during an IME
    // composition, never a held key; on touch only the button sends.
    onkeydown: (e) => {
      if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey || e.isComposing || e.keyCode === 229 || !fine) return;
      e.preventDefault();
      if (!e.repeat) submit();
    },
  });
  field.value = th.draft;
  const send = h('button', {
    type: 'submit', class: 'chat-send', 'aria-describedby': 'chat-note',
    'aria-keyshortcuts': fine ? (mac ? 'Meta+Enter' : 'Control+Enter') : null,
  }, T.chatSend, fine ? h('span', { class: 'chat-keys', 'aria-hidden': 'true' }, mac ? T.chatKeysMac : T.chatKeysOther) : null);
  const form = h('form', { class: 'chat-form', novalidate: true, onsubmit: (e) => { e.preventDefault(); submit(); } },
    h('div', { class: 'chat-form-head' }, label, note), h('div', { class: 'chat-form-row' }, field, send));
  replace(composer, form);

  // The line of follow-ups of this answer as the page knows it (the last GET /responses and the replies received
  // here), and the ids received here.
  const lineMemo = memoBy();
  const line = () => {
    const sent = chatSent(qid);
    const listed = chatList(qid).rows;
    return lineMemo([listed, sent.length, rootId], () => {
      const rows = [...(listed || []), ...sent];
      return { ...followUps(rows, rootId), others: otherThreads(rows, rootId), here: new Set(sent.map((x) => x.id)) };
    });
  };
  // Send: held until the list has loaded, while any AI call of the page is on its way, while a check runs, after a
  // lost reply until it is checked, and while the PDF is being prepared (the composer locks with the tabs).
  const canSend = () => !!chatList(qid).rows && !ai.busy && !th.checking && th.failure?.kind !== 'lost' && !held();
  const submit = () => {
    if (!canSend()) return;
    const message = field.value.trim();
    if (!message) { blank = true; say(T.chatTypeQuestion); paint(); return; }
    newestLink = false;
    sendChat({ qid, root: rootId, target: line().items.at(-1)?.id ?? rootId, message });
  };

  // The turns drawn: id → { li, title }, kept while the row stays on the line (a reader's place, the focus and the
  // search's marks stay put).
  const drawn = new Map();
  const turn = (row) => {
    const title = h('h4', { class: 'chat-turn-title', tabindex: '-1' });
    const has = !!row.response_text?.trim();
    const reply = h('div', { class: 'chat-reply', tabindex: '-1' }, has
      ? h('div', { class: 'answer-text' }, mdView(mdBlocks(row.response_text), { headBase: 5, lines: true }))
      : h('p', { class: 'muted' }, T.chatNoReply));
    // Build 55-39 P2 (owner's question 4; board ChatCase2): "Copy reply" on the right of the turn's heading, for a reply
    // with text; the popup's copy (one "Copied" at a time).
    const copy = has ? h('button', {
      type: 'button', class: 'link copy-btn chat-copy', 'data-label': T.copyReply, onclick: () => parts.copyReply(copy, row, reply),
    }, h('span', { class: 'copy-label' }, T.copyReply)) : null;
    const li = h('li', { class: 'chat-turn', 'data-id': row.id },
      h('div', { class: 'chat-turn-head' }, title, copy),
      h('p', { class: 'chat-asked', lang: langOf(text(row.request_text)) }, text(row.request_text)),
      h('p', { class: 'chat-by' }, T.chatReplyFrom(replyWho(row))),
      reply);
    return { li, title };
  };
  // Fix round A of 55-39 (the spec's state "Branches in old data"): the threads the line did not follow, one line each
  // under the section line, "This answer has another follow-up thread (1 question, 9 Nov). Show it" (the day of its
  // first question). "Show it" opens that thread there, read-only (no composer of its own: Send keeps going to the
  // newest stored turn of the line shown), its turns numbered as in their own conversation, with no "newest"; the
  // search runs again over it. Opened threads stay open while the block lives, until closed.
  // Polish of 55-39 (album shot 25: two "Follow-up 1" headings, and no way back): "Show it" is a disclosure — a button
  // with aria-expanded and aria-controls (its thread's list, kept in the page, empty and hidden while closed, so Find
  // never counts what is not shown); pressed again it reads "Hide it" and closes the thread. The focus stays on it
  // (the disclosure pattern; it keeps its element across repaints). The thread's turns keep their real labels (the
  // spec's experts: "with their real labels, never merged into one invented order"); the list is named by its line
  // ("This answer has another follow-up thread (…)."), and styles.css sets it apart as the board Summary sets apart an
  // earlier summary: the #CFCAC0 rule, its words in ink-2, a hairline before the line shown.
  const opened = new Set(); // the first ids of the threads opened here
  const otherDrawn = new Map(); // row id → { li, title }, for the turns of the other threads
  const otherBoxes = new Map(); // a thread's first id → { box, words, btn, ol }, kept while the block lives
  let othersSig = null;
  const dayFor = (row) => {
    const d = typeof row.created_at === 'string' ? new Date(row.created_at) : row.at ? new Date(row.at) : null;
    return d && !Number.isNaN(d.getTime()) ? dayOf(d, d.getFullYear() !== new Date().getFullYear()) : '';
  };
  const sameKids = (el, kids) => el.children.length === kids.length && kids.every((k, i) => el.children[i] === k);
  const drawOthers = (others) => {
    const sig = others.map((t) => `${t.from}:${t.items.map((x) => `${x.id}@${turnTime(x)}`).join(',')}:${opened.has(t.items[0].id) ? 1 : 0}`).join('|');
    branch.hidden = !others.length;
    if (sig === othersSig) return;
    othersSig = sig;
    const ae = document.activeElement;
    const had = branch.contains(ae) ? ae.closest('.chat-other')?.dataset.first ?? null : null;
    const boxes = others.map((t) => {
      const first = t.items[0];
      let b = otherBoxes.get(first.id);
      if (!b) {
        const words = h('span', { id: `chat-other-${first.id}` });
        const ol = h('ol', { id: `chat-other-turns-${first.id}`, class: 'chat-thread chat-other-thread', role: 'list', 'aria-labelledby': words.id, hidden: true });
        const btn = h('button', {
          type: 'button', class: 'link chat-show-other', 'aria-expanded': 'false', 'aria-controls': ol.id, 'aria-describedby': words.id,
          onclick: () => {
            if (opened.has(first.id)) opened.delete(first.id); else opened.add(first.id);
            paint();
            onThread();
          },
        });
        b = { box: h('div', { class: 'chat-other', 'data-first': String(first.id) }, h('p', { class: 'chat-other-line' }, words, ' ', btn), ol), words, btn, ol };
        otherBoxes.set(first.id, b);
      }
      const open = opened.has(first.id);
      put(b.words, T.chatOtherThread(t.items.length, dayFor(first)));
      put(b.btn, open ? T.chatHideIt : T.chatShowIt);
      b.btn.setAttribute('aria-expanded', String(open));
      const turns = open ? t.items.map((x, i) => {
        const d = otherDrawn.get(x.id) ?? otherDrawn.set(x.id, turn(x)).get(x.id);
        dotted(d.title, [T.chatTurn(t.from + i), time(turnTime(x))]);
        return d.li;
      }) : [];
      if (!sameKids(b.ol, turns)) replace(b.ol, turns);
      b.ol.hidden = !open;
      return b.box;
    });
    if (!sameKids(branch, boxes)) replace(branch, boxes);
    // The focus was in a thread's part that went away (a later list read redrew the lines, or its thread closed): its
    // thread's button, else the section line.
    if (had === null || document.activeElement === ae) return;
    const again = ae.isConnected && !ae.closest('[hidden]') ? ae : branch.querySelector(`.chat-other[data-first="${had}"] .chat-show-other`) ?? sectionLine;
    again.focus({ preventScroll: true });
  };
  const newestTitle = () => {
    const last = line().items.at(-1);
    return last ? drawn.get(last.id)?.title : null;
  };
  const toNewest = () => {
    const t = newestTitle();
    newestLink = false;
    paint();
    if (!t) return;
    t.focus({ preventScroll: true });
    into(t);
  };

  // The head: "Follow-up 1 ↓" with one follow-up; from two, the jump links (one per turn, the last stored one
  // "(newest)", from 4 "Follow-ups 1 2 3 4 (newest)"), the one in view in 600 with aria-current.
  const jumpTo = (el) => { if (!el) return; el.focus({ preventScroll: true }); into(el); };
  const firstLink = h('button', { type: 'button', class: 'link chat-head-link', onclick: () => jumpTo(drawn.get(line().items[0]?.id)?.title ?? pendTitle) }, T.chatJumpFirst);
  let nav = [];
  let navSig = '';
  const drawHead = (turns, items, pend) => {
    const sig = `${turns}:${items.length}:${pend ? 1 : 0}`;
    if (sig === navSig) return;
    const had = parts.headLinks.contains(document.activeElement) ? [...parts.headLinks.querySelectorAll('button')].indexOf(document.activeElement) : -1;
    navSig = sig;
    nav = [];
    if (turns === 1) replace(parts.headLinks, firstLink);
    else if (turns >= 2) {
      const targets = [{ el: parts.orig, words: T.chatNavOriginal }];
      items.forEach((x, i) => targets.push({ row: x, n: i + 1, newest: i === items.length - 1 }));
      if (pend) targets.push({ pend: true, n: items.length + 1, newest: false });
      const many = turns >= 4;
      const sep = () => h('span', { class: 'chat-dot', 'aria-hidden': 'true' }, ' · ');
      const kids = [];
      targets.forEach((t, i) => {
        const el = () => t.el ?? (t.pend ? pendTitle : drawn.get(t.row.id)?.title);
        const words = t.words ?? (many ? T.chatNavNumber(t.n, t.newest) : T.chatNavTurn(t.n, t.newest));
        const btn = h('button', {
          type: 'button', class: 'link chat-nav-link', 'aria-label': t.words ? null : many ? T.chatNavTurn(t.n, t.newest) : null,
          onclick: () => jumpTo(el()),
        }, words);
        nav.push({ el, btn });
        // Polish of 55-39 (album shot 16: on a phone the line wrapped as "Original answer · Follow-up 1 ·" / "Follow-up 2
        // (newest)"): each link is one unit with what goes before it — its middle dot, or "· Follow-ups" before the first
        // number, or the space before a later number — so a wrap moves them together and never leaves a dot at a line's
        // end (the words, and so the nav's text, are unchanged).
        if (!i) kids.push(btn);
        else if (i === 1 && many) kids.push(h('span', { class: 'chat-nav-item' }, sep(), h('span', { class: 'chat-nav-many', 'aria-hidden': 'true' }, T.chatNavMany), ' ', btn));
        else if (many) kids.push(h('span', { class: 'chat-nav-item chat-nav-num' }, ' ', btn));
        else kids.push(h('span', { class: 'chat-nav-item' }, sep(), btn));
      });
      replace(parts.headLinks, h('nav', { class: 'chat-nav', 'aria-label': T.chatNavLabel(turns) }, kids));
    } else replace(parts.headLinks);
    if (had >= 0) (parts.headLinks.querySelectorAll('button')[had] ?? parts.headLinks.querySelector('button'))?.focus({ preventScroll: true });
    syncCurrent();
  };
  // The jump link in view (the spec: "The section in view is in 600 ink with aria-current"): the last turn whose heading
  // has passed the sticky line; the last one once the line's end is in view. Polish of 55-39 (album shot 23, 1440 × 768:
  // "Ask another follow-up ↓" left Follow-up 2 whole on screen while the line still marked Follow-up 1): the end counts
  // as in view when the last turn's bottom is above the column's visible bottom (above the pinned composer), not only
  // when the column is scrolled to its very end — the composer in the flow and the column's own padding stay under the
  // last turn, so a column brought to the composer never reached its end. Only once the column has been scrolled (at
  // its top, a short line wholly in view keeps the original marked, as the popup opens on it). Read on the column's
  // (or the popup's) passive scroll, once a frame.
  function syncCurrent() {
    if (!nav.length) return;
    const line = parts.stickyBottom() + 24; // a heading brought under the sticky line sits 16px below it (scroll-margin)
    const sc = parts.scroller();
    let cur = 0;
    // A heading sitting at the reading line (a jump just brought it there: scroll-margin puts it 16px under the sticky
    // line) is the one being read, so the end rule below does not take the mark from it (check of the polish: pressing
    // "3" of 4, or "Follow-up 1" of 2 on a phone, marked the newest because the turns after it fit on screen).
    let atLine = -1;
    nav.forEach((it, i) => {
      const el = it.el();
      if (!el || !el.isConnected) return;
      const top = el.getBoundingClientRect().top;
      if (top <= line) { cur = i; if (top > line - 40) atLine = i; }
    });
    if (atLine < 0 && sc && sc.scrollHeight - sc.clientHeight > 1 && sc.scrollTop > 0) {
      const bottom = pinned() ? composer.getBoundingClientRect().top : sc.getBoundingClientRect().bottom;
      if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2 || list.getBoundingClientRect().bottom <= bottom + 1) cur = nav.length - 1;
    }
    nav.forEach((it, i) => {
      if (i === cur) it.btn.setAttribute('aria-current', 'true'); else it.btn.removeAttribute('aria-current');
    });
  }

  // The jump link under the verdict, only while the field is in the flow: to the composer ("Ask a follow-up ↓", "Ask
  // another follow-up ↓"), on a phone to the follow-ups once there are some ("2 follow-ups ↓").
  let jumpTurns = 0;
  const jumpBtn = h('button', {
    type: 'button', class: 'link chat-jump', onclick: () => {
      if (phone() && jumpTurns) return jumpTo(sectionLine);
      field.focus({ preventScroll: true });
      into(composer, 'end');
    },
  });
  replace(parts.jump, jumpBtn);
  dotted(parts.orig, [T.chatOriginal, time(fmtWhen(point.created_at)), T.chatOnChart]);

  let listKey = null;
  let lastKind = th.failure && th.failure !== stale ? th.failure.kind : null;
  // Fix round B of 55-39: the turn on its way or without a reply as last painted (its kind; undefined before the first
  // paint, so opening a popup on a turn already waiting or failed moves and says nothing), and whether a check ran.
  let shownPend;
  let shownChecking = false;
  let threadSig = null;
  const paint = () => {
    const ae = document.activeElement;
    const inMine = !!ae && (composer.contains(ae) || pendLi.contains(ae));
    const inBlock = inMine || (!!ae && (box.contains(ae) || parts.headLinks.contains(ae) || parts.jump.contains(ae)));
    const b = ai.busy;
    const mine = b?.kind === 'chat' && b.root === rootId;
    const f = th.failure && th.failure !== stale ? th.failure : null;
    if (f) f.seen = true;
    const store = chatList(qid);
    const loaded = !!store.rows;
    const view = line();
    const items = view.items;
    const pend = mine ? 'waiting' : f ? f.kind : null;
    const turns = items.length + (pend ? 1 : 0);

    // The list: "Looking for follow-ups…" while the first read runs; a failure with Try again (Send stays held, no
    // count is shown: unknown, not none).
    const key = loaded ? '' : store.reading ? 'loading' : store.failed && !store.failed.isAuth ? 'failed' : '';
    if (key !== listKey) {
      const had = listNote.contains(ae);
      listKey = key;
      replace(listNote, key === 'loading' ? h('p', { class: 'chat-list-line', role: 'status', tabindex: '-1' }, T.chatListLoading)
        : key === 'failed' ? h('div', { class: 'chat-list-failed', role: 'alert' },
          h('p', { class: 'chat-list-line' }, T.chatListFailed, ' ',
            h('button', { type: 'button', class: 'link chat-retry', onclick: () => readChats(qid).catch(() => {}) }, T.tryAgain)),
          store.failed.status === 0 ? h('p', { class: 'chat-list-detail' }, T.checkConnection) : null)
          : null);
      if (had) (listNote.querySelector('button, [tabindex]') ?? field).focus({ preventScroll: true });
    }

    // The turns: one li per stored follow-up, numbered, "newest" on the last one; then the turn on its way or left
    // without a reply.
    const lis = items.map((x, i) => {
      const d = drawn.get(x.id) ?? drawn.set(x.id, turn(x)).get(x.id);
      dotted(d.title, [T.chatTurn(i + 1), time(turnTime(x)), i === items.length - 1 ? h('span', { class: 'chat-newest' }, T.chatNewest) : null]);
      return d.li;
    }).concat(pend ? [pendLi] : []);
    if (pend) {
      const n = items.length + 1;
      const message = mine ? b.message : f.message;
      put(pendAsked, message);
      if (langOf(message)) pendAsked.setAttribute('lang', langOf(message)); else pendAsked.removeAttribute('lang');
      dotted(pendTitle, [T.chatTurn(n), pend === 'waiting' ? time(sessionTime(b.at)) : null,
        { waiting: T.chatWaitingTurn, failed: T.chatNotAnswered, lost: T.chatStoppedTurn, notFound: T.chatNoReplyTurn }[pend]]);
      const checkWords = f?.checkErr ? [T.chatCheckFailed, f.checkErr.status === 0 ? T.checkConnection : ''].filter(Boolean).join(' ') : T.chatStoppedLine;
      put(pendLine, pend === 'waiting' ? T.chatAsking(who) : pend === 'lost' ? (th.checking ? T.chatChecking : checkWords)
        : pend === 'notFound' ? T.chatNoReplyYet(who) : '');
      stop.hidden = pend !== 'waiting';
      flag(stop, !!b?.stopped);
      check.hidden = pend !== 'lost';
      flag(check, th.checking);
      put(error, pend === 'failed' ? T.aiFailed : '');
    }
    const same = lis.length >= list.children.length && [...list.children].every((li, i) => li === lis[i]);
    if (same) list.append(...lis.slice(list.children.length)); else replace(list, lis);
    thread.hidden = turns === 0;
    put(sectionTitle, `${T.chatSection} · ${turns}`);
    drawOthers(view.others);

    // The popup's places: the column's title, the head links, the label over the original, the kicker, the search's
    // name, the case classes (styles.css: the head line sticks alone from one follow-up; from two its title is for
    // screen readers only, the jump links in its place).
    put(parts.title, turns ? T.chatColTitle(turns) : T.fullAnswerTitle);
    parts.copyAnswer(turns > 0); // "Copy original answer" in case 2 (build 55-39 P2, owner's question 4)
    parts.col.classList.toggle('chat-thread-on', turns > 0);
    parts.col.classList.toggle('chat-many', turns >= 2);
    parts.orig.hidden = turns === 0;
    parts.kicker.hidden = turns === 0;
    parts.find.setAttribute('aria-label', turns ? T.findLabelThread : T.findLabel);
    drawHead(turns, items, pend);

    // The composer.
    put(label, turns ? T.chatAskAnother : T.chatAsk);
    const lost = pend === 'lost';
    field.readOnly = mine || lost || held();
    if (field.value !== th.draft) { field.value = th.draft; autosize(); }
    flag(send, !canSend() || !field.value.trim());
    const noteWords = mine ? T.chatWaitingNote(who) : b ? T.aiWaitOther : lost ? T.chatCheckFirst
      : !loaded && store.reading ? T.chatListChecking : blank && !field.value.trim() ? T.chatTypeQuestion
        : newestLink ? null : turns ? T.chatNoteThread(whoFull) : T.chatNote(whoFull);
    if (noteWords === null) { if (note.firstChild !== newestBtn) replace(note, newestBtn); } else put(note, noteWords);

    // A reply that came since the last paint (sent, found by a check or a late read): read out once. With the focus
    // in the composer (or on the turn's own buttons) the focus goes back to the emptied field and the column scrolls the
    // new heading under the sticky line; elsewhere nothing moves and the note row offers "Newest follow-up ↓".
    const fresh = items.filter((x) => view.here.has(x.id) && !known.has(x.id)).at(-1);
    for (const x of chatSent(qid)) known.add(x.id);
    if (fresh) {
      say(T.chatReplied(who));
      const now = document.activeElement;
      const gone = !now || now === document.body || now === dialog || !now.isConnected;
      if (inMine || (gone && inBlock)) {
        newestLink = false;
        if (note.firstChild === newestBtn) put(note, turns ? T.chatNoteThread(whoFull) : T.chatNote(whoFull));
        field.focus({ preventScroll: true });
        into(drawn.get(fresh.id).title);
      } else {
        newestLink = true;
        replace(note, newestBtn);
      }
    }
    // The focus, when its control went away: "Check for the reply" once the reply is lost (from the composer, Stop
    // waiting or nowhere), else the field.
    const now = document.activeElement;
    const lostFocus = !now || now === document.body || now === dialog || !now.isConnected || !!now.closest?.('[hidden]');
    if (!fresh && pend === 'lost' && lastKind !== 'lost' && (inMine || (lostFocus && inBlock))) check.focus({ preventScroll: true });
    else if (!fresh && lostFocus && inBlock && ae !== dialog && ae !== document.body) field.focus({ preventScroll: true });
    lastKind = pend === 'waiting' ? null : pend;
    // Fix round B of 55-39 (the spec's principle "Focus and scroll never jump": a column scrolls when the action started
    // from the control that still has the focus; WCAG 2.4.11): the turn on its way, or left without a reply, came or
    // changed (waiting → not answered / stopped waiting / no reply yet). With the focus in the composer or on the turn's
    // own buttons (or lost with them), its last line (Stop waiting, the owner's words, Check for the reply) is brought
    // into view: pinned, the turn itself, just above the composer (the column's scroll-padding-bottom); in the flow the
    // composer follows the turn, so the composer, the turn right above it. Nothing moves when it is in view already.
    const turned = shownPend !== undefined && !!pend && pend !== shownPend;
    if (turned && (inMine || (lostFocus && inBlock))) into(pinned() ? pendLi : composer, 'nearest');
    // Fix round B of 55-39 (WCAG 4.1.3; the spec's principle "One polite live region announces each arrival once"): the
    // turn's status lines in the popup's live region, once each: "Asking ChatGPT… This can take a while." as the
    // question goes (it also replaces an earlier "Type a question."), "No reply has come yet. …" after a check that found
    // nothing, "Checking for the reply…" as a check starts and "Couldn't check for the reply. …" when it failed. A lost
    // reply's line is read as Check's description; the owner's words are an alert of their own; "ChatGPT replied." is
    // said above.
    if (turned && pend === 'waiting') say(T.chatAsking(who));
    else if (turned && pend === 'notFound') say(T.chatNoReplyYet(who));
    if (shownPend !== undefined && th.checking && !shownChecking) say(T.chatChecking);
    else if (shownChecking && !th.checking && pend === 'lost' && f?.checkErr) say(pendLine.textContent);
    shownChecking = !!th.checking;
    shownPend = pend;

    // The jump link under the verdict (only while the field is in the flow; not before the list has loaded).
    // Second fix of round C of 55-39: on a phone it counts what the section it jumps to lists, the shown line (with a
    // turn on its way) and the turns of the other threads, as the strip's position and the dots' names (followUpCounts).
    jumpTurns = turns;
    parts.jump.hidden = pinned() || !loaded;
    const listed = view.others.reduce((n, other) => n + other.items.length, turns);
    put(jumpBtn, phone() && turns ? T.chatJumpCount(listed) : turns ? T.chatJumpAskAnother : T.chatJumpAsk);

    // The replies drawn changed: the search runs again over them.
    const sig = items.map((x) => x.id).join(',');
    if (threadSig !== null && sig !== threadSig) onThread();
    threadSig = sig;
  };
  ai.views.add(paint);
  autosize();
  paint();
  return { drop: () => ai.views.delete(paint), repaint: paint, syncCurrent };
}

// Owner's decision 79, as decided on 12 Nov 2026 (contract c:167-173, c:259-260, c:317-319, c:874-896; the backend's
// answer 95 of 11 Nov 2026, evening): a summary of the AI answers to a question. POST /summaries answers {id} at once
// and the AI writes the summary later (contract 2.0.0 c:377: "в нейронку идет асинхронно, потом надо опрашивать
// /api/v2/summaries?question_id=<5> и выбирать там по :id"); a summary not ready is absent from that list and
// a failed one never appears (answer 95), so the page recognises its own by the id its POST returned. A summary's
// POST is not one of the page's synchronous AI calls (ai.busy): it answers at once, and a wait of up to 30 minutes
// must not hold "Ask AI why". Page memory per question id until reload (never storage):
// `rows` the list as last read (summaryRows; null before the first read); `reading` a GET on its way (never two for one
// question); `readErr` / `checkErr` the last pressed read failed (the first read / "Check again"); `posting` the POST
// on its way; `pending` the summary asked for here that has not come yet ({ id, at: when the POST answered, checked:
// when the last read after it answered, late: 30 minutes went by without it }); `failure` / `shown` the failures so
// far and the last one a dialog has shown (each is shown, and alerted, by one dialog only, as the why block's);
// `arrived` the summaries asked for here that came; `ready` one came while no dialog of the question was open (the item
// reads "· ready" until one is); `open` the dialogs of the question open now. `views`: the paint functions of the
// blocks, the menu's items and the background checks on screen, run whenever any of it changes.
const SUMMARY_EVERY_MS = 2 * 60 * 1000;
const SUMMARY_LIMIT_MS = 30 * 60 * 1000;
const sums = { byQ: new Map(), views: new Set() };
const sumOf = (qid) => {
  if (!sums.byQ.has(qid)) {
    sums.byQ.set(qid, { rows: null, reading: false, readErr: null, checkErr: null, posting: false, pending: null, failure: 0, shown: 0, arrived: 0, ready: false, open: 0, started: null });
  }
  return sums.byQ.get(qid);
};
const sumsChanged = () => { for (const paint of sums.views) paint(); };
// The summary item's mark for a question (decision 79): " · writing…" while its POST is on its way or its summary is
// awaited (under 30 minutes), " · ready" once it came while no dialog was open, else none; build 55-39 P3 (the design
// spec, function "summary"): " · not ready yet" once it is late (30 minutes without it), until it comes or a new one is
// asked for.
const summaryMark = (qid) => {
  const s = sums.byQ.get(qid);
  return !s ? '' : s.posting || (s.pending && !s.pending.late) ? T.summaryWritingMark : s.ready ? T.summaryReadyMark
    : s.pending?.late ? T.summaryNotReadyMark : '';
};

// One GET /summaries?question_id= for a question (contract c:319, c:874; sent since owner's decision 75 / the
// backend's answer 85): `pressed` — the item opened with nothing in memory, Try again, Check again; else a background
// check (summaryWatch). Nothing while one is on its way. A 2xx list replaces the memory. The summary awaited is there
// once a row has its id (summaryById): with a text it has come, without one it is a failure (answer 95: a failed one
// never appears, so a listed row with no text has nothing to show). Not there 30 minutes after the POST: late ("Not
// ready yet" + "Check again"; a Check again that still finds nothing leaves it late, the 30 minutes do not start
// again). A failed background check says nothing (the next one comes 2 minutes later; the owner set no words for it);
// a failed pressed read is shown. 401 / 403 sign out (api.js).
async function readSummaries(qid, { pressed = false } = {}) {
  const path = summaryListPath(qid);
  const s = sumOf(qid);
  if (!path || s.reading) return;
  s.reading = true;
  if (pressed) { s.readErr = null; s.checkErr = null; }
  sumsChanged();
  let err = null;
  try {
    const { data } = await api('GET', path);
    s.rows = summaryRows(data, qid);
  } catch (x) {
    err = x;
    if (!(x instanceof ApiError)) console.error(x);
  }
  s.reading = false;
  if (err?.isAuth) return; // signed out (api.js): its screen has closed the dialog and stopped the checks
  if (err && pressed) {
    if (s.rows) s.checkErr = err;
    else s.readErr = err;
  }
  const p = s.pending;
  if (p) {
    p.checked = Date.now();
    const row = err ? null : summaryById(s.rows, qid, p.id);
    if (row) {
      s.pending = null;
      if (finishedSummary(row)) {
        s.arrived += 1;
        s.ready = !s.open;
      } else s.failure += 1;
    } else if (p.checked - p.at >= SUMMARY_LIMIT_MS) p.late = true;
  }
  sumsChanged();
}

// "Make a summary" / "Make a new summary" (decision 79: each press one AI call, locked while one is being written):
// ONE POST /summaries {"question_id": id} (flat, backend 87; the id of a question of the user's own GET
// /questions), nothing while that question's POST is on its way or its summary is awaited (under 30 minutes; once it
// is late a new one may be asked for, and the old id is no longer awaited). The reply's id (createdSummaryId) is
// remembered and the background checks look for it; a non-2xx, a network failure or a reply without an id shows the
// owner's words (T.aiFailed): with no id there is nothing to wait for. 401 / 403 sign out (api.js).
async function makeSummary(qid) {
  const s = sumOf(qid);
  if (s.posting || (s.pending && !s.pending.late) || !Number.isSafeInteger(qid) || qid <= 0) return;
  s.posting = true;
  s.started = Date.now(); // "Started 14:20" (the design spec): the browser's clock at the press
  s.checkErr = null;
  sumsChanged();
  let id = null;
  try {
    const { data } = await api('POST', summariesPath(), { question_id: qid });
    id = createdSummaryId(data);
  } catch (err) {
    if (!(err instanceof ApiError)) console.error(err);
    if (err?.isAuth) { s.posting = false; return; } // signed out (api.js)
  }
  s.posting = false;
  if (id) s.pending = { id, at: Date.now(), checked: null, late: false };
  else s.failure += 1;
  sumsChanged();
}

// The background checks of decision 79 (12 Nov 2026: "every 2 minutes in the background while it stays on that
// question, the dialog open or closed"), one chain per analytics screen, for the question chosen in step 2 (`follow`,
// with every drawing of step 4): a setTimeout chain (never setInterval), the next check 2 minutes after the POST or
// after the last read of that question answered, one GET each (readSummaries), never two on their way. They stop once
// the summary has come, when it is late (30 minutes), on a question, offer or business switch, and with the screen
// (ctx.onCleanup; a sign-out tears the screen down). Back on a question whose summary is still awaited and under 30
// minutes old, they go on (the next one 2 minutes after its last read, at once if that time has passed); awaited
// longer, it turns late with no check ("Not ready yet" + "Check again"). Nothing on hover, focus or visibility.
function summaryWatch(ctx) {
  let qid = null;
  let timer = null;
  const stop = () => { clearTimeout(timer); timer = null; };
  const sync = () => {
    const s = qid == null ? null : sums.byQ.get(qid);
    const p = s?.pending;
    if (!ctx.alive() || !p || p.late) return stop();
    if (timer || s.reading) return;
    const mine = qid;
    timer = setTimeout(() => {
      timer = null;
      if (ctx.alive() && qid === mine) readSummaries(mine);
    }, Math.max(0, (p.checked ?? p.at) + SUMMARY_EVERY_MS - Date.now()));
  };
  const follow = (id) => {
    if (id === qid) return;
    stop();
    qid = id;
    const p = id == null ? null : sums.byQ.get(id)?.pending;
    if (p && !p.late && Date.now() - p.at >= SUMMARY_LIMIT_MS) {
      p.late = true;
      sumsChanged();
    } else sync();
  };
  sums.views.add(sync);
  ctx.onCleanup(() => { stop(); sums.views.delete(sync); qid = null; });
  return { follow };
}

// Owner's decision 79 (12 Nov 2026): the block of "Summary of AI answers" in its reading dialog, for `question` (the
// one the dialog names, a snapshot). Opened with nothing in memory it reads the question's summaries (ONE GET; kept in
// page memory, so a dialog opened again draws from memory, and the background checks bring anything new): loading;
// couldn't load + Try again; none yet + "Make a summary"; the latest finished summary drawn with mdView, the time its
// answer was written (response.created_at, backend 95), "Copy text" (mdPlain, the popup's way: "Copied" for 2 s and
// "Summary copied." read out; with no clipboard, or a refusing one, the text in a selected read-only box) and "Make a new
// summary". from, to and the internal prompt (request_text) are never shown. While a summary asked for here is on its
// way Make is aria-disabled (the focus stays) and the summary before it stays; 30 minutes without it: "Not ready yet." +
// "Check again" (one GET per press), Make free again. A failed POST, or a summary that comes with no text: the owner's
// words (T.aiFailed), plain text, the summary before it kept. The new summary takes the old one's place; the focus
// stays where it is (in the old text, it goes to the new one's box).
// Build 55-39 P3 (the design spec accepted on 13 Nov 2026, function "summary", boards Summary and Phone; owner's
// questions 5, 7 and 15), the reading window:
// - the rail: "MADE" over the date (two columns only: one column shows "Made …" over the text), "Make a new summary"
//   (outlined: reading is cheap, making is costly), the provenance note, and "Earlier summaries (n)", closed — the
//   question's other finished summaries of the same GET (finishedSummaries, no request of their own), newest first,
//   each under "Made …" in the column after the latest (opened, the column brings them into view; the focus stays on
//   the toggle, which closes them again);
// - none yet: the line, its explanation and the primary "Make a summary" in the column (kept while one is written);
// - writing: the band "Writing a new summary… This can take a while. You can close this window; the menu will say when
//   it's ready." with "Started 14:20" (the browser's clock at the press); Make reads "Starting…" while its POST is on
//   its way; the summary before it readable under "Previous summary · Made …";
// - ready: the band clears, the new text takes the old one's place (the old one joins the earlier ones) and "The new
//   summary is ready." is read out (a polite status), the focus where it was;
// - 30 minutes: "Not ready yet." + "Check again" + "It may still come. If it doesn't, please email us at
//   hello@zeroeight.app." in the band, Make free; a failed Check again: its words in the band's alert line;
// - "Copy text" in the head (the rail's row on a phone); on a phone a table cut at the edge fades and says "Scroll
//   sideways →" (sideHints).
// Returns sheetDialog's hooks.
// Build 55-41, step 3 (contract 1.6.0: the nested response carries llm_id, c:890; judgement call 55-41): the
// dateline over the summary names the assistant that wrote it, "Made 10 Nov 2026, 10:55 (GMT) · by ChatGPT", when that
// id is an assistant of GET /llms (`llms`, the page's list, active or not; summaryLlm), named as step 3 names it
// (`nameOf`); else nothing is added. The earlier summaries keep the date alone. Review of step 3: at two columns the
// dateline is hidden (the rail's "MADE" stands for it, styles.css), so "MADE" carries the same " · by ChatGPT" after the
// date ("10 Nov 2026, 10:55 (GMT) · by ChatGPT"), or no one could see or hear who wrote it on a desktop.
function summaryBlock(sheet, question, { llms = [], nameOf = productName } = {}) {
  const qid = question.id;
  const byLine = (response) => {
    const llm = summaryLlm(response, llms);
    return llm ? T.summaryBy(nameOf(llm)) : '';
  };
  const s = sumOf(qid);
  s.open += 1;
  s.ready = false; // decision 79: "· ready" until the dialog is opened
  let skip = s.shown; // failures up to this one were shown by an earlier dialog (or before this dialog's last press)
  let heard = s.arrived; // summaries that came before this dialog (or its last paint)
  const locked = () => s.posting || Boolean(s.pending && !s.pending.late);
  const say = (el, words) => { if (el.textContent !== words) el.textContent = words; };
  const status = h('p', { class: 'sr-only', 'aria-live': 'polite' });
  const copy = copyPair('sum-copy', () => copyNow());
  sheet.actions.prepend(copy.head);

  // The band: its status line, "Started 14:20", Check again and its note, the alert line.
  const wait = h('p', { id: 'sum-wait', class: 'sum-wait', role: 'status' });
  const started = h('span', { class: 'sum-started', hidden: true });
  const again = h('button', {
    type: 'button', class: 'button button-secondary button-inline sum-again', 'aria-describedby': 'sum-wait sum-error', hidden: true,
    onclick: () => { if (!s.reading) readSummaries(qid, { pressed: true }); },
  }, T.summaryCheckAgain);
  const lateNote = h('p', { class: 'sum-late-note', hidden: true }, T.summaryNotReadyMore);
  const error = h('p', { id: 'sum-error', class: 'sum-error', role: 'alert' });
  const band = readingBand(sheet, wait, started, again, lateNote, error);

  // The rail and the column.
  const { rail, col } = readingGrid(sheet);
  const make = h('button', {
    type: 'button', class: 'button sum-make', 'aria-describedby': 'sum-wait sum-error', hidden: true,
    onclick: () => {
      if (locked() || !s.rows) return;
      skip = s.failure;
      makeSummary(qid);
    },
  });
  const madeWhen = h('p', { class: 'sum-made-when' });
  const madeBox = h('div', { class: 'sum-made-box', hidden: true }, h('h3', { class: 'col-title sum-made-title' }, T.summaryMadeTitle), madeWhen);
  const railRow = h('div', { class: 'reading-rail-row' }, copy.row);
  const note = h('p', { class: 'reading-note sum-note', hidden: true }, T.summaryNote);
  let open = false; // "Earlier summaries" opened in this dialog
  const toggleWords = h('span', null);
  const toggleMark = h('span', { class: 'reading-earlier-mark', 'aria-hidden': 'true' }, '▸');
  const toggle = h('button', {
    type: 'button', class: 'reading-earlier-toggle sum-earlier-toggle', 'aria-expanded': 'false', 'aria-controls': 'sum-earlier', hidden: true,
    onclick: () => {
      open = !open;
      paint();
      if (!open || earlier.hidden) return;
      const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
      earlier.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    },
  }, toggleWords, toggleMark);
  rail.append(madeBox, railRow, note, toggle);
  const first = h('div', { class: 'sum-first' }); // the first read: loading, or couldn't load + Try again
  const noneLine = h('p', { class: 'sum-none' }, T.summaryNone);
  const noneMore = h('p', { class: 'sum-none-more' }, T.summaryNoneMore);
  const noneBox = h('div', { class: 'sum-none-box', hidden: true }, noneLine, noneMore, make);
  const dateline = h('p', { class: 'sum-dateline', hidden: true });
  // The summary's text; its box takes the focus only when the focus was in the text it replaces (tabindex -1).
  const textBox = h('div', { class: 'sum-text', tabindex: '-1' });
  const earlier = h('div', { id: 'sum-earlier', class: 'reading-earlier sum-earlier', hidden: true });
  col.append(first, noneBox, dateline, textBox, earlier);
  const how = howBlock({ lead: T.howSummaryLead, steps: T.howSummarySteps, note: T.howSummaryNote });
  col.prepend(how.el);
  sheet.body.append(status);
  const hints = sideHints(col);

  let drawn = null; // the summary row on screen
  let firstKey = null;
  let earlierKey = null;
  // "Copy text" (as the popup's Copy answer, ТЗ v5 E.1): only navigator.clipboard.writeText; "Copied" for 2 s on the
  // link (its width kept by data-label); without a clipboard, or refused, the text in a selected read-only box.
  let copyTimer = null;
  let copyFail = [];
  const resetCopy = () => {
    clearTimeout(copyTimer);
    copy.say(T.summaryCopy);
    for (const el of copyFail) el.remove();
    copyFail = [];
  };
  const copyNow = async () => {
    if (!drawn) return;
    const at = drawn;
    const words = mdPlain(at.response.response_text);
    let ok = false;
    try {
      if (typeof navigator.clipboard?.writeText === 'function') { await navigator.clipboard.writeText(words); ok = true; }
    } catch { ok = false; }
    if (!sheet.alive() || drawn?.id !== at.id) return;
    resetCopy();
    if (ok) {
      copy.say(T.copied);
      status.textContent = '';
      status.textContent = T.copiedSummary;
      copyTimer = setTimeout(() => copy.say(T.summaryCopy), 2000);
      return;
    }
    const fail = h('p', { id: 'sum-copy-note', class: 'copy-note', role: 'status' }, T.copyFailSummary);
    const box = h('textarea', { class: 'copy-fallback', readonly: true, rows: 6, 'aria-labelledby': 'sum-copy-note' }, words);
    dateline.before(fail, box);
    copyFail = [fail, box];
    box.focus({ preventScroll: true });
    box.select();
  };
  const paint = () => {
    const ae = document.activeElement;
    const inText = !!ae && textBox.contains(ae) && ae !== textBox;
    const firstNow = s.rows ? '' : s.readErr && !s.reading ? 'error' : 'loading';
    if (firstNow !== firstKey) {
      firstKey = firstNow;
      replace(first, firstNow === 'loading' ? h('p', { class: 'sum-loading', role: 'status' }, T.summaryLoading)
        : firstNow === 'error' ? errorBlock(T.summaryCouldntLoad, T.tryAgain, () => readSummaries(qid, { pressed: true }), s.readErr) : null);
    }
    const listed = Boolean(s.rows);
    const all = listed ? finishedSummaries(s.rows, qid) : [];
    const latest = all[0] ?? null;
    const older = all.slice(1);
    const awaited = Boolean(s.pending && !s.pending.late);
    const late = Boolean(s.pending?.late);
    const writing = s.posting || awaited;
    // Make: in the rail (outlined) beside a summary, in the column (primary) under "none yet".
    if (locked()) make.setAttribute('aria-disabled', 'true'); else make.removeAttribute('aria-disabled');
    say(make, s.posting ? T.summaryStarting : latest ? T.summaryMakeNew : T.summaryMake);
    make.classList.toggle('button-secondary', !!latest);
    if (latest) placeKeep(make, railRow, copy.row); else placeKeep(make, noneBox);
    make.hidden = !listed;
    noneBox.hidden = !listed || !!latest;
    if (listed) how.settle(!!latest);
    // Fix round B of 55-39 (the spec's state "Writing: the band + ' · writing…'"): while the first summary is written
    // the "none yet" lines step aside (they would contradict the band); Make stays where it is, aria-disabled, so a
    // focus on it stays. Back once it is late or failed (Make free again); kept during the POST ("Starting…").
    noneLine.hidden = awaited && !s.posting;
    noneMore.hidden = noneLine.hidden;
    // The band.
    again.hidden = !late;
    if (s.reading) again.setAttribute('aria-disabled', 'true'); else again.removeAttribute('aria-disabled');
    lateNote.hidden = !late;
    say(wait, writing ? `${T.summaryWriting} ${T.summaryCloseNote}` : late ? T.summaryNotReady : '');
    say(started, writing && s.started ? T.summaryStarted(timeOf(new Date(s.started))) : '');
    started.hidden = !started.textContent;
    const failed = s.failure > skip && !s.posting;
    if (failed) s.shown = s.failure;
    say(error, failed ? T.aiFailed : s.checkErr ? [T.summaryCheckFailed, s.checkErr.status === 0 ? T.checkConnection : ''].filter(Boolean).join(' ') : '');
    band.sync();
    if (s.arrived !== heard) {
      heard = s.arrived;
      status.textContent = '';
      status.textContent = T.summaryArrived;
    }
    // The rail and the text.
    const when = latest ? whenLong(latest.response.created_at) : '';
    say(madeWhen, when ? `${when}${byLine(latest.response)}` : '');
    madeBox.hidden = !when;
    note.hidden = !latest;
    rail.classList.toggle('is-empty', !latest);
    if ((latest?.id ?? null) !== (drawn?.id ?? null)) {
      resetCopy();
      replace(textBox, latest ? mdView(mdBlocks(latest.response.response_text)) : null);
      if (inText) textBox.focus({ preventScroll: true });
    }
    drawn = latest;
    copy.show(!!latest);
    const made = when ? `${T.summaryMade(when)}${byLine(latest.response)}` : '';
    say(dateline, made ? (writing ? `${T.summaryPrevious} · ${made}` : made) : '');
    dateline.classList.toggle('is-previous', writing);
    dateline.hidden = !dateline.textContent;
    // The earlier summaries, newest first.
    const key = older.map((r) => r.id).join('|');
    if (key !== earlierKey) {
      earlierKey = key;
      // Fix round C of 55-39 (board Summary: the summary before the newest reads "Previous summary · Made …"): each
      // earlier one under those words, set apart by the #CFCAC0 rule and in ink-2 (styles.css), so an opened one never
      // reads as the current summary.
      replace(earlier, older.map((r) => h('section', { class: 'reading-earlier-item' },
        h('h3', { class: 'reading-label' }, `${T.summaryPrevious} · ${T.summaryMade(whenLong(r.response.created_at))}`),
        mdView(mdBlocks(r.response.response_text), { headBase: 4 }))));
    }
    toggle.hidden = !older.length;
    say(toggleWords, T.summaryEarlier(older.length));
    toggle.setAttribute('aria-expanded', String(open && older.length > 0));
    say(toggleMark, open ? '▾' : '▸');
    earlier.hidden = !open || !older.length;
    hints.sync();
    // A control that went with this paint (Try again) leaves the focus on the dialog, not on the page under it.
    const now = document.activeElement;
    if (ae && ae !== document.body && !ae.isConnected && (!now || now === document.body)) sheet.dialog.focus({ preventScroll: true });
  };
  // Nothing in memory (or only a failed read): the one GET of the item's press, sent before the first paint.
  if (!s.rows && !s.reading) readSummaries(qid, { pressed: true });
  sums.views.add(paint);
  sumsChanged(); // this block's first paint; the item loses "· ready"
  return {
    onClose: () => {
      sums.views.delete(paint);
      s.open -= 1;
      clearTimeout(copyTimer);
      hints.stop();
    },
  };
}

// Build 55-39 P3 (the design spec's phone, function "summary": "tables scroll inside their own box with a 24px right
// fade and 'Scroll sideways →' while they overflow"): the tables of `root` cut at their box's right edge get .is-cut and
// a line under them (aria-hidden: the box is a named region in the Tab order already); .is-end once scrolled to the end
// (the fade goes). CSS shows both on a phone only. Measured with each `sync()` and when `root` changes size
// (ResizeObserver; a 'scroll' listener per box for .is-end). `stop()` with the dialog.
// Polish of 55-39 (album shots 39-40: at 390 a three-column table 2px wider than its box, 360 vs 358 — its cells keep
// 8em each — showed the hint and the fade with nothing hidden): a table is cut only when its words are, i.e. when the
// right edge of some cell's text (a Range over the cell, so the wrapped lines and the alignment count, the empty room a
// cell's 8em leaves does not) lies past the box's right edge, measured from the table's start (whatever the scroll).
function sideHints(root) {
  const watched = new WeakSet();
  const range = typeof document.createRange === 'function' ? document.createRange() : null;
  const wordsCut = (box) => {
    if (!range) return true;
    const start = box.getBoundingClientRect().left + box.clientLeft - box.scrollLeft;
    let right = start;
    for (const cell of box.querySelectorAll('th, td')) {
      range.selectNodeContents(cell);
      const r = range.getBoundingClientRect();
      if (r.width > 0) right = Math.max(right, r.right);
    }
    return right - start > box.clientWidth + 1;
  };
  const atEnd = (box) => box.classList.toggle('is-end', box.scrollLeft + box.clientWidth >= box.scrollWidth - 1);
  const sync = () => {
    for (const box of root.querySelectorAll('.md-table')) {
      const cut = box.scrollWidth > box.clientWidth + 1 && wordsCut(box);
      box.classList.toggle('is-cut', cut);
      atEnd(box);
      let hint = box.nextElementSibling;
      if (!hint?.classList.contains('md-scroll-hint')) {
        hint = h('p', { class: 'md-scroll-hint', 'aria-hidden': 'true' }, T.scrollSideways);
        box.after(hint);
      }
      hint.hidden = !cut;
      if (!watched.has(box)) {
        watched.add(box);
        box.addEventListener('scroll', () => atEnd(box), { passive: true });
      }
    }
  };
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => sync()) : null;
  ro?.observe(root);
  return { sync, stop: () => ro?.disconnect() };
}

// ТЗ v6 §3 (owner's decision, 23 Oct 2026): "Map ↗" after a named business, a Google Maps search for its title and
// where the answer puts it (owner, 24 Oct 2026: mapQuery() in texts.js — a postcode, else a place, the intro's
// district or area, the question's place). A plain link the person follows into a new tab: the page itself asks nothing, and
// noreferrer keeps our address (ids of the business, question and assistants) away from Google. None without a title.
function mapLink(title, where = '') {
  return mapAnchor(title, mapsUrl(title, where));
}
// Build 55-41, step 3 (contract 1.6.0: points with lat / lng, c:103-111; judgement call 55-41): the same "Map ↗" for
// a point (the geo question's in the answer popup, the business's own on the offers screen), a search for its
// "lat,lng" (pointMapsUrl; else its title), named by its title ("Open Trafalgar Square in Google Maps (new tab)").
// Owner's decision of 23 Oct 2026 holds: a plain link the person follows; the page itself requests nothing.
const pointLink = (point) => mapAnchor(point?.title, pointMapsUrl(point));
function mapAnchor(title, href) {
  return href ? h('a', {
    class: 'map-link', href, target: '_blank', rel: 'noopener noreferrer',
    'aria-label': T.mapLabel(text(title).replace(/\s+/g, ' ').trim()),
  }, T.mapLink, h('span', { class: 'map-arrow', 'aria-hidden': 'true' }, ' ↗')) : null;
}

// Review v6 F7: the AI's words with each UK postcode in a span that never breaks ("W1F 0SD", not "W1F" / "0SD"); the
// text is unchanged (copy, search and the PDF read it as it is).
function quoteNodes(s) {
  return postcodePieces(s).map((p) => (typeof p === 'string' ? p : h('span', { class: 'postcode' }, p.pc)));
}

// ТЗ v5 A.4 / ТЗ v6 §2: an assistant's mark in the table over the chart: a piece of its line with its shape on it, in
// its colour: the one key to whose colour, shape and line is whose.
function seriesIcon(style) {
  return svg('svg', { class: `series-icon series-${style.slot}`, viewBox: '0 0 28 12', width: '28', height: '12', 'aria-hidden': 'true', focusable: 'false' },
    svg('line', { class: 'series-icon-line', x1: 0, x2: 28, y1: 6, y2: 6, 'stroke-dasharray': style.dash || null }),
    svg('path', { class: 'series-icon-shape', d: shapePath(style.shape, 14, 6, 4.4) }));
}

// ТЗ v5 A.3: a shape of radius r around (cx, cy), as one path: a circle; a square of side 1.8r; a diamond and the two
// triangles inscribed in a circle of 1.25r (a triangle's tip at 1.25r, its base at 0.625r on the other side); a plus
// (review v6 F2) whose arms reach 1.15r, each 0.92r wide (about a circle's area).
export function shapePath(shape, cx, cy, r) {
  const f = (v) => Math.round(v * 1000) / 1000;
  if (shape === 'plus') {
    const R = 1.15 * r, w = 0.4 * R;
    return `M${f(cx - w)} ${f(cy - R)}H${f(cx + w)}V${f(cy - w)}H${f(cx + R)}V${f(cy + w)}H${f(cx + w)}V${f(cy + R)}`
      + `H${f(cx - w)}V${f(cy + w)}H${f(cx - R)}V${f(cy - w)}H${f(cx - w)}Z`;
  }
  if (shape === 'square') {
    const s = 0.9 * r;
    return `M${f(cx - s)} ${f(cy - s)}H${f(cx + s)}V${f(cy + s)}H${f(cx - s)}Z`;
  }
  if (shape === 'diamond') {
    const d = 1.25 * r;
    return `M${f(cx)} ${f(cy - d)}L${f(cx + d)} ${f(cy)}L${f(cx)} ${f(cy + d)}L${f(cx - d)} ${f(cy)}Z`;
  }
  if (shape === 'triangle' || shape === 'triangle-down') {
    const R = 1.25 * r, hw = (R * Math.sqrt(3)) / 2, up = shape === 'triangle' ? 1 : -1;
    return `M${f(cx)} ${f(cy - up * R)}L${f(cx + hw)} ${f(cy + (up * R) / 2)}L${f(cx - hw)} ${f(cy + (up * R) / 2)}Z`;
  }
  // Four quarter arcs: a half arc's chord is its diameter, and the slightest rounding of its ends (3 decimals here,
  // float32 in the browser) makes the arc bulge past ±r; a quarter arc's centre stays put.
  const R = f(r), q = (dx, dy) => `a${R} ${R} 0 0 1 ${dx} ${dy}`;
  return `M${f(f(cx) - R)} ${f(cy)}${q(R, -R)}${q(R, R)}${q(-R, R)}${q(-R, -R)}Z`;
}

// One point per answer, in time order (created_at, then id). Y: the place in the answer, 1st at the top, the
// scale on the right as in the owner's sketch; answers without a place sit in the "Not ranked" lane under the
// scale (hollow = not named, filled = named without a place). X: time. `width` is the container's width, so
// labels keep their real size on a phone.
//
// Every mark has a space of its own, so nothing can cover anything else:
//   - the top row (y 0…20): the one label, "Latest · …", ending at the latest ring, with a dotted leader down to
//     it that is drawn under the data, so it never reads as a line of the chart;
//   - the plot (x 0…gridR): grid lines, the line and the dots; dot centres stay in plotL…plotR, so a ring
//     (12px) never leaves the plot;
//   - the right gutter (gridR…W): 1st/5th/10th and "Not ranked" on two lines, nothing else;
//   - the lane band under the plot, then the date over time labels under the lane;
//   - the note (ТЗ v4 2): two lines of text in the plot where nothing else is, with a thin solid leader to a dot
//     (placeGuide below); where no such place exists, the note goes under the chart as a line of text instead.
// Dots move across only (never up or down), in time order, at least G apart (closer, with smaller dots, when
// there are too many to fit); the latest is always the rightmost.
const G = 26; // the least distance between dot centres: the latest ring (12) and an active dot (≤ 10) never touch
const CHAR_W = 7; // one character of a 12px label, on the wide side: a label box is never under-estimated
const LABEL_GAP = 12; // the least space between two date/time labels under the chart
// The axis compares local calendar days with their year (dayKey, "2026-10-20"): 20 Oct 2025 and 20 Oct 2026 are two
// days. dayKey and dayOf live in texts.js, so the statistics count days the same way.
const timeOf = (d) => d.toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);

// Spreads x positions (in time order) so that neighbours are at least `gap` apart, moving each as little as it
// can: answers closer than `gap` form a group laid out `gap` apart around the group's own centre; a group that
// would come closer than `gap` to the one before it merges with it and is laid out again. Then the row is kept
// inside lo…hi. (Pool-adjacent-violators on x − i·gap: the order is kept, and a group's last answer never moves
// left, so the latest stays at hi.)
function spreadAcross(xs, lo, hi, gap = G) {
  const groups = []; // { first, count, sum of (x − i·gap) }
  xs.forEach((x, i) => {
    let g = { first: i, count: 1, sum: x - i * gap };
    while (groups.length && groups.at(-1).sum / groups.at(-1).count > g.sum / g.count) {
      const prev = groups.pop();
      g = { first: prev.first, count: prev.count + g.count, sum: prev.sum + g.sum };
    }
    groups.push(g);
  });
  const out = [];
  for (const g of groups) {
    const start = clamp(g.sum / g.count, lo, hi - (xs.length - 1) * gap);
    for (let k = g.first; k < g.first + g.count; k++) out[k] = start + k * gap;
  }
  return out;
}

// X by time for points in time order, shared by the chart and the popup's strip (ТЗ v3 Г.1). When every answer fits
// `gap` apart, each sits at its time, spread across from close neighbours only. Otherwise the least gap shrinks to
// 70% of the even spacing, so the answers still sit at their time wherever there is room, and the latest stays
// `gap` clear of the others at `hi`; never below `gMin` (review H1/F1: the chart's markers keep a readable size, and
// the chart draws no more answers than fit at it, rowCap). Returns the centres, the mode and the gap actually kept.
function timeXs(times, lo, hi, gap, gMin = 0) {
  const n = times.length;
  const t0 = Math.min(...times), t1 = Math.max(...times);
  const span = hi - lo;
  const x0 = times.map((t, i) => (t1 > t0 ? lo + ((t - t0) / (t1 - t0)) * span : lo + span * ((i + 1) / (n + 1))));
  if ((n - 1) * gap <= span) return { cxs: spreadAcross(x0, lo, hi, gap), mode: 'fit', gap };
  const g = Math.max(0.7 * ((span - gap) / (n - 2)), gMin);
  return { cxs: [...spreadAcross(x0.slice(0, -1), lo, hi - gap, g), hi], mode: 'compressed', gap: g };
}

// Review H1/F1 (22 Oct 2026): the smallest marker at rest, its radius: 4.5 (9px across) on a desktop, 5 on a phone.
// A shape at its hover size grows by at least 1. Where more answers come than fit in a row at that size, the chart
// draws the latest that do (`skipped`: the earlier ones left out; the page says so under the chart, and the table,
// the finding and the popup still count every answer).
export const R_MIN = { wide: 4.5, narrow: 5 };
// The most answers in one row: the latest G clear of the others, those `gMin` apart.
const rowCap = (span, gMin) => 2 + Math.floor((span - G) / gMin + 1e-9);

// The place scale (1st at the top), shared by the chart and the strip: an even scale with at most 6 labels, 1…10,
// else a round step (5, 10, 20, 25, 50, …). A broken huge value is capped so it can't blow up the scale.
function rankScale(positions) {
  const ranked = positions.filter((v) => Number.isFinite(v) && v >= 1);
  const worst = Math.min(Math.max(1, ...ranked), 1000);
  const step = worst <= 10 ? 5 : [5, 10, 20, 25, 50, 100, 200, 250, 500].find((s) => Math.ceil(worst / s) <= 5) ?? 1000;
  const maxPos = worst <= 10 ? 10 : Math.ceil(worst / step) * step;
  return { maxPos, ticks: [1, ...Array.from({ length: Math.floor(maxPos / step) }, (_, k) => (k + 1) * step)] };
}

// The chart's geometry, without the DOM: a pure function of the points (in time order), the box width, the phone
// flag and the pointer (for the note's words; ТЗ v5 G 7: the business's name is no longer in them).
// positionChart() draws it; the tests check it.
//
// ТЗ v5 A.6: `series` (an array, from two chosen assistants on): [{ key, slot, shape, dash, points }], each one's points
// in time order and already cut to the period; `points` is then not used and multiLayout() lays them out together.
export function chartLayout(points, { width, narrow = false, touch = false, series = null } = {}) {
  if (Array.isArray(series)) return multiLayout(series, { width, narrow, touch });
  const W = Math.round(clamp(width || 640, 300, 760));
  // Height follows the viewport, not the box: a page scrollbar appearing must not change it (resize loop). 304 on a
  // desktop (ТЗ v4 5): step 4 got 25px more air above it, the plot gave 26 back (places 1–10 still 18.5px apart).
  const H = narrow ? 290 : 304;
  const gridR = W - 56; // grid lines end here; the gutter on the right holds the scale and the lane label
  const plotL = 16, plotR = gridR - 16, plotTop = 40; // dot centres; the top 40px hold the latest label
  // The lane fills the top of the bottom margin; the axis labels (date over time) sit under it. 32px tall, so its
  // two-line label in the gutter has air above and below.
  const lane = { top: H - 74, height: 32 };
  const laneY = lane.top + lane.height / 2;
  // The lowest tick's dot (r 9 when active) stays at least 14px above the lane.
  const plotBottom = lane.top - 14 - 9;
  // Review H1/F1: neighbours keep a marker of at least R_MIN (+1 on hover, +1px between): only as many answers as
  // fit so are drawn, the latest ones.
  const rMin = narrow ? R_MIN.narrow : R_MIN.wide;
  const gMin = 2 * (rMin + 1) + 1;
  const total = points.length;
  const skipped = Math.max(0, total - rowCap(plotR - plotL, gMin));
  if (skipped) points = points.slice(skipped);
  const { maxPos, ticks } = rankScale(points.map((p) => p.min_position));
  const y = (pos) => plotTop + ((Math.min(pos, maxPos) - 1) / (maxPos - 1)) * (plotBottom - plotTop);

  // X: time. When every answer fits G apart, each sits at its time, spread across from close neighbours only.
  // Otherwise (more than ~10 answers on a phone, ~19 on a desktop) the least gap shrinks to 70% of the even
  // spacing, so the answers still sit at their time wherever there is room (a burst stays narrow, a quiet week
  // stays wide, and the date labels under them stay true); the latest is still G clear of the others, and the
  // dots get smaller so they never touch.
  const n = points.length;
  const times = points.map((p) => Date.parse(p.created_at));
  const { cxs, mode, gap: g } = timeXs(times, plotL, plotR, G, gMin);
  const fit = mode === 'fit';
  // Radii: r and rHover for filled dots; hollow dots carry a stroke (sw), so their own r keeps the same outline.
  const dot = { r: 7, rHover: 9, rNot: 7, rHoverNot: 9, sw: 2, ringR: 12, latestRingR: 12, gap: G };
  if (!fit) {
    const room = (g - 1) / 2; // the largest outline that keeps 1px between two neighbours
    dot.r = Math.min(7, (g - 2) / 2); // ≥ R_MIN + 0.5: g ≥ gMin
    dot.rHover = Math.min(dot.r + 2, room);
    dot.sw = Math.min(2, dot.r / 2);
    dot.rNot = Math.min(dot.r, room - dot.sw / 2);
    dot.rHoverNot = Math.min(dot.rHover, room - dot.sw / 2);
    dot.ringR = Math.max(dot.rHover + 1.5, Math.min(dot.rHover + 3, g - dot.r - 2));
    dot.gap = g;
  }
  const coords = points.map((p, i) => {
    const ranked = Number.isFinite(p.min_position) && p.min_position >= 1;
    return { p, i, cx: cxs[i], cy: ranked ? y(p.min_position) : laneY, ranked, named: isNamed(p) };
  });

  // The line: one polyline per run of answers with a place. A point in the lane is never joined.
  const runs = [];
  let run = [];
  for (const c of coords) {
    if (c.ranked) run.push(c);
    else { runs.push(run); run = []; }
  }
  runs.push(run);

  const labels = xLabels(coords, times);

  // The one static label, at the latest answer: in the top row, ending at the latest ring's right edge, with a
  // dotted leader from under it down to the ring. The latest is the rightmost dot, so that column is always empty.
  const latest = coords[n - 1];
  const text = T.latestCallout();
  const callout = {
    text, x: Math.max(latest.cx + 12, CHAR_W * text.length), y: 13,
    leader: { x: Math.round(latest.cx) + 0.5, y1: 20, y2: latest.cy - 15 },
  };

  // The note (guideTries below).
  const k = coords.filter((c) => c.named).length;
  const guide = fitGuide(guideTries(k, n, touch), { coords, dot, callout, runs, lane, gridR, gridYs: ticks.map(y) });

  return {
    W, H, gridR, plotL, plotR, plotTop, plotBottom, lane, laneY, mode: fit ? 'fit' : 'compressed', dot,
    ticks: ticks.map((v) => ({ v, y: y(v), text: ord(v) })), coords, runs, labels, callout, guide, skipped, total,
  };
}

// X labels: first, latest, then the middle answer, date over time. The first starts at its ring's left edge,
// the latest ends at its ring's right edge, the middle is centred. A label for the same moment as another, or
// whose box (CHAR_W per character of the longer line) comes within LABEL_GAP of one, is left out, so the middle
// goes first; a date equal to the one on its left is not repeated, and when every answer is from one local day
// only the times are shown (the date is in the summary). One answer always shows its full date ("19 Oct 2026"
// over "19:07"); a series over several years shows the year. `coords` and `times` in the row's order.
function xLabels(coords, times) {
  const n = coords.length;
  const withYear = n === 1 || new Set(times.map((t) => new Date(t).getFullYear())).size > 1;
  const labels = [];
  for (const i of [0, n - 1, Math.floor((n - 1) / 2)]) {
    const d = new Date(times[i]);
    const date = dayOf(d, withYear), time = timeOf(d);
    const anchor = n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle';
    const x = coords[i].cx + (anchor === 'start' ? -12 : anchor === 'end' ? 12 : 0);
    const w = CHAR_W * Math.max(date.length, time.length);
    const x1 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
    const label = { i, x, anchor, x1, x2: x1 + w, day: dayKey(d), date, time };
    if (labels.some((l) => (l.day === label.day && l.time === label.time)
      || (label.x1 < l.x2 + LABEL_GAP && l.x1 < label.x2 + LABEL_GAP))) continue;
    labels.push(label);
  }
  labels.sort((a, b) => a.x - b.x);
  const oneDay = new Set(times.map((t) => dayKey(new Date(t)))).size === 1;
  labels.forEach((l, k) => { l.showDate = n === 1 || (!oneDay && (k === 0 || labels[k - 1].day !== l.day)); });
  return labels;
}

// The note (ТЗ v5 G 7: the same words whatever the business is called, none bold). Two lines first; where they find
// no place (a narrow phone with a line across the plot), the same words on three narrower lines; last (one answer on
// a phone, whose dotted leader halves the plot: review F2), on four. Only when none of these fits does the note go
// under the chart.
function guideTries(k, n, touch) {
  const two = guideLines(k, n, touch);
  return [two, moreLines(two, 3), moreLines(two, 4)];
}
function fitGuide(tries, args) {
  let guide = null;
  for (const lines of tries) {
    if (guide || !lines || guideWidth(lines) > args.gridR - 8 - 4) continue;
    guide = placeGuide({ lines, ...args });
  }
  return guide;
}

// ТЗ v5 A.6: two or more assistants on one chart. The same frame, grid, lane, axis and note as one assistant; no
// "Latest" label and no latest ring (each assistant has its own latest, and the table over the chart says it).
//   1. One row in X: every answer of every series, ordered by created_at, then the series, then the id, is laid out
//      by timeXs() as one series is, so any two dots, even answers of two assistants in the same minute, keep G apart
//      (compressed: 2·K·r + 1), and the latest of all is the rightmost.
//   2. One Y: rankScale over the places of all series.
//   3. Compression by the number of all answers; the radii shrink so that the widest shape chosen (K) at its hover
//      size keeps 1px between neighbours.
//   4. Each series has its shape (A.3); its line joins its own answers with a place, as one series does.
function multiLayout(series, { width, narrow, touch }) {
  const W = Math.round(clamp(width || 640, 300, 760));
  const H = narrow ? 290 : 304;
  const gridR = W - 56;
  const plotL = 16, plotR = gridR - 16, plotTop = 40;
  const lane = { top: H - 74, height: 32 };
  const laneY = lane.top + lane.height / 2;
  const plotBottom = lane.top - 14 - 9;
  const kMax = Math.max(1, ...series.map((s) => SHAPE_K[s.shape] ?? 1));
  // Review H1/F1/M2: markers of at least R_MIN in radii of the widest shape chosen (+1 on hover), 2px between
  // neighbours' hover boxes, whatever their series: only the latest answers that fit so are drawn.
  const rMin = narrow ? R_MIN.narrow : R_MIN.wide;
  const gMin = 2 * kMax * (rMin + 1) + 2;
  let merged = series.flatMap((s, si) => (s.points || []).map((p, k, all) => ({ p, s: si, si: k, si_n: all.length })))
    .sort((a, b) => Date.parse(a.p.created_at) - Date.parse(b.p.created_at) || a.s - b.s || a.p.id - b.p.id);
  const total = merged.length;
  const skipped = Math.max(0, total - rowCap(plotR - plotL, gMin));
  if (skipped) merged = merged.slice(skipped);
  const n = merged.length;
  const { maxPos, ticks } = rankScale(merged.map((c) => c.p.min_position));
  const y = (pos) => plotTop + ((Math.min(pos, maxPos) - 1) / (maxPos - 1)) * (plotBottom - plotTop);
  const times = merged.map((c) => Date.parse(c.p.created_at));
  const { cxs, mode, gap: g } = n ? timeXs(times, plotL, plotR, G, gMin) : { cxs: [], mode: 'fit', gap: G };
  const fit = mode === 'fit';
  // Fit: r 7, 9 on hover (a triangle or a diamond reaches 11.25: 26 apart, 3.5px between). Compressed: in radii of the
  // widest shape, 2px between hover boxes (review M2), never under R_MIN (g ≥ gMin).
  const dot = { r: 7, rHover: 9, rNot: 7, rHoverNot: 9, sw: 2, ringR: 12, gap: G, kMax };
  if (!fit) {
    const room = (g - 2) / 2;
    dot.r = Math.min(7, (g - 3) / 2 / kMax);
    dot.rHover = Math.min(dot.r + 2, room / kMax);
    dot.sw = Math.min(2, dot.r / 2);
    dot.rNot = Math.min(dot.r, (room - dot.sw / 2) / kMax);
    dot.rHoverNot = Math.min(dot.rHover, (room - dot.sw / 2) / kMax);
    dot.gap = g;
  }
  // Review F11: each point's focus ring (2px stroke) clears its own shape at its hover size by 1px — a diamond's or a
  // triangle's tip reaches K × rHover (+ the stroke of a hollow one); 12 at least in fit, as with one assistant.
  const ringOf = (K, full) => {
    const own = K * (full ? dot.rHover : dot.rHoverNot) + (full ? 0 : dot.sw / 2) + 2;
    return fit ? Math.max(12, own) : own;
  };
  dot.ringR = ringOf(kMax, false);
  const coords = merged.map((c, i) => {
    const ranked = Number.isFinite(c.p.min_position) && c.p.min_position >= 1;
    const { shape } = series[c.s];
    const named = isNamed(c.p);
    const K = SHAPE_K[shape] ?? 1;
    return { p: c.p, i, s: c.s, si: c.si, si_n: c.si_n, cx: cxs[i], cy: ranked ? y(c.p.min_position) : laneY, ranked,
      named, shape, K, ringR: ringOf(K, ranked || named) };
  });
  // Each series' line: one polyline per run of its own answers with a place (another series' dots may sit between).
  const runs = [];
  series.forEach((_, si) => {
    let run = [];
    for (const c of coords) {
      if (c.s !== si) continue;
      if (c.ranked) run.push(c);
      else { runs.push(run); run = []; }
    }
    runs.push(run);
  });
  const labels = n ? xLabels(coords, times) : [];
  const k = coords.filter((c) => c.named).length;
  const guide = n ? fitGuide(guideTries(k, n, touch), { coords, dot, callout: null, runs, lane, gridR, gridYs: ticks.map(y) }) : null;
  return {
    W, H, gridR, plotL, plotR, plotTop, plotBottom, lane, laneY, mode: fit ? 'fit' : 'compressed', dot,
    ticks: ticks.map((v) => ({ v, y: y(v), text: ord(v) })), coords, runs, labels, callout: null, latestRing: false, guide,
    multi: true, skipped, total,
    series: series.map((s) => ({ key: s.key, slot: s.slot ?? null, shape: s.shape, dash: s.dash ?? null, n: (s.points || []).length,
      k: (s.points || []).filter(isNamed).length })),
  };
}

// ТЗ v4 2.3: the note's box. 13px text, lines 17px apart; its box runs from 13 over the first baseline to 4 under the
// last (the real getBBox is 33px tall, −13…+20). The width is estimated on the wide side, so the box is never smaller
// than the text in the usual system fonts, whatever the script of the business's name (review F1; measured in Chrome
// at 13px, regular and 600): Latin 7px a character, 9 for capitals and digits, 13 for M and W (12 in lower case);
// other capitals (accented, Cyrillic, Greek) 10, Cyrillic lower case 8, its wide letters (Ж М Ш Щ Ю Ф Ы) 14 and 12;
// CJK, kana, Hangul and full-width forms 14 (13 real); emoji 17 (16 real); any other script 9. A tenth more in bold.
const GUIDE_LINE = 17, GUIDE_ASC = 13, GUIDE_DESC = 4;
const GUIDE_PAD = 6; // the least air between the note and any mark (the checks allow 4: 2px to spare)
const GRID_AIR = 5; // the least air between the note and a grid line, where the scale leaves room (the check allows 4)
const WIDE_CJK = /[\u1100-\u11ff\u2e80-\u9fff\ua960-\ua97f\uac00-\ud7ff\uf900-\ufaff\ufe30-\ufe4f\uff00-\uffef]|[\u{20000}-\u{3fffd}]/u;
const guideCharW = (c) => {
  if (/[MW]/.test(c)) return 13;
  if (/[mw]/.test(c)) return 12;
  if (/[A-Z0-9]/.test(c)) return 9;
  if (/[\x20-\x7e]/.test(c)) return 7;
  if (/\p{Extended_Pictographic}/u.test(c)) return 17;
  if (WIDE_CJK.test(c)) return 14;
  if (/[ЖМШЩЮФЫÆŒ]/.test(c)) return 14;
  if (/[жмшщюфыæœ]/.test(c)) return 12;
  if (/[\p{Lu}\p{Lt}\p{Nd}]/u.test(c)) return 10;
  if (/\p{Script=Cyrillic}/u.test(c)) return 8;
  if (/[\p{Script=Latin}\p{P}\p{Zs}]/u.test(c)) return 7;
  return 9;
};
const guideWidth = (lines) => Math.max(...lines.map((l) => Math.ceil([...l.text].reduce((w, c) => w + guideCharW(c), 0) * (l.strong ? 1.1 : 1))));

// The narrowest way to put `words` on `parts` lines, breaking at spaces only (null when there are too few words).
function evenLines(words, parts, strong) {
  if (words.length < parts) return null;
  let best = null;
  const walk = (from, left, acc) => {
    if (left === 1) {
      const all = [...acc, words.slice(from).join(' ')].map((text) => ({ text, strong }));
      const w = guideWidth(all);
      if (!best || w < best.w) best = { w, all };
      return;
    }
    for (let cut = from + 1; cut <= words.length - left + 1; cut++) walk(cut, left - 1, [...acc, words.slice(from, cut).join(' ')]);
  };
  walk(0, parts, []);
  return best.all;
}
// The note's words on `count` lines, broken at spaces into even lines: of every way, the narrowest. Null when the
// words can't make `count` lines.
function moreLines(lines, count) {
  return evenLines(lines.map((l) => l.text).join(' ').split(' ').filter(Boolean), count, false);
}

// Geometry helpers for the note. Boxes are { x0, y0, x1, y1 }.
const grow = (b, d) => ({ x0: b.x0 - d, y0: b.y0 - d, x1: b.x1 + d, y1: b.y1 + d });
const boxesMeet = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
// Does the segment a→b pass through the box (Liang–Barsky)?
function segCrossesBox(ax, ay, bx, by, b) {
  let t0 = 0, t1 = 1;
  const dx = bx - ax, dy = by - ay;
  for (const [p, q] of [[-dx, ax - b.x0], [dx, b.x1 - ax], [-dy, ay - b.y0], [dy, b.y1 - ay]]) {
    if (p === 0) { if (q < 0) return false; } else {
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t);
      if (t0 > t1) return false;
    }
  }
  return t1 - t0 > 1e-9;
}
const ptSegDist = (px, py, ax, ay, bx, by) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 ? clamp(((px - ax) * dx + (py - ay) * dy) / l2, 0, 1) : 0;
  return Math.hypot(ax + t * dx - px, ay + t * dy - py);
};
// The least distance between two segments (0 when they cross).
function segSegDist(a, b, c, d) {
  const cross = (o, p, q) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const d1 = cross(c, d, a), d2 = cross(c, d, b), d3 = cross(a, b, c), d4 = cross(a, b, d);
  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) return 0;
  return Math.min(ptSegDist(...a, ...c, ...d), ptSegDist(...b, ...c, ...d), ptSegDist(...c, ...a, ...b), ptSegDist(...d, ...a, ...b));
}

// ТЗ v4 2.3: where the note goes. Its box stays in the plot (x 4…gridR − 8, y 24…lane − 6: the top row is the
// "Latest" label's) and 6px clear of every dot at its largest, the latest ring, the "Latest" label and its dotted
// leader, and every segment of the line. Review V3: it never sits on a grid line (it would read as that place's
// label): on the usual scale (1st, 5th, 10th) the box keeps 5px clear of every grid line, and the middle of a band is
// preferred; on a longer scale, whose bands are narrower, a clear band is still preferred, and only where none is
// free does the note cross a line, on its paper halo. The leader runs from the box's nearest point to 3px outside the target's
// ring (12 for the latest, the dot's ring for the others), 12…120px long, clear of the other dots, the label, the
// dotted leader and the line, and into the "Not ranked" lane only to a dot in it. Targets: the latest answer, then
// the three before it. Every box position (4px steps, top to bottom, left to right) and target is tried; the cost is
// how far the leader is from 24px, plus 40 for each step back from the latest, plus a little for a leader steeper
// or flatter than 30–60° (a diagonal reads as a pointer, and never runs alongside the dotted leader), plus a quarter
// for each px the box is off the middle of its band. The first of equal costs wins, so the result is deterministic.
// Null when nothing fits (the note then goes under the chart).
function placeGuide({ lines, coords, dot, callout, runs, lane, gridR, gridYs = [] }) {
  const n = coords.length;
  const bw = guideWidth(lines);
  const bh = GUIDE_ASC + GUIDE_LINE * (lines.length - 1) + GUIDE_DESC;
  const xMin = 4, xMax = gridR - 8, yMin = 24, yMax = lane.top - 6;
  if (xMax - xMin < bw || yMax - yMin < bh) return null;
  // The bands between grid lines; `roomy`: one of them holds the box with GRID_AIR above and below. On the usual
  // scale (1st, 5th, 10th: two wide bands) that is a rule; on a longer one (more lines, narrower bands) a box on a line
  // costs 100 (more than two steps back from the latest), so a clear band still wins wherever there is one.
  const ys = [...gridYs].sort((a, b) => a - b);
  const bands = ys.slice(1).map((y1, j) => [ys[j], y1]);
  const roomy = bands.some(([a, b]) => b - a >= bh + 2 * GRID_AIR);
  const strict = roomy && ys.length <= 3;
  const offBand = (y0, y1) => {
    const band = bands.find(([a, b]) => a + GRID_AIR <= y0 && y1 <= b - GRID_AIR);
    return band ? 0.25 * Math.abs((y0 + y1) / 2 - (band[0] + band[1]) / 2) : roomy ? 100 : 0;
  };
  // A shape's box is ±K·r (ТЗ v5 A.3; K 1 for the circles of one series).
  const outer = (c) => (c.ranked || c.named ? (c.K ?? 1) * dot.rHover : (c.K ?? 1) * dot.rHoverNot + dot.sw / 2);
  const dotBox = (c, d = 0) => ({ x0: c.cx - outer(c) - d, x1: c.cx + outer(c) + d, y0: c.cy - outer(c) - d, y1: c.cy + outer(c) + d });
  const latest = coords[n - 1];
  // Two or more series have no "Latest" label, leader or latest ring (callout null): only the dots and lines block.
  const ring = callout ? { x0: latest.cx - 12, x1: latest.cx + 12, y0: latest.cy - 12, y1: latest.cy + 12 } : null;
  const label = callout ? { x0: callout.x - CHAR_W * callout.text.length, x1: callout.x, y0: 0, y1: 20 } : null;
  const L = callout?.leader;
  const dotted = L && L.y2 > L.y1 ? { x0: L.x - 0.5, x1: L.x + 0.5, y0: L.y1, y1: L.y2 } : null;
  const segs = runs.filter((r) => r.length > 1).flatMap((r) => r.slice(1).map((c, j) => [[r[j].cx, r[j].cy], [c.cx, c.cy]]));
  const blocks = [...coords.map((c) => dotBox(c)), ...(ring ? [ring, label] : []), ...(dotted ? [dotted] : [])].map((b) => grow(b, GUIDE_PAD));

  // ТЗ v5 A.6 (deviation, see README): with several series (no callout) the last answers often crowd the right edge,
  // one assistant's run after another's, so the note may also point at one of the twelve latest answers, each step
  // back still costing 40; one series keeps the latest and the three before it (55-22, byte for byte).
  const targets = coords.slice(callout ? -4 : -12).reverse().map((c, o) => ({ c, o, R: o === 0 && callout ? 12 : c.ringR ?? dot.ringR }));
  // What a leader to target t must keep clear of: the other dots (+2), the latest ring (unless it is the target's),
  // the "Latest" label, the dotted leader (+2).
  const leaderBlocks = targets.map((t) => [
    ...coords.filter((c) => c !== t.c).map((c) => dotBox(c, 2)),
    ...(t.o === 0 || !ring ? [] : [grow(ring, 2)]), ...(label ? [label] : []), ...(dotted ? [grow(dotted, 2)] : []),
  ]);

  let best = null;
  for (let y0 = yMin; y0 + bh <= yMax; y0 += 4) {
    for (let x0 = xMin; x0 + bw <= xMax; x0 += 4) {
      const box = { x0, y0, x1: x0 + bw, y1: y0 + bh };
      const off = offBand(y0, box.y1);
      if (strict && off >= 100) continue;
      if (blocks.some((b) => boxesMeet(box, b))) continue;
      const inflated = grow(box, GUIDE_PAD);
      if (segs.some(([a, b]) => segCrossesBox(a[0], a[1], b[0], b[1], inflated))) continue;
      targets.forEach((t, ti) => {
        const { cx, cy } = t.c;
        const ax = clamp(cx, box.x0, box.x1), ay = clamp(cy, box.y0, box.y1);
        const dist = Math.hypot(cx - ax, cy - ay);
        const len = dist - (t.R + 3);
        if (!(len >= 12 && len <= 120)) return;
        const bx = cx + ((ax - cx) * (t.R + 3)) / dist, by = cy + ((ay - cy) * (t.R + 3)) / dist;
        const angle = (Math.atan2(Math.abs(by - ay), Math.abs(bx - ax)) * 180) / Math.PI;
        const cost = Math.abs(len - 24) + 40 * t.o + 0.4 * Math.max(0, Math.abs(angle - 45) - 15) + off;
        if (best && cost >= best.cost) return;
        // Into the lane only to a dot in it.
        if (t.c.ranked && Math.max(ay, by) > lane.top) return;
        if (leaderBlocks[ti].some((b) => segCrossesBox(ax, ay, bx, by, b))) return;
        if (segs.some(([p, q]) => segSegDist([ax, ay], [bx, by], p, q) < 2)) return;
        best = { cost, box, t, leader: { x1: ax, y1: ay, x2: bx, y2: by } };
      });
    }
  }
  if (!best) return null;
  const { box, t, leader } = best;
  // The text leans towards its dot, as FT labels do: right-aligned when the dot is right of the box's middle.
  const anchor = t.c.cx > (box.x0 + box.x1) / 2 ? 'end' : 'start';
  return { lines, x: anchor === 'end' ? box.x1 : box.x0, b1: box.y0 + GUIDE_ASC, anchor, box, leader, targetId: t.c.p.id };
}

// The popup's strip (ТЗ v3 Г.1): the same answers as the chart, small, without axes, grid or labels. X by time as in
// the chart (minimum step 14, the latest at the right end); Y by place, 1st at the top, answers without a place on a
// thin tinted lane at the bottom. A pure function of the points (in time order), the box width and the phone flag.
const STRIP_G = 14;
export function stripLayout(points, { width, narrow = false } = {}) {
  const W = Math.round(clamp(width || 600, 200, 900));
  const H = narrow ? 48 : 56;
  const lo = 10, hi = W - 10; // the current answer's ring (r 8 and its stroke) stays inside 0…W
  const lane = { top: H - 14, height: 12 };
  const { maxPos } = rankScale(points.map((p) => p.min_position));
  const y = (pos) => 8 + ((Math.min(pos, maxPos) - 1) / (maxPos - 1)) * (H - 22 - 8);
  const { cxs, mode, gap } = timeXs(points.map((p) => Date.parse(p.created_at)), lo, hi, STRIP_G);
  // Dots keep 1px between neighbours where they can, never under r 2.5 (then, past ~27 answers on a phone, dense
  // ones may touch); the open answer's dot is a little larger inside an ink ring; the tap circle is half the gap.
  const r = mode === 'fit' ? 4 : Math.max(2.5, Math.min(4, (gap - 1) / 2));
  const current = mode === 'fit' ? { r: 5, ringR: 8 } : { r: r + 1, ringR: r + 3 };
  const coords = points.map((p, i) => {
    const ranked = Number.isFinite(p.min_position) && p.min_position >= 1;
    return { p, i, cx: cxs[i], cy: ranked ? y(p.min_position) : H - 8, ranked, named: isNamed(p) };
  });
  const runs = [];
  let run = [];
  for (const c of coords) {
    if (c.ranked) run.push(c);
    else { runs.push(run); run = []; }
  }
  runs.push(run);
  return { W, H, lane, mode, gap, r, current, hitR: Math.min(gap / 2, 22), coords, runs: runs.filter((x) => x.length > 1) };
}

const LATEST_R = 7; // the latest dot's radius, also when the others are compressed
// Draws the chart (the note on it says no name since ТЗ v5 G 7). The returned svg carries
// `guideFallback`: null when the note is on the chart, else the note as one sentence, for a line under the chart.
// ТЗ v5 A.6: with `series` ([{ key, slot, shape, dash, label, points }], two or more assistants chosen) the chart
// draws them together (multiChart); onPick then gets the point and its series' key. ТЗ v6 §2: one assistant is drawn
// in its own colour, `slot` (series-<slot> on the svg; 1 when not given).
export function positionChart(points, onPick, width, { series = null, slot = 1 } = {}) {
  const narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 479px)').matches;
  // "Click" with a mouse, "Tap" on a touch screen, chosen once per drawing.
  const touch = !(typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches);
  const L = chartLayout(points, { width, narrow, touch, series });
  if (L.multi) return capped(multiChart(L, onPick, series, { touch }), L);
  const { W, H, gridR, lane, coords, dot, callout, guide } = L;
  const n = coords.length;
  const [w1, ...rest] = T.noPosition.split(' ');
  // An answer's number among all of them (the chart may draw only the latest ones: L.skipped).
  const label = (c, i) => pointLabel(c.p, L.skipped + i, L.total);

  const gs = coords.map((c, i) => svg('g', {
    class: `pt ${c.ranked || c.named ? 'pt-named' : 'pt-not'}${i === n - 1 ? ' pt-latest' : ''}`,
    tabindex: '0', role: 'button', 'data-id': c.p.id,
    'aria-label': label(c, i),
    onclick: () => onPick(c.p),
    onkeydown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(c.p); return; }
      // Arrows walk the answers in time order; Home and End jump to the first and the latest.
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      gs[clamp(to, 0, n - 1)].focus({ preventScroll: true });
    },
  },
  svg('circle', { class: 'ring', cx: c.cx, cy: c.cy, r: i === n - 1 ? dot.latestRingR : dot.ringR }),
  // The latest answer keeps its full size inside its ring when the others get smaller (review V9): it is G clear of
  // them, so it never touches one; CSS gives it the full hover size too (.pt-latest).
  svg('circle', { class: 'dot', cx: c.cx, cy: c.cy, r: i === n - 1 ? LATEST_R : c.ranked || c.named ? dot.r : dot.rNot }),
  svg('title', null, label(c, i))));

  // The note is aria-hidden: the points describe themselves (role=button, "Answer 3 of 7 …"); its words are read once,
  // on entering the chart, from #chart-guide-sr (hidden, next to the svg). Under the chart, the line is read as is.
  const chartEl = svg('svg', {
    class: `chart series-${slot}`, viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-labelledby': 'chart-title',
    'aria-describedby': guide ? 'chart-standfirst chart-guide-sr' : 'chart-standfirst',
  },
  // Grid and Y labels (in the gutter on the right): 1st, 5th, 10th …
  svg('g', { class: 'grid-layer', 'aria-hidden': 'true' },
    L.ticks.map((t) => [
      svg('line', { class: 'grid', x1: 0, x2: gridR, y1: t.y, y2: t.y }),
      svg('text', { class: 'axis', x: gridR + 8, y: t.y + 4, 'text-anchor': 'start' }, t.text),
    ])),
  // The lane for answers without a place, full width; its label in the gutter, on two lines, where no dot goes.
  svg('g', { class: 'lane-layer', 'aria-hidden': 'true' },
    svg('rect', { class: 'lane', x: 0, y: lane.top, width: W, height: lane.height }),
    svg('text', { class: 'lane-label', x: gridR + 8 },
      svg('tspan', { x: gridR + 8, y: lane.top + 13 }, `${w1} `),
      svg('tspan', { x: gridR + 8, y: lane.top + 27 }, rest.join(' ')))),
  // The latest label's leader, under the axis labels, the lines and the dots: an annotation, never data.
  svg('g', { class: 'leader-layer', 'aria-hidden': 'true' },
    svg('line', { class: 'leader', x1: callout.leader.x, x2: callout.leader.x, y1: callout.leader.y1, y2: callout.leader.y2 })),
  // X labels: date over time on one x
  svg('g', { class: 'x-labels', 'aria-hidden': 'true' },
    L.labels.map((l) => svg('text', { class: 'axis', x: l.x, y: H - 24, 'text-anchor': l.anchor },
      l.showDate ? svg('tspan', { class: 'axis-date', x: l.x }, l.date) : null,
      svg('tspan', { class: 'axis-time', x: l.x, dy: 14 }, l.time)))),
  // Lines under the dots
  svg('g', { class: 'lines', 'aria-hidden': 'true' },
    L.runs.filter((r) => r.length > 1).map((r) => svg('polyline', { class: 'line', points: r.map((c) => `${c.cx},${c.cy}`).join(' ') }))),
  // ТЗ v4 2.4: the note, over the lines and under the tap targets; it never catches the pointer (CSS), so a press on it
  // reaches whatever is under it.
  guide ? svg('g', { class: 'guide', 'aria-hidden': 'true', 'data-target': guide.targetId },
    svg('line', { class: 'guide-leader', x1: guide.leader.x1, y1: guide.leader.y1, x2: guide.leader.x2, y2: guide.leader.y2 }),
    svg('text', { class: 'guide-text', x: guide.x, y: guide.b1, 'text-anchor': guide.anchor },
      guide.lines.map((l, i) => svg('tspan', { x: guide.x, dy: i ? GUIDE_LINE : 0 }, l.text)))) : null,
  // Tap targets: a 44px circle per answer, all in one layer under the dots, so tapping a visible dot always
  // opens that dot's answer and the larger areas only catch taps on empty space — the nearest answer's (review F3).
  svg('g', { class: 'hits', 'aria-hidden': 'true' },
    coords.map((c) => svg('circle', { class: 'hit', cx: c.cx, cy: c.cy, r: 22, onclick: (e) => onPick(nearest(e, c, coords).p) }))),
  gs,
  svg('g', { class: 'callout', 'aria-hidden': 'true' },
    svg('text', { x: callout.x, y: callout.y, 'text-anchor': 'end' }, callout.text)));
  // Many answers: smaller dots. Set through the CSSOM (the CSP allows no style attributes); without them CSS falls
  // back to r 9 on hover and a 2px stroke.
  if (L.mode === 'compressed') {
    for (const [k, v] of [['--r-hover', dot.rHover], ['--r-hover-not', dot.rHoverNot], ['--dot-sw', dot.sw]]) chartEl.style.setProperty(k, `${v}px`);
  }
  const k = coords.filter((c) => c.named).length;
  chartEl.guideFallback = guide ? null : guideLines(k, n, touch).map((l) => l.text).join(' ');
  return capped(chartEl, L);
}

// Review H1/F1: how many answers the chart left out (the earliest), for the line under it.
const capped = (chartEl, L) => {
  chartEl.capped = L.skipped ? { shown: L.total - L.skipped, total: L.total } : null;
  return chartEl;
};

// Review F3: a press on the tap areas goes to the answer nearest to it (the areas of close answers overlap, and the one
// drawn last used to win). Without a pointer position (a scripted click) it is the area's own answer.
function nearest(e, own, coords) {
  const svgEl = e.currentTarget?.ownerSVGElement;
  const m = svgEl?.getScreenCTM?.();
  if (!m || (!e.clientX && !e.clientY)) return own;
  const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
  return coords.reduce((best, c) => (Math.hypot(c.cx - at.x, c.cy - at.y) < Math.hypot(best.cx - at.x, best.cy - at.y) ? c : best), own);
}

// ТЗ v5 A.6: two or more assistants. Layers: grid → lane → axis labels → every series' line → the note → tap targets
// → paper halos → the points (in time order, the one row the arrows walk). Each point: g.pt (data-id, data-series,
// data-shape, pt-named / pt-not) with its focus ring, its shape at rest (.dot) and the same shape at its hover size
// (.dot-hover, shown on hover and keyboard focus by CSS). A paper halo under each shape breaks another series' line
// passing under it. ТЗ v6 §2: each point and line carries its assistant's series-<slot>: filled in that colour = named,
// hollow with that colour = not named; the colour, the shape and the dash say whose answer it is (the accent is never
// on a mark). No "Latest" label and no latest ring.
function multiChart(L, onPick, series, { touch }) {
  const { W, H, gridR, lane, coords, dot, guide } = L;
  const n = coords.length;
  const [w1, ...rest] = T.noPosition.split(' ');
  const full = (c) => c.ranked || c.named;
  const labelOf = (c) => T.pointLabelOf(series[c.s].label || T.assistant, c.si + 1, c.si_n, c.si === c.si_n - 1,
    fmtWhen(c.p.created_at, { year: true }), zoneText(c.p.created_at), resultShort(c.p));
  const pick = (c) => () => onPick(c.p, series[c.s].key);
  const pickNear = (c) => (e) => { const to = nearest(e, c, coords); onPick(to.p, series[to.s].key); };
  const gs = coords.map((c, i) => {
    const r = full(c) ? dot.r : dot.rNot;
    const rh = full(c) ? dot.rHover : dot.rHoverNot;
    const label = labelOf(c);
    return svg('g', {
      class: `pt pt-multi series-${series[c.s].slot ?? 1} ${full(c) ? 'pt-named' : 'pt-not'}`, tabindex: '0', role: 'button', 'data-id': c.p.id,
      'data-series': series[c.s].key, 'data-shape': c.shape, 'aria-label': label,
      onclick: pick(c),
      onkeydown: (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(c)(); return; }
        // Arrows walk all the answers in the one time order, whoever gave them; Home and End the first and the latest.
        const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        gs[clamp(to, 0, n - 1)].focus({ preventScroll: true });
      },
    },
    svg('circle', { class: 'ring', cx: c.cx, cy: c.cy, r: c.ringR }),
    svg('path', { class: 'dot', d: shapePath(c.shape, c.cx, c.cy, r), 'data-cx': c.cx, 'data-cy': c.cy, 'data-r': r }),
    svg('path', { class: 'dot-hover', d: shapePath(c.shape, c.cx, c.cy, rh), 'data-r': rh }),
    svg('title', null, label));
  });
  const chartEl = svg('svg', {
    class: 'chart chart-multi', viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-labelledby': 'chart-title',
    'aria-describedby': guide ? 'chart-compare chart-guide-sr' : 'chart-compare',
  },
  svg('g', { class: 'grid-layer', 'aria-hidden': 'true' },
    L.ticks.map((t) => [
      svg('line', { class: 'grid', x1: 0, x2: gridR, y1: t.y, y2: t.y }),
      svg('text', { class: 'axis', x: gridR + 8, y: t.y + 4, 'text-anchor': 'start' }, t.text),
    ])),
  svg('g', { class: 'lane-layer', 'aria-hidden': 'true' },
    svg('rect', { class: 'lane', x: 0, y: lane.top, width: W, height: lane.height }),
    svg('text', { class: 'lane-label', x: gridR + 8 },
      svg('tspan', { x: gridR + 8, y: lane.top + 13 }, `${w1} `),
      svg('tspan', { x: gridR + 8, y: lane.top + 27 }, rest.join(' ')))),
  svg('g', { class: 'x-labels', 'aria-hidden': 'true' },
    L.labels.map((l) => svg('text', { class: 'axis', x: l.x, y: H - 24, 'text-anchor': l.anchor },
      l.showDate ? svg('tspan', { class: 'axis-date', x: l.x }, l.date) : null,
      svg('tspan', { class: 'axis-time', x: l.x, dy: 14 }, l.time)))),
  // Each series' line in its assistant's colour and dash (never the accent: that is "your business"), on a paper
  // casing (review M2): where two assistants' lines cross or run together, the later one is drawn clear of the other
  // instead of both dash patterns making one garbled stroke.
  svg('g', { class: 'lines', 'aria-hidden': 'true' },
    L.runs.filter((r) => r.length > 1).map((r) => {
      const st = series[r[0].s];
      const pts = r.map((c) => `${c.cx},${c.cy}`).join(' ');
      return [svg('polyline', { class: 'line-casing', points: pts }),
        svg('polyline', { class: `line line-multi series-${st.slot ?? 1}`, 'data-series': st.key, 'stroke-dasharray': st.dash || null, points: pts })];
    })),
  guide ? svg('g', { class: 'guide', 'aria-hidden': 'true', 'data-target': guide.targetId },
    svg('line', { class: 'guide-leader', x1: guide.leader.x1, y1: guide.leader.y1, x2: guide.leader.x2, y2: guide.leader.y2 }),
    svg('text', { class: 'guide-text', x: guide.x, y: guide.b1, 'text-anchor': guide.anchor },
      guide.lines.map((l, i) => svg('tspan', { x: guide.x, dy: i ? GUIDE_LINE : 0 }, l.text)))) : null,
  svg('g', { class: 'hits', 'aria-hidden': 'true' },
    coords.map((c) => svg('circle', { class: 'hit', cx: c.cx, cy: c.cy, r: 22, onclick: pickNear(c) }))),
  // The halos in their own layer, under every point: a halo never covers another point, only the lines under it.
  svg('g', { class: 'halos', 'aria-hidden': 'true' },
    coords.map((c) => svg('path', { class: `halo ${full(c) ? 'halo-named' : 'halo-not'}`, d: shapePath(c.shape, c.cx, c.cy, full(c) ? dot.r : dot.rNot) }))),
  gs);
  if (L.mode === 'compressed') {
    for (const [k, v] of [['--r-hover', dot.rHover], ['--r-hover-not', dot.rHoverNot], ['--dot-sw', dot.sw]]) chartEl.style.setProperty(k, `${v}px`);
  }
  const k = coords.filter((c) => c.named).length;
  chartEl.guideFallback = guide ? null : guideLines(k, n, touch).map((l) => l.text).join(' ');
  return chartEl;
}

// "Answer 3 of 7, 20 Oct 2026, 15:57 (GMT+3): named 3rd": the same text for aria-label and the native tooltip.
const zoneText = (iso) => zoneName(iso) || T.localTime;
const pointLabel = (p, i, n) => T.pointLabel(i + 1, n, i === n - 1, fmtWhen(p.created_at, { year: true }), zoneText(p.created_at), resultShort(p));

// The key over the chart: what filled and hollow dots mean. What to do with the dots is said on the chart itself (the
// note). No aria-describedby on the points: a screen reader would read it after every one of them, and role=button
// already says a point can be pressed. ТЗ v6 §2: `slot` (one assistant) draws the key in that assistant's colour;
// null (two or more) keeps it neutral: whose colour is whose is said once, by the icons of the table over the chart.
function chartKey(slot = null) {
  return h('div', { class: slot ? `chart-key series-${slot}` : 'chart-key' },
    h('p', { class: 'legend' },
      h('span', { class: 'legend-item' }, h('span', { class: 'legend-dot legend-named', 'aria-hidden': 'true' }), T.legendNamed),
      h('span', { class: 'legend-item' }, h('span', { class: 'legend-dot legend-not', 'aria-hidden': 'true' }), T.legendNotNamed)));
}
// ТЗ v4 4 / review V6: what the answers add up to, from the points already loaded ("Usually 3rd · Best 1st · Answers on
// 4 days"), as a quiet line under the finding; none for one answer. Each piece stays whole: the line breaks only after
// a "·". Read in order (it is visible), and again at the end of #chart-summary.
// ТЗ v5 D.1: `more` ("Who else gets named") on the right of the same line; with one answer (no statistics) the line
// holds it alone.
const chartStats = (pieces, more = null) => (pieces.length || more ? h('p', { id: pieces.length ? 'chart-stats' : null, class: 'chart-stats' },
  pieces.length ? h('span', { class: 'stats-text' }, pieces.map((piece, i) => [i ? ' · ' : '', h('span', { class: 'stat' }, piece)])) : null,
  more) : null);
// The note's words where the chart can't hold them (a line under the svg, read as is), or, when the note is on the
// chart, the same words for screen readers (hidden; the svg's aria-describedby reads them once).
const guideNote = (svgEl, k) => (svgEl.guideFallback
  ? h('p', { class: 'chart-guide-fallback' }, svgEl.guideFallback)
  : h('p', { id: 'chart-guide-sr', hidden: true }, guideSr(k)));

// Р1/Р2: the latest answer, from its point only (when, the result) and what the popup holds, with one action. The
// assistant is not named (ТЗ v3 A): its tab is pressed right above. Nothing is fetched here: GET
// /analytics_data/<id>.json goes only on the press, through the same openAnswer and snapshot as the latest dot. No
// hover or focus handlers, no live region (the standfirst has it).
function latestPreview(latest, onOpen) {
  return h('div', { id: 'latest-preview', class: 'latest-preview' },
    h('div', { class: 'latest-text' },
      // Lines may break only after a "·": the time and the result stay whole.
      h('p', { id: 'latest-meta', class: 'latest-meta' },
        h('span', { class: 'latest-label' }, T.latestLabel), ' · ',
        h('time', { class: 'latest-when', datetime: text(latest.created_at) }, fmtWhen(latest.created_at)), ' · ',
        h('span', { class: 'latest-tail' }, h('strong', { class: 'latest-result' }, resultShort(latest)))),
      ),
    h('button', { type: 'button', id: 'latest-action', class: 'link latest-action', 'aria-describedby': 'latest-meta', onclick: onOpen },
      T.readLatest));
}

// The full answer of the popup and of its PDF (ТЗ v3 В.1, Е.3). Owner's decision 78, second step (build 55-37; a
// nightly answer has a table, c:626, and headings and lists, c:637): drawn from its Markdown by mdView in line mode,
// text-only: real tables, headings by the AI's level under the column's own h3 "Full answer" (# → h4), lists with the
// AI's numbers, rules, **bold** and `code`. Every line stays one .answer-line block, each table row too (the header
// row with them), so a mention is still found and highlighted line by line (showMention) and the search marks inside
// the lines (runFind, a row cell by cell). "Copy answer" writes plainAnswer() (texts.js): the same lines as text.
// answerLines() stays the line model of the maps and the rivals.
function answerText(raw) {
  return mdView(mdBlocks(raw), { headBase: 4, lines: true });
}

// Owner's decision 78 (11 Nov 2026): an AI text (response_text) drawn from its Markdown, text-only. mdView takes the
// data tree of mdBlocks() in texts.js (headings, paragraphs, lists, tables, rules; the runs of mdInline(): plain,
// **bold**, `code`; c:626, c:637, c:887) and builds it with h(): every word goes in as a text node, nothing is parsed
// as markup, so links, URLs and HTML tags stay the text they are, and a lone * stays a star. First for the new blocks
// (summary, why, follow-ups); since build 55-37 also the answer popup and its PDF (answerText(), in line mode).
// - Headings: `headBase` is the tag of the text's top heading, so the AI's headings sit under the dialog's own h2 (# →
//   h3, ## → h4…, none past h6; a text whose top is "##" starts at h3 too, review of P5: no level skipped under the
//   dialog's head); the look follows the AI's level (.md-h1 … .md-h6). A heading with no text is left out.
// - Paragraphs: every line stays a line (a <br> between them, as the popup always kept the AI's lines; a hard break
//   too).
// - Lists: ul / ol, nested as written; an ordered item keeps its own number (li value: a list that goes on after a
//   paragraph with "4." shows 4, c:637).
// - Tables: thead / tbody, th scope=col, a column's alignment by class (CSP style-src 'self': no style attribute).
//   Each sits in its own box that scrolls sideways (role=region, in the Tab order, named "Table" or "Table 1 of 2"),
//   so the page never does; in an AI text in another language the box is lang="en" (its name is the page's English)
//   and the table inside takes the text's language back.
// - The container's lang comes from langOf (a screen reader reads the text with the right voice).
// - `lines` (line mode, build 55-37: the answer popup and its PDF, answerText()): every line is an .answer-line block,
//   so the popup finds, marks and highlights the text line by line as before: a heading, each line of a paragraph (a
//   span each, no <br>), each table row (the header row too). A list item's first line carries the marker drawn
//   before it (data-mark "4." or "•"), so findMention still knows a numbered item ("3." for position 3). A rule is no
//   line (no words).
export function mdView(blocks, { headBase = 3, lines = false } = {}) {
  const tree = Array.isArray(blocks) ? blocks : [];
  const lang = langOf(mdWords(tree));
  const tables = mdTableCount(tree);
  const top = mdTopLevel(tree);
  const line = lines ? 'answer-line' : null;
  let table = 0;
  const runs = (list) => list.map((r) => {
    const t = r.code ? h('code', null, r.text) : r.text;
    return r.strong ? h('strong', null, t) : t;
  });
  const item = (b, it) => {
    const li = h('li', { value: b.ordered ? it.number : null }, draw(it.blocks));
    const first = lines ? li.querySelector('.answer-line') : null;
    if (first && !first.hasAttribute('data-mark')) first.dataset.mark = b.ordered ? `${it.number}.` : '•';
    return li;
  };
  const draw = (list) => list.map((b) => {
    if (b.type === 'heading') {
      if (!mdRunsText(b.runs).trim()) return null;
      return h(`h${Math.min(6, Math.max(1, headBase + b.level - top))}`, { class: lines ? `md-h${b.level} answer-line` : `md-h${b.level}` }, runs(b.runs));
    }
    if (b.type === 'paragraph') {
      return h('p', null, lines ? b.lines.map((l) => h('span', { class: line }, runs(l.runs))) : b.lines.map((l, i) => [i ? h('br') : null, runs(l.runs)]));
    }
    if (b.type === 'list') return h(b.ordered ? 'ol' : 'ul', null, b.items.map((it) => item(b, it)));
    if (b.type === 'rule') return h('hr');
    if (b.type !== 'table') return null;
    table += 1;
    const align = (i) => (b.align[i] ? `md-${b.align[i]}` : null);
    return h('div', { class: 'md-table', role: 'region', tabindex: '0', 'aria-label': T.mdTable(table, tables), lang: lang && 'en' },
      h('table', { lang },
        h('thead', null, h('tr', { class: line }, b.head.map((cell, i) => h('th', { scope: 'col', class: align(i) }, runs(cell))))),
        b.rows.length ? h('tbody', null, b.rows.map((row) => h('tr', { class: line }, row.map((cell, i) => h('td', { class: align(i) }, runs(cell)))))) : null));
  });
  return h('div', { class: 'md', lang }, draw(tree));
}
// The words of a tree, for langOf (which counts letters only, so how they are joined does not matter), how many tables
// it has and the level of its top drawn heading (one with text; 6 when there is none), those inside list items too.
const mdRunsText = (list) => list.map((r) => r.text).join('');
const mdWords = (blocks) => blocks.map((b) => {
  if (b.type === 'heading') return mdRunsText(b.runs);
  if (b.type === 'paragraph') return b.lines.map((line) => mdRunsText(line.runs)).join('\n');
  if (b.type === 'list') return b.items.map((it) => mdWords(it.blocks)).join('\n');
  if (b.type === 'table') return [b.head, ...b.rows].map((row) => row.map(mdRunsText).join('\t')).join('\n');
  return '';
}).join('\n');
const mdTableCount = (blocks) => blocks.reduce((n, b) => n + (b.type === 'table' ? 1
  : b.type === 'list' ? b.items.reduce((m, it) => m + mdTableCount(it.blocks), 0) : 0), 0);
const mdTopLevel = (blocks) => blocks.reduce((n, b) => Math.min(n, b.type === 'heading' && mdRunsText(b.runs).trim() ? b.level
  : b.type === 'list' ? b.items.reduce((m, it) => Math.min(m, mdTopLevel(it.blocks)), 6) : 6), 6);

// rankedMentions() and oursOf() live in texts.js (pure): the popup, the report and the competitors share them.

// "21 Oct 2026, 22:16 (BST)": the popup's and the point labels' long form, with the viewer's zone.
const whenLong = (iso) => { const w = fmtWhen(iso, { year: true }); return w && `${w} (${zoneText(iso)})`; };
// "a · b · c" from the parts that have a value.
const dotted = (parts) => parts.filter(Boolean).flatMap((part, i) => (i ? [' · ', part] : [part]));

// Е.5: print() that took this long was a dialog that blocked until it closed (desktop browsers): printing is over.
const PRINT_BLOCKED_MS = 500;

// Е.3: the print-only report, built from text like the popup. `rows`: [{ p, i, r }] newest first, where i is the
// answer's place in the assistant's whole row of `n` and r its detail (none: it couldn't be loaded). One answer has
// no cover; 7, 14 or all have one: what, who, the period, when it was made, and a one-line-per-answer table.
// Hidden on screen (CSS and aria-hidden); in print, while html has .print-report, it is all there is.
// Build 55-39 P2 (owner's question 4, accepted on 13 Nov 2026): `kind` 'thread' ("This answer and its follow-ups") is
// one answer as 'this', then `thread`, its follow-ups as the popup's line has them (followUps rows), after its full
// answer; `leftOut` (Last N / All N) puts "Follow-up questions are not included." on the cover. `llms` (GET /llms) names
// a reply's assistant by its llm_id, as the popup does (else the answer's).
// Build 55-41, step 3 (contract 1.6.0, c:1044; judgement call 55-41): a geo question says "Asked from Trafalgar Square"
// (no map link on paper): one answer, a line under its question title (askedPoint: the answer's own question, else the
// page's, as the popup's head); several, after the question on the cover (the page's question, as the cover's text).
function buildReport({ place, offering, question, llm, kind, k, n, rows, now, days = null, thread = null, leftOut = false, llms = [] }) {
  const single = kind === 'this' || kind === 'thread';
  const name = text(place?.title).trim();
  const offer = text(offering?.title).trim();
  const q = (r) => text(r?.question?.text).trim() || text(question?.text).trim();
  const geo = (r) => askedFromText(askedPoint(r?.question, question));
  const quoted = (s) => s && `“${s}”`;
  const product = productName(llm);
  const newest = rows[0].p, oldest = rows.at(-1).p;
  const fact = (dt, dd) => [h('dt', null, dt), h('dd', null, dd)];
  // ТЗ v4 4.3: the answers of this report (its period), in time order, from their points: an answer left out (not
  // loaded) still counts, as the statistics need its point only.
  const pts = rows.slice().sort((a, b) => a.i - b.i).map((row) => row.p);
  const summary = [T.reportNamedOf(pts.filter(isNamed).length, pts.length), ...statsPieces(answerStats(pts))].join(' · ');
  const cover = single ? null : h('div', { class: 'pr-cover' },
    h('h1', null, T.reportTitle(name)),
    h('dl', { class: 'pr-facts' },
      offer && fact(T.metaOffer, offer), fact(T.metaQuestion, [quoted(q(null)), geo(null) ? ` · ${geo(null)}` : null]), fact(T.assistant, assistantText(llm)),
      fact(T.reportPeriod, `${fmtWhen(oldest.created_at, { year: true })} – ${fmtWhen(newest.created_at, { year: true })}`),
      // ТЗ v5 B.3: the answers of the chart's period ("All 5 · last 7 days").
      fact(T.reportAnswers, T.reportPeriodScope(T.reportScope(kind, kind === 'last' ? k : rows.length), days)),
      fact(T.reportSummary, summary),
      fact(T.reportGenerated, whenLong(now))),
    leftOut ? h('p', { class: 'pr-cover-note' }, T.reportNoFollowUps) : null,
    h('table', { class: 'pr-summary' },
      h('thead', null, h('tr', null, h('th', { scope: 'col' }, T.reportAnswer), h('th', { scope: 'col' }, T.reportAnswered), h('th', { scope: 'col' }, T.reportResult))),
      // A row whose answer couldn't be loaded says it is not in the report (review F11).
      h('tbody', null, rows.map(({ p, i, r }) => h('tr', r ? null : { class: 'pr-row-missing' },
        h('td', null, T.reportRow(i + 1, n)), h('td', null, fmtWhen(p.created_at, { year: true })),
        h('td', null, resultShort(p), r ? null : [' · ', h('span', { class: 'pr-excluded' }, T.reportNotIncluded)]))))),
    h('p', { class: 'pr-zone' }, T.chartZone(zonesOf(rows.map(({ p }) => p.created_at)))));
  // Each section says whose answer it is (review F7): one answer has the business, offer and assistant over the
  // question as its title; in a report of several, every section repeats the business and the assistant, so a page
  // read on its own still says whether it is ChatGPT or Claude.
  const answer = ({ p, i, r }) => {
    const head = single
      ? [h('p', { class: 'pr-context' }, dotted([name, offer, assistantText(llm)])), h('h1', { class: 'pr-question' }, quoted(q(r))),
        geo(r) ? h('p', { class: 'pr-geo' }, geo(r)) : null]
      : [h('p', { class: 'pr-kicker' }, dotted([name, assistantText(llm)]))];
    head.push(h('h2', null, T.reportAnswerHead(i + 1, n, whenLong(p.created_at))));
    if (!r) return h('section', { class: 'pr-answer pr-failed' }, head, h('p', { class: 'pr-missing' }, T.pdfMissing));
    const mentions = rankedMentions(r);
    // L-2g: one row per place, websites and apps left out (a line says how many).
    const { rows: placesRows, hidden: hiddenSites } = answerPlaces(mentions, oursOf(p, mentions, place));
    const result = resultShort(p);
    return h('section', { class: single ? 'pr-answer pr-single' : 'pr-answer' }, head,
      h('p', { class: 'pr-result' }, T.yourResult(result)),
      result === T.statusNamed ? h('p', { class: 'pr-note' }, T.notRankedNote(product)) : null,
      findingsList(r, 'pr-findings', (list) => [h('h3', null, T.findingsTitle), list]),
      h('h3', null, T.hotelsNamed, placesRows.length ? T.count(placesRows.length) : null),
      placesRows.length
        ? h('ol', { class: 'pr-mentions' }, placesRows.map(({ m, all, ours: mine, title, alsoWritten, quote }) => h('li', { class: mine ? 'pr-mention pr-ours' : 'pr-mention' },
          h('p', { class: 'pr-name' }, m.position != null ? `${m.position}. ` : '– ',
            h(mine ? 'strong' : 'span', null, title), mine ? [' — ', h('span', { class: 'pr-tag' }, T.yourHotel)] : null),
          alsoWritten.length ? h('p', { class: 'pr-also' }, T.alsoWritten(alsoWritten)) : null,
          all.length > 1 ? h('p', { class: 'pr-also' }, T.mentionedAgain(all.length)) : null,
          quote ? h('blockquote', { class: 'pr-quote' }, quoted(quote)) : null)))
        : h('p', null, T.noHotelsNamed),
      hiddenSites ? h('p', { class: 'pr-hidden' }, T.hiddenSites(hiddenSites)) : null,
      h('h3', null, T.fullAnswerTitle),
      text(r.response_text) !== '' ? h('div', { class: 'pr-text' }, answerText(r.response_text)) : h('p', null, T.noAnswerText),
      kind === 'thread' && thread?.length ? followUpsReport(thread) : null);
  };
  // The follow-ups in the popup's words (the design spec's, approved on 13 Nov 2026): the section line "Follow-ups · 2"
  // with "Not checked for businesses · not on the chart", then each turn: "Follow-up 1 · 10 Nov 2026, 11:16 (GMT)" (its
  // created_at, or the press's browser clock "today, 14:22 (this session)" for a reply received here and not read back
  // yet; "newest" on the last), the question as typed, "Reply from ChatGPT · gpt-4o", the reply from its Markdown.
  const followUpsReport = (items) => h('section', { class: 'pr-thread' },
    h('h3', null, `${T.chatSection} · ${items.length}`),
    h('p', { class: 'pr-thread-note' }, T.chatSectionNote),
    h('ol', { class: 'pr-turns' }, items.map((x, i) => {
      const when = (typeof x.created_at === 'string' && whenLong(x.created_at)) || (x.at ? T.chatSessionTime(timeOf(new Date(x.at))) : '');
      const who = (Number.isInteger(x.llm_id) && llms.find((l) => l.id === x.llm_id)) || llm;
      return h('li', { class: 'pr-turn' },
        h('h4', null, dotted([T.chatTurn(i + 1), when, i === items.length - 1 ? T.chatNewest : null])),
        h('p', { class: 'pr-asked', lang: langOf(text(x.request_text)) }, text(x.request_text)),
        h('p', { class: 'pr-by' }, T.chatReplyFrom(llmLabel(who))),
        text(x.response_text).trim() ? h('div', { class: 'pr-text' }, mdView(mdBlocks(x.response_text), { headBase: 5, lines: true }))
          : h('p', null, T.chatNoReply));
    })));
  return h('section', { id: 'print-report', 'aria-hidden': 'true' }, cover, rows.map(answer));
}

// tz-1.3.0 §D: the answer's findings as a list (`ul.<cls>`, one li per finding, its text as it came, `lang` by
// langOf), handed to `wrap` for its heading; null when the answer has none.
function findingsList(r, cls, wrap) {
  const list = findingsOf(r);
  return list.length ? wrap(h('ul', { class: cls }, list.map((f) => h('li', { lang: langOf(f) }, f)))) : null;
}

// The answer behind a point, in a popup (contract 1.3.0: "отображаем во всплывающем окне"), ТЗ v3 Б–Д. On top: the
// head, the assistant tabs (Д, two or more active assistants) and the strip of this question's answers (Г), walked
// with ‹ ›, ←/→ or a press on a dot. Then, for the whole width: what it is (business · offer · question, then
// assistant · time) and the result, both from the chart's snapshot and the point, shown at once. Under it two
// columns that scroll on their own: on the left whom the AI named and how (ranked, with its words), on the right
// its full answer. A phone or a small window reads them as one column, the list first.
// Requests: GET /analytics_data/<id>.json only for the answer an explicit action opens (the point that opened the
// popup, an arrow, a strip dot, an assistant tab), never on hover or focus, never ahead; GET /analytics_data.json
// for another assistant's answers on its tab, the same call the page makes. ТЗ v5 §1: both go into the page's
// memory (`mem`, the analytics screen's), so going back, opening the same answer again, a tab whose answers the page
// already has, and the PDF ask nothing again. The page itself never changes: no sync, no address change.
// `points`: this assistant's points as the chart drew them (created_at, then id; the period's, ТЗ v5 B.3);
// `activeLlms`: from GET /llms; `days`/`now`: the chart's period and the moment it ends, for the other tabs.
function openAnswer(point, snap, points = [point], activeLlms = [], mem = newMem(), { days = null, now = Date.now(), llms = activeLlms } = {}) {
  // One popup at a time. Removed now, not on its async "close" event, so two #answer-title never coexist.
  const old = document.querySelector('dialog.answer-dialog');
  if (old) { old.close(); old.remove(); }
  const opener = document.activeElement !== document.body ? document.activeElement : null;
  const { place, offering, question } = snap;
  if (!points.some((p) => p.id === point.id)) points = [point];
  // Б.6: the popup's own memory, gone with it (no storage). `seq` tells a late answer from the current one, `llmSeq`
  // a late list of answers from the current tab; `details` and `pointsByLlm` keep what a press loaded; `inflight`
  // lets a press on an answer that is still on its way wait for that request instead of sending another.
  // `mode`: 'points' (an answer is open), 'loading' (another assistant's answers on their way), 'empty', 'error'.
  const state = {
    llm: snap.llm, points, index: points.findIndex((p) => p.id === point.id), seq: 0, llmSeq: 0, mode: 'points',
    details: mem.details, inflight: mem.inflight, pointsByLlm: new Map([[snap.llm?.id, points]]), failed: false,
    tRef: Date.parse(point.created_at),
  };
  // Е.2: the PDF being prepared (null when none: one at a time), and its run number; a late detail of a cancelled
  // run is kept in memory but changes nothing else.
  let prep = null;
  let prepRun = 0;
  // Е.2: the navigation waits while a PDF is being prepared. A follow-up on its way no longer holds it (the design spec
  // accepted on 13 Nov 2026: "Navigation stays free"; only Save as PDF waits, for the answer whose reply is awaited).
  const navLocked = () => !!prep;
  // Closed, whichever way (Close, the backdrop, Esc, leaving the screen): `open` turns false at once, while the
  // "close" event (which bumps prepRun and removes the popup) comes a task later. Nothing more is sent or drawn
  // after either (review C1).
  const gone = () => !dialog.isConnected || !dialog.open;
  const current = () => (state.mode === 'points' ? state.points[state.index] : null);
  const product = () => productName(state.llm);

  // Б.3: what it is and the result. The question and the time may improve once the answer has come; without an
  // open answer (an assistant with none) the line names the assistant only and the result is hidden.
  // ТЗ v5 G 14/15: the assistant is said once on screen and the time once. With the tabs (two or more assistants) the
  // pressed tab names it and the title is "Answer" (its accessible name keeps "from ChatGPT"); without them the title
  // names it in full. The time is the position's ("Answer 4 of 5 (latest) · 22 Oct, 01:01"), its zone read after it.
  const title = h('h2', { id: 'answer-title' });
  const showTitle = () => replace(title, activeLlms.length > 1
    ? [T.answerTitleShort, h('span', { class: 'sr-only' }, T.answerFrom(product()).slice(T.answerTitleShort.length))]
    : T.answerFrom(assistantText(state.llm)));
  showTitle();
  const what = h('p', { class: 'headline-what' });
  // Build 55-41, step 3 (contract 1.6.0: "если в questions присутствует point - тип запроса был "гео"", c:1044; judgement
  // call 55-41): a geo question's "Asked from Trafalgar Square" under the line that names it, with "Map ↗" (pointLink:
  // Google Maps for its lat,lng in a new tab; the popup asks nothing for it). The point is the answer's own question's
  // (GET /analytics_data/:id, now the full object, c:1108-1140), else, before it has come or without one, the page's
  // (askedPoint); drawn again only when it changes, so a focused "Map ↗" keeps the focus while the answer loads.
  const geoLine = h('p', { class: 'headline-geo', hidden: true });
  let geoKey = '';
  const ours = h('p', { class: 'dialog-ours' });
  const note = h('p', { class: 'not-ranked-note' });
  // The follow-up chat's jump link at the end of the verdict line (followUpBlock fills it; shown only while the
  // composer is in the flow).
  const jumpBox = h('div', { class: 'chat-jump-box', hidden: true });
  const headline = h('div', { class: 'answer-headline' }, what, geoLine, ours, jumpBox);
  const showHead = (p, r) => {
    const q = text(r?.question?.text).trim() || text(question?.text).trim();
    replace(what, dotted([text(place?.title).trim(), text(offering?.title).trim(), q && h('span', { class: 'q' }, q)]));
    const point = askedPoint(r?.question, question);
    const geo = askedFromText(point);
    const key = geo && `${geo}\n${pointMapsUrl(point)}`;
    if (key !== geoKey) {
      geoKey = key;
      replace(geoLine, geo ? [h('span', { class: 'headline-geo-words' }, geo), ' ', pointLink(point)] : null);
      geoLine.hidden = !geo;
    }
    ours.hidden = !p;
    if (!p) { note.remove(); return; }
    const result = resultShort(p);
    ours.textContent = T.yourResult(result);
    note.textContent = T.notRankedNote(product());
    if (result === T.statusNamed) ours.after(note); else note.remove();
  };
  showHead(current(), null);

  // Б.2: the two columns. Their titles stay while the answer loads; the text column is focusable, so a keyboard
  // can scroll it even when it holds no link.
  const listBody = h('div', { class: 'answer-list' });
  const textBody = h('div', { class: 'answer-full' });
  // ТЗ v5 E.1: each column's title row ends with the link that copies that column: the summary on the left, the
  // full answer on the right. The label sits in a span: "Copied" replaces it for 2 s, and the button keeps the width
  // of its own label (CSS draws an invisible copy of data-label in the same cell), so nothing moves.
  const copyBtn = (label, cls, onclick) => h('button', { type: 'button', class: `link copy-btn ${cls}`, 'data-label': label, onclick },
    h('span', { class: 'copy-label' }, label));
  // Build 55-39 P2 (owner's questions 4 and 15/16): "Copy list" on the left (it was "Copy summary"; the class stays);
  // on the right "Copy answer", or "Copy original answer" while the answer has follow-ups (followUpBlock says so through
  // setAnsLabel); each reply has its own "Copy reply" (copyReply, handed to followUpBlock).
  const copySumBtn = copyBtn(T.copyList, 'copy-summary', () => copyNow('summary'));
  const copyAnsBtn = copyBtn(T.copyAnswer, 'copy-answer', () => copyNow('answer'));
  const setAnsLabel = (original) => {
    const label = original ? T.copyOriginal : T.copyAnswer;
    if (copyAnsBtn.dataset.label === label) return;
    const resting = copyAnsBtn.firstChild.textContent === copyAnsBtn.dataset.label;
    copyAnsBtn.dataset.label = label;
    if (resting) copyAnsBtn.firstChild.textContent = label;
  };
  const listTitle = h('h3', { id: 'answer-list-title', class: 'mentions-title' }, T.hotelsNamed);
  const listHead = h('div', { class: 'col-head' }, h('div', { class: 'col-title-row' }, listTitle, copySumBtn));
  // E.2: the search row under "Full answer", in the same head (sticky with it in two columns): the field, the count
  // ("2 of 5", read out politely) and ‹ ›. It searches what is already on screen: no request.
  const findInput = h('input', {
    type: 'search', class: 'find-input', 'aria-label': T.findLabel, placeholder: T.findPlaceholder,
    autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'find-count',
    oninput: () => runFind(), onkeydown: (e) => findKey(e), onkeyup: (e) => { if (e.key === 'Escape') findSwallow = false; },
  });
  const findCount = h('span', { id: 'find-count', class: 'find-count', 'aria-live': 'polite' });
  // Review UX13: ↑ ↓ (matches go up and down the text), never the ‹ › that walk the answers just above.
  const findStep = (step) => h('button', {
    type: 'button', class: `find-step ${step < 0 ? 'find-prev' : 'find-next'}`, 'aria-label': step < 0 ? T.findPrev : T.findNext,
    onclick: () => stepFind(step),
  }, h('span', { 'aria-hidden': 'true' }, step < 0 ? '↑' : '↓'));
  const findPrev = findStep(-1), findNext = findStep(1);
  const findRow = h('div', { class: 'find-row' }, findInput, findCount, findPrev, findNext);
  // The design spec (13 Nov 2026): with follow-ups the column's title counts them ("Answer and 1 follow-up"), "Follow-up
  // 1 ↓" or the jump links sit in `headLinks` (followUpBlock fills both; "Full answer" and nothing without them).
  const textTitle = h('h3', { id: 'answer-text-title', class: 'mentions-title' }, T.fullAnswerTitle);
  const headLinks = h('div', { class: 'chat-head-links' });
  const textHead = h('div', { class: 'col-head' },
    h('div', { class: 'col-title-row' }, textTitle, headLinks, copyAnsBtn),
    findRow);
  // tz-1.3.0 §D.2: the answer's findings at the top of the left column, before "Businesses named": in one column that
  // is under the result, above the list; in two it scrolls with the column while the list's head stays sticky.
  // Rebuilt with the list (showDetail); none (hidden) while an answer loads, after a failure, or when it has none.
  const findingsBox = h('section', { class: 'answer-findings', 'aria-labelledby': 'answer-findings-title', hidden: true });
  // The design spec (13 Nov 2026): while the answer has follow-ups, the left column says it describes the original only.
  const kicker = h('div', { class: 'chat-kicker', hidden: true },
    h('p', { class: 'mentions-title chat-kicker-title' }, T.chatKicker), h('p', { class: 'chat-kicker-note' }, T.chatKickerNote));
  // Owner's question 14 (accepted on 13 Nov 2026; board ChatCase1): the quiet line at the bottom of the left column, on
  // every answer, plain text (the address is not a link); kept at the column's bottom in two columns (styles.css).
  const wrongLine = h('p', { class: 'answer-wrong' }, T.answerWrong);
  const listCol = h('section', { class: 'answer-col answer-col-list', 'aria-labelledby': 'answer-list-title' }, kicker, findingsBox, listHead, listBody, wrongLine);
  // Owner's decision 80 reshaped by the design spec (13 Nov 2026): the follow-up chat under the original, in the same
  // column but outside textBody (the original's lines), so the mention's plates, Copy answer and the PDF never touch it
  // (Find covers the original and the replies). `origHead` labels the original once there are follow-ups; the composer
  // is the column's last child, so it can stay pinned at the column's bottom (owner's question 1).
  const origHead = h('h4', { class: 'chat-orig', tabindex: '-1', hidden: true });
  const chatBox = h('section', { class: 'answer-chat', hidden: true }); // no name of its own: the column's region names it
  const composerBox = h('div', { class: 'chat-composer', hidden: true });
  let chatBlock = null;
  const twoCols = () => getComputedStyle(textCol).overflowY === 'auto';
  // Owner's question 1: the composer is pinned while the answer column (two columns) is at least 520px tall; in the flow
  // below that, in the one-column popup and on a phone.
  const pinnedNow = () => !!chatBlock && twoCols() && textCol.clientHeight >= 520;
  const phoneNow = () => typeof matchMedia === 'function' && matchMedia('(max-width: 599px)').matches;
  let pinned = false;
  const syncPin = () => {
    const on = pinnedNow();
    textCol.style.setProperty('--compose-h', `${Math.round(composerBox.offsetHeight)}px`);
    if (on === pinned) return;
    pinned = on;
    textCol.classList.toggle('chat-pinned', on);
    chatBlock?.repaint();
  };
  const drawChat = (p, hasText) => {
    chatBlock?.drop();
    chatBlock = null;
    // The case-1 popup: no follow-up drawn (followUpBlock fills these again for an answer with text).
    replace(textTitle, T.fullAnswerTitle);
    replace(headLinks);
    origHead.hidden = true;
    origHead.removeAttribute('aria-label');
    replace(origHead);
    kicker.hidden = true;
    jumpBox.hidden = true;
    replace(jumpBox);
    findInput.setAttribute('aria-label', T.findLabel);
    setAnsLabel(false);
    textCol.classList.remove('chat-thread-on', 'chat-many');
    const ok = hasText && isIdNo(p?.id) && isIdNo(question?.id);
    chatBox.hidden = !ok;
    composerBox.hidden = !ok;
    if (!ok) { replace(chatBox); replace(composerBox); syncPin(); return; }
    chatBlock = followUpBlock({
      box: chatBox, composer: composerBox, qid: question.id, rootId: p.id, point: p, llm: state.llm, llms, dialog, say,
      parts: {
        title: textTitle, headLinks, orig: origHead, kicker, jump: jumpBox, find: findInput, col: textCol,
        copyAnswer: setAnsLabel, copyReply: (btn, row, el) => copyNow('reply', { btn, row, el }),
        stickyBottom: () => (twoCols() ? textCol.getBoundingClientRect().top + (textHead.querySelector('.col-title-row')?.offsetHeight ?? 0)
          : top.getBoundingClientRect().bottom),
        scroller: () => (twoCols() ? textCol : dialog),
      },
      held: () => !!prep, pinned: () => pinned, phone: phoneNow,
      onThread: () => { if (drawnNow && findInput.value.trim()) runFind({ scroll: false }); },
    });
    syncPin();
  };
  const textCol = h('section', { class: 'answer-col answer-col-text', tabindex: '0', role: 'region', 'aria-labelledby': 'answer-text-title' },
    textHead, origHead, textBody, chatBox, composerBox);
  const cols = h('div', { class: 'answer-cols' }, listCol, textCol);
  // Said to screen readers only: a mention that isn't in the full answer (В.3), the answer a move opened (Г.4).
  const status = h('p', { id: 'answer-status', class: 'sr-only', 'aria-live': 'polite' });
  const say = (words) => { status.textContent = ''; status.textContent = words; };

  // Д: the assistant tabs, the page's own (same buttons, same labels, active ones in the order of GET /llms). A tab
  // keeps its element, so the focus stays on it after a press.
  const tabs = activeLlms.length > 1
    ? h('div', { class: 'popup-tabs', role: 'group', 'aria-label': T.assistant },
      activeLlms.map((l) => h('button', {
        type: 'button', class: 'switch switch-tab', 'aria-pressed': String(l.id === state.llm?.id), 'data-llm': l.id,
        onclick: () => switchLlm(l),
      }, llmTab(l, activeLlms))))
    : null;

  // Г.2: the strip row, [position] [‹] [strip] [›]. The arrows are never disabled (the focus would be lost): at
  // either end they say aria-disabled and do nothing.
  // ТЗ v4 3.1: the position. With two or more answers it is a button that opens the calendar (a disclosure, as the
  // PDF menu: the popup is already the modal dialog); with one it stays text, there is nothing to choose from.
  const posBtn = h('button', {
    type: 'button', id: 'answer-pos', class: 'answer-pos', 'aria-expanded': 'false', 'aria-controls': 'answer-cal',
    onclick: () => toggleCal(),
  }, h('span', { class: 'pos-text' }), h('span', { class: 'pos-caret', 'aria-hidden': 'true' }), h('span', { class: 'sr-only pos-zone' }));
  const posOne = h('p', { id: 'answer-pos', class: 'answer-pos' }, h('span', { class: 'pos-text' }), h('span', { class: 'sr-only pos-zone' }));
  const arrow = (step) => h('button', {
    type: 'button', class: `nav-arrow ${step < 0 ? 'nav-prev' : 'nav-next'}`, 'aria-label': step < 0 ? T.prevAnswer : T.nextAnswer,
    onclick: () => go(state.index + step),
  }, h('span', { 'aria-hidden': 'true' }, step < 0 ? '‹' : '›'));
  const prev = arrow(-1), next = arrow(1);
  const stripBox = h('div', { class: 'strip-box' });
  // Build 55-39 P2, owner's question 3 (option A; boards ChartFollowups, ChatCase1/2, Phone): the key under the position,
  // "▁ Has follow-ups", while a dash is drawn in this tab's strip; its line is kept when there is none (visibility), so
  // nothing moves when the question's follow-ups load. A legend only: the dots' names and the position say it in words.
  const fuKey = h('p', { class: 'fu-key', 'aria-hidden': 'true' }, h('span', { class: 'fu-key-mark' }), T.followUpKey);
  const posCell = h('div', { class: 'pos-cell' });
  const nav = h('div', { class: 'answer-nav' });
  // How many follow-ups each answer of this tab has (its question's GET /responses rows and the replies received here);
  // null until those rows are read (unknown is not none: no dash, no count, no key). Never a request of its own.
  const fuMemo = memoBy();
  const fuCounts = () => {
    const rows = isIdNo(question?.id) ? chatList(question.id).rows : null;
    if (!rows) return null;
    const sent = chatSent(question.id);
    return fuMemo([rows, sent.length, state.points, question.id], () => followUpCounts([...rows, ...sent], state.points.map((p) => p.id)));
  };

  // The strip itself: one dot per answer as the chart has them (filled = named, hollow = not named, the line joins
  // answers with a place), the open one ringed, aria-current, and the only one in the Tab order (a roving tabindex).
  let stripSvg = null;
  let stripFu = null; // the follow-up counts the strip, the position and the key were drawn with (fuSig)
  const fuSig = (counts) => (counts ? state.points.map((p) => counts.get(p.id) || 0).join(',') : '');
  const drawStrip = ({ focusCurrent = false } = {}) => {
    // A phone, or a short screen (a phone in landscape): the lower strip (review F10).
    const narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 599px), (max-height: 559px)').matches;
    const L = stripLayout(state.points, { width: stripBox.clientWidth, narrow });
    const n = L.coords.length;
    const hadFocus = focusCurrent || !!stripSvg?.contains(document.activeElement);
    const counts = fuCounts();
    stripFu = fuSig(counts);
    const dots = L.coords.map((c) => {
      const on = c.i === state.index;
      const fu = counts?.get(c.p.id) || 0;
      // The design spec (13 Nov 2026): the dot of an answer with follow-ups says how many (build 55-39 P2), and the dot of
      // an answer whose follow-up is awaited says so.
      const label = pointLabel(c.p, c.i, n) + (fu ? T.dotFollowUps(fu) : '') + (ai.busy?.kind === 'chat' && ai.busy.root === c.p.id ? T.dotWaiting : '');
      // Option A: a 10 × 2 ink dash 3px under the dot, or under its ring when it is the open one, on a 1px white halo
      // (drawn first: the ring of a hovered dot stays whole). The 8px under the strip's band are kept for it (styles.css).
      const edge = on ? L.current.ringR + 0.75 : L.r + (c.ranked || c.named ? 0 : 0.75);
      const dash = fu ? svg('g', { class: 'fu-dash', 'aria-hidden': 'true' },
        svg('rect', { class: 'fu-halo', x: c.cx - 6, y: c.cy + edge + 2, width: 12, height: 4 }),
        svg('rect', { class: 'fu-mark', x: c.cx - 5, y: c.cy + edge + 3, width: 10, height: 2 })) : null;
      return svg('g', {
        class: `sp ${c.ranked || c.named ? 'sp-named' : 'sp-not'}${on ? ' sp-current' : ''}${fu ? ' sp-fu' : ''}`,
        role: 'button', tabindex: on ? '0' : '-1', 'data-id': c.p.id, 'aria-label': label, 'aria-current': on ? 'true' : null,
        'aria-disabled': navLocked() ? 'true' : null,
        onclick: () => go(c.i, { fromDot: true }),
        onkeydown: (e) => stripKey(e, c.i, n),
      },
      dash,
      svg('circle', { class: 'ring', cx: c.cx, cy: c.cy, r: on ? L.current.ringR : Math.min(7, L.r + 3) }),
      svg('circle', { class: 'dot', cx: c.cx, cy: c.cy, r: on ? L.current.r : L.r }),
      svg('title', null, label));
    });
    fuKey.classList.toggle('is-on', !!counts && state.points.some((p) => counts.get(p.id) > 0));
    const el = svg('svg', { class: `strip ${seriesClass(state.llm, activeLlms)}`, viewBox: `0 0 ${L.W} ${L.H}`, role: 'group', 'aria-label': T.stripLabel(product()) },
      svg('rect', { class: 'lane', x: 0, y: L.lane.top, width: L.W, height: L.lane.height, 'aria-hidden': 'true' }),
      svg('g', { class: 'lines', 'aria-hidden': 'true' },
        L.runs.map((r) => svg('polyline', { class: 'line', points: r.map((c) => `${c.cx},${c.cy}`).join(' ') }))),
      // Tap areas in their own layer under the dots, as in the chart: a visible dot always wins.
      svg('g', { class: 'hits', 'aria-hidden': 'true' },
        L.coords.map((c) => svg('circle', { class: 'hit', cx: c.cx, cy: c.cy, r: L.hitR, onclick: () => go(c.i, { fromDot: true }) }))),
      dots);
    replace(stripBox, el);
    stripSvg = el;
    if (hadFocus) el.querySelector('g.sp[aria-current]')?.focus({ preventScroll: true });
  };
  // Г.3 on a strip dot: Enter and Space open it; ←/→ open the one before or after, Home and End the first and the
  // latest, and the focus follows to the new current dot. A held key (repeat) sends nothing.
  const stripKey = (e, i, n) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const to = { Enter: i, ' ': i, ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat) go(clamp(to, 0, n - 1), { fromDot: true });
  };

  // ТЗ v4 3.2–3.3: the calendar under the position, a small month of this assistant's answers: the points already
  // here (state.points), by local day in the browser's zone, as everywhere. Opening it, turning its months and
  // picking a day with several answers send nothing; only choosing an answer does, through go() (exactly one
  // GET /analytics_data/<id>.json, none for the answer already open). Any change of answer, tab or mode, a PDF
  // starting, Esc, a second press on the position or a click elsewhere closes it.
  const calMonth = h('p', { id: 'cal-month', class: 'cal-month', 'aria-live': 'polite' });
  const calStep = (step) => h('button', {
    type: 'button', class: `cal-nav ${step < 0 ? 'cal-prev' : 'cal-next'}`, 'aria-label': step < 0 ? T.calPrev : T.calNext,
    onclick: () => turnMonth(step),
  }, h('span', { 'aria-hidden': 'true' }, step < 0 ? '‹' : '›'));
  const calPrev = calStep(-1), calNext = calStep(1);
  const calGrid = h('div', { class: 'cal-grid-box' });
  const calTimes = h('div', { class: 'cal-times', hidden: true });
  const cal = h('div', {
    id: 'answer-cal', class: 'answer-cal', role: 'group', 'aria-label': T.calLabel, hidden: true, onkeydown: (e) => calKey(e),
  }, h('div', { class: 'cal-head' }, calPrev, calMonth, calNext), calGrid, calTimes);
  // What the open calendar was built from: `pts` (the points it shows; a stale press on another list does nothing),
  // `days` (dayKey → indices in time order), `keys` (the days, in order), `months` ("2026-10", in order), the month
  // shown, the day in the Tab order (`focus`) and the day whose times are listed (`picked`). null when closed.
  let calData = null;
  const calOpen = () => !cal.hidden;
  const ymd = (key) => key.split('-').map(Number);
  const dateOf = (key) => { const [y, m, d] = ymd(key); return new Date(y, m - 1, d, 12); };
  const dayNo = (y, m, d) => Date.UTC(y, m - 1, d) / 864e5;
  // The day in `keys` closest to day number `target`; a tie goes to the earlier one (keys are in order).
  const nearest = (keys, target) => keys.reduce((best, k) => (best === undefined
    || Math.abs(dayNo(...ymd(k)) - target) < Math.abs(dayNo(...ymd(best)) - target) ? k : best), undefined);
  const openDay = () => (current() ? dayKey(new Date(current().created_at)) : null);
  const longDay = (d) => {
    const parts = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).formatToParts(d);
    const part = (type) => parts.find((p) => p.type === type)?.value ?? '';
    return `${part('weekday')} ${part('day')} ${part('month')}`;
  };

  const drawMonth = (month) => {
    const D = calData;
    D.month = month;
    const [y, m] = ymd(`${month}-01`);
    calMonth.textContent = new Date(y, m - 1, 1, 12).toLocaleString('en-GB', { month: 'long', year: 'numeric' });
    const at = D.months.indexOf(month);
    calPrev.setAttribute('aria-disabled', String(at <= 0));
    calNext.setAttribute('aria-disabled', String(at >= D.months.length - 1));
    const open = openDay();
    const cells = Array.from({ length: (new Date(y, m - 1, 1, 12).getDay() + 6) % 7 }, () => h('td'));
    const count = new Date(y, m, 0).getDate();
    for (let d = 1; d <= count; d++) {
      const date = new Date(y, m - 1, d, 12);
      const key = dayKey(date);
      const idx = D.days.get(key);
      if (!idx) { cells.push(h('td', { 'aria-disabled': 'true' }, h('span', { class: 'cal-off' }, String(d)))); continue; }
      const named = idx.some((i) => isNamed(D.pts[i]));
      cells.push(h('td', { role: 'gridcell', 'aria-selected': String(key === open) },
        h('button', {
          type: 'button', class: `cal-day${key === D.picked ? ' is-picked' : ''}`, 'data-day': key, tabindex: key === D.focus ? '0' : '-1',
          'aria-label': T.calDay(longDay(date), idx.length), onclick: () => pickDay(key),
        }, h('span', { class: 'cal-num' }, String(d)), h('span', { class: `cal-mark ${named ? 'cal-mark-named' : 'cal-mark-not'}`, 'aria-hidden': 'true' }))));
    }
    while (cells.length % 7) cells.push(h('td'));
    const rows = [];
    for (let i = 0; i < cells.length; i += 7) rows.push(h('tr', null, cells.slice(i, i + 7)));
    replace(calGrid, h('table', { class: `cal-grid ${seriesClass(state.llm, activeLlms)}`, role: 'grid', 'aria-labelledby': 'cal-month' },
      h('thead', null, h('tr', null, T.calWeekdays.map((w, i) => h('th', { scope: 'col', abbr: T.calWeekdaysLong[i] }, w)))),
      h('tbody', null, rows)));
  };
  // The calendar stays inside the popup's visible box (a short window, a phone in landscape). Set through the CSSOM,
  // as --top-h. Review V1/V2: when a day's times don't fit, only the list of times scrolls, under the month and the
  // grid, which stay put; it shows whole rows and half of the next one, so it plainly goes on, and starts with the
  // open answer in view, on a whole row (half a row of air after the last one lets the end line up too). Only a screen too short for two rows of times scrolls the whole calendar (then the times'
  // title is brought into view).
  const fitCal = () => {
    if (!calOpen()) return;
    const bottom = Math.min(dialog.getBoundingClientRect().bottom, window.innerHeight) - 8;
    cal.style.setProperty('--cal-max', `${Math.max(160, Math.floor(bottom - cal.getBoundingClientRect().top))}px`);
    fitTimes();
  };
  const fitTimes = () => {
    const list = calTimes.querySelector('.cal-time-list');
    if (!list || calTimes.hidden) return;
    list.classList.remove('is-scroll');
    list.style.removeProperty('--times-max');
    list.style.removeProperty('--times-row');
    list.scrollTop = 0;
    cal.scrollTop = 0;
    const over = cal.scrollHeight - cal.clientHeight;
    if (over <= 0) return;
    const rows = [...list.children];
    const rowH = rows[0].getBoundingClientRect().height;
    const whole = Math.floor((list.clientHeight - over) / rowH - 0.5);
    if (whole < 2) {
      cal.scrollTop = calTimes.offsetTop - 8;
      return;
    }
    list.style.setProperty('--times-max', `${(whole + 0.5) * rowH}px`);
    list.style.setProperty('--times-row', `${rowH}px`);
    list.classList.add('is-scroll');
    const at = rows.findIndex((li) => li.querySelector('.cal-time[aria-current]'));
    list.scrollTop = Math.max(0, at - whole + 1) * rowH;
  };
  const focusDay = () => calGrid.querySelector(`.cal-day[data-day="${calData.focus}"]`)?.focus();
  const hideTimes = () => {
    calTimes.hidden = true;
    replace(calTimes);
    if (calData) calData.picked = null;
    for (const b of calGrid.querySelectorAll('.cal-day.is-picked')) b.classList.remove('is-picked');
  };
  function closeCal(refocus) {
    if (!calOpen()) return;
    // The focus never stays in a hidden box: it goes back to the position when it was inside.
    const had = cal.contains(document.activeElement);
    hideTimes();
    cal.hidden = true;
    calData = null;
    posBtn.setAttribute('aria-expanded', 'false');
    if ((refocus || had) && posBtn.isConnected) posBtn.focus({ preventScroll: true });
  }
  const openCal = () => {
    closeMenu(false);
    const days = new Map();
    state.points.forEach((p, i) => {
      const d = new Date(p.created_at);
      if (Number.isNaN(d.getTime())) return;
      const k = dayKey(d);
      if (!days.has(k)) days.set(k, []);
      days.get(k).push(i);
    });
    const keys = [...days.keys()].sort();
    if (!keys.length) return;
    const open = openDay();
    calData = { pts: state.points, days, keys, months: [...new Set(keys.map((k) => k.slice(0, 7)))], month: null, focus: days.has(open) ? open : keys.at(-1), picked: null };
    cal.hidden = false;
    posBtn.setAttribute('aria-expanded', 'true');
    drawMonth(calData.focus.slice(0, 7));
    fitCal();
    focusDay();
  };
  const toggleCal = () => {
    if (posBtn.getAttribute('aria-disabled') === 'true' || state.mode !== 'points') return;
    if (calOpen()) closeCal(true); else openCal();
  };
  // The keyboard's day: into the Tab order and focused; another month is drawn when the day is in it.
  const moveTo = (key) => {
    const D = calData;
    D.focus = key;
    if (key.slice(0, 7) !== D.month) { hideTimes(); drawMonth(key.slice(0, 7)); fitCal(); }
    for (const b of calGrid.querySelectorAll('.cal-day')) b.tabIndex = b.dataset.day === key ? 0 : -1;
    focusDay();
  };
  // ‹ ›: the month before or after that has answers (empty ones are skipped); at either end aria-disabled, nothing.
  // The open answer's day takes the Tab order when it is in that month, else its first day with answers.
  const turnMonth = (step) => {
    const D = calData;
    const month = D?.months[D.months.indexOf(D.month) + step];
    if (!month) return;
    const open = openDay();
    D.focus = open?.startsWith(month) && D.days.has(open) ? open : D.keys.find((k) => k.startsWith(month));
    hideTimes();
    drawMonth(month);
    fitCal();
  };
  // A day: with one answer, that answer; with several, their times to choose from (nothing is sent yet).
  const pickDay = (key) => {
    const D = calData;
    const idx = D?.days.get(key);
    if (!idx || D.pts !== state.points || state.mode !== 'points' || navLocked()) return;
    if (idx.length === 1) return choose(idx[0]);
    D.picked = key;
    D.focus = key;
    for (const b of calGrid.querySelectorAll('.cal-day')) {
      b.classList.toggle('is-picked', b.dataset.day === key);
      b.tabIndex = b.dataset.day === key ? 0 : -1;
    }
    const date = dateOf(key);
    replace(calTimes,
      h('p', { id: 'cal-times-title', class: 'cal-times-title' }, T.calTimesTitle(dayOf(date, date.getFullYear() !== new Date().getFullYear()), idx.length)),
      h('ul', { class: 'cal-time-list', 'aria-labelledby': 'cal-times-title' }, idx.map((i) => h('li', null, h('button', {
        type: 'button', class: 'cal-time', 'data-i': i, 'aria-current': i === state.index ? 'true' : null, onclick: () => choose(i),
      }, T.calTime(timeOf(new Date(D.pts[i].created_at)), resultShort(D.pts[i])))))));
    calTimes.hidden = false;
    fitCal();
    // fitCal has put the open answer's row in view: the focus must not scroll the list again (half a row).
    (calTimes.querySelector('.cal-time[aria-current]') || calTimes.querySelector('.cal-time')).focus({ preventScroll: true });
  };
  // An answer: the calendar closes, the focus is back on the position, and go() opens it.
  const choose = (i) => {
    if (!calData || calData.pts !== state.points) return;
    closeCal(true);
    go(i);
  };
  // Keys inside the calendar never reach the popup (←/→ there would walk the answers). In the grid (a roving
  // tabindex): ←/→ the day with answers before or after, across months; ↑/↓ the day with answers before or after
  // closest to a week away (a tie: the earlier one), or stay; Home/End the first or last in this month; PageUp/Down
  // the month with answers before or after, its day closest to the same date; Enter/Space pick the day. In the
  // times: ↑/↓, Home/End, Enter/Space. Esc closes the calendar only. A held key moves but never picks.
  const calKey = (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') { e.preventDefault(); closeCal(true); return; }
    // Review F4: Tab out of the calendar closes it (it would float over what the focus reaches next): Shift+Tab from
    // its first stop goes back to the position, Tab from its last one on to ‹.
    if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      const stops = [calPrev, calNext, calGrid.querySelector('.cal-day[tabindex="0"]'), ...calTimes.querySelectorAll('.cal-time')].filter(Boolean);
      const out = e.shiftKey ? e.target === stops[0] : e.target === stops.at(-1);
      if (!out) return;
      e.preventDefault();
      closeCal(e.shiftKey);
      if (!e.shiftKey) prev.focus();
      return;
    }
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !calData || !(e.target instanceof Element)) return;
    const pick = e.key === 'Enter' || e.key === ' ';
    if (e.target.matches('.cal-time')) {
      const list = [...calTimes.querySelectorAll('.cal-time')];
      const at = list.indexOf(e.target);
      if (pick) { e.preventDefault(); if (!e.repeat) choose(Number(e.target.dataset.i)); return; }
      const to = { ArrowUp: at - 1, ArrowDown: at + 1, Home: 0, End: list.length - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      list[clamp(to, 0, list.length - 1)].focus();
      return;
    }
    if (!e.target.matches('.cal-day')) return;
    const D = calData;
    const key = e.target.dataset.day;
    if (pick) { e.preventDefault(); if (!e.repeat) pickDay(key); return; }
    const at = D.keys.indexOf(key);
    const [y, m, d] = ymd(key);
    const inMonth = (month) => D.keys.filter((k) => k.startsWith(month));
    let to;
    if (e.key === 'ArrowLeft') to = D.keys[at - 1];
    else if (e.key === 'ArrowRight') to = D.keys[at + 1];
    else if (e.key === 'ArrowUp') to = nearest(D.keys.slice(0, at), dayNo(y, m, d) - 7);
    else if (e.key === 'ArrowDown') to = nearest(D.keys.slice(at + 1), dayNo(y, m, d) + 7);
    else if (e.key === 'Home') to = inMonth(D.month)[0];
    else if (e.key === 'End') to = inMonth(D.month).at(-1);
    else if (e.key === 'PageUp' || e.key === 'PageDown') {
      const month = D.months[D.months.indexOf(D.month) + (e.key === 'PageUp' ? -1 : 1)];
      if (month) {
        const [ty, tm] = ymd(`${month}-01`);
        to = nearest(inMonth(month), dayNo(ty, tm, Math.min(d, new Date(ty, tm, 0).getDate())));
      }
    } else return;
    e.preventDefault();
    if (to) moveTo(to);
  };

  const drawNav = (extra = null) => {
    // Any change of answer, tab or mode closes the calendar (the focus stays where the change put it).
    closeCal(false);
    applyLock();
    // No answer to show (an assistant without answers, or its answers failed): the box fits what it has (review F5).
    dialog.classList.toggle('is-bare', state.mode === 'empty' || state.mode === 'error');
    if (state.mode === 'loading') return replace(nav, h('p', { class: 'skeleton loading-line', role: 'status' }, T.loadingAnswers));
    if (state.mode === 'empty') return replace(nav, h('p', { class: 'notice' }, state.emptyInPeriod ? T.popupNoAnswersPeriod(product(), days) : T.popupNoAnswers(product())));
    if (state.mode === 'error') return replace(nav, extra);
    const pos = state.points.length >= 2 ? posBtn : posOne;
    // The calendar right after the position that opens it (review F4: Shift+Tab from it lands on the position); it is
    // position: absolute (from the row), so the row's grid is the same. The key under the position (build 55-39 P2)
    // shares the position's cell, after the calendar.
    if (!posCell.contains(pos)) replace(posCell, pos, cal, fuKey);
    if (!nav.contains(stripBox) || !nav.contains(posCell)) replace(nav, posCell, prev, stripBox, next);
    drawStrip(extra || {});
    showPos();
  };
  // The position: "Answer 5 of 7 · 7 Nov, 23:12", and " · 2 follow-ups" once the question's follow-ups are read (build
  // 55-39 P2, owner's question 3: "the select reads 'Answer 5 of 7 · 7 Nov, 23:12 · 2 follow-ups'"). ТЗ v5 G 15: the zone,
  // read after the time (" BST"), then the count in words, then what the button does (", choose a day"); the visible
  // count is hidden from screen readers, which read it there.
  const showPos = () => {
    const n = state.points.length, i = state.index, p = current();
    if (!p) return;
    const pos = n >= 2 ? posBtn : posOne;
    const fu = fuCounts()?.get(p.id) || 0;
    // The space before the count stays outside it, so a phone can break the line there (and only there: styles.css).
    replace(pos.querySelector('.pos-text'), T.stripPosition(i + 1, n, i === n - 1, fmtWhen(p.created_at)),
      fu ? [' ', h('span', { class: 'pos-fu', 'aria-hidden': 'true' }, T.posFollowUps(fu).trimStart())] : null);
    pos.querySelector('.pos-zone').textContent = ` ${zoneText(p.created_at)}${fu ? T.posFollowUpsSr(fu) : ''}${pos === posBtn ? T.posChoose : ''}`;
  };
  // What can be pressed now. The arrows at either end, and while a PDF is being prepared (Е.2) the arrows, the strip
  // dots, the tabs, the position and Save as PDF say aria-disabled (never disabled: the focus stays) and do nothing.
  // Save as PDF also needs an open answer (not for an assistant without answers), and waits while a follow-up of the
  // open answer is awaited (the design spec, 13 Nov 2026: "Save as PDF is locked only for the waiting answer"; the rest
  // of the navigation stays free). The composer locks with the tabs while a PDF is prepared.
  let lockedBefore = false;
  function applyLock() {
    const locked = navLocked();
    const flag = (el, on) => (on ? el.setAttribute('aria-disabled', 'true') : el.removeAttribute('aria-disabled'));
    const waits = ai.busy?.kind === 'chat' && state.mode === 'points' && ai.busy.root === current()?.id;
    pdfBtn.setAttribute('aria-disabled', String(locked || state.mode !== 'points' || waits));
    if (locked !== lockedBefore) { lockedBefore = locked; chatBlock?.repaint(); }
    if (pdfBtn.getAttribute('aria-disabled') === 'true') closeMenu(false);
    for (const b of tabs?.querySelectorAll('.switch-tab') || []) flag(b, locked);
    // ТЗ v4 3.3: the position waits too, and an open calendar closes.
    flag(posBtn, locked);
    if (locked) closeCal(false);
    if (state.mode !== 'points') return;
    prev.setAttribute('aria-disabled', String(locked || state.index === 0));
    next.setAttribute('aria-disabled', String(locked || state.index === state.points.length - 1));
    for (const g of stripSvg?.querySelectorAll('g.sp') || []) flag(g, locked);
  }

  // Е.1: Save as PDF, left of Close: a disclosure (not a menu role) with plain buttons under it, Tab goes through
  // them, Esc or a click elsewhere closes it. Opening it sends nothing.
  const pdfBtn = h('button', {
    type: 'button', class: 'link pdf-button', 'aria-expanded': 'false', 'aria-controls': 'pdf-menu', onclick: () => toggleMenu(),
  }, T.savePdf);
  const pdfMenu = h('div', { id: 'pdf-menu', class: 'pdf-menu', hidden: true });
  const pdfWrap = h('div', { class: 'pdf-wrap' }, pdfBtn, pdfMenu);
  const head = h('div', { class: 'dialog-head' }, title,
    h('div', { class: 'dialog-actions' }, pdfWrap,
      h('button', { type: 'button', class: 'link dialog-close', onclick: () => dialog.close() }, h('span', { class: 'dialog-close-word' }, T.close), h('span', { class: 'dialog-close-x', 'aria-hidden': 'true' }))));
  const top = h('div', { class: 'dialog-top' }, head, tabs, nav);
  const dialog = h('dialog', { class: 'answer-dialog', 'aria-labelledby': 'answer-title' }, top, headline, cols, status);

  // Е.1: the menu. `n`, this assistant's answers in the popup: 1 → this answer; 2–7 → also all of them; 8–13 → also
  // the last 7 and all; 14 or more → the last 7 and the last 14. Fewer than asked shows in the label ("All 5").
  // Exactly 7 offers "All 7" once, not "Last 7" and "All 7" for the same seven answers.
  const menuOpen = () => !pdfMenu.hidden;
  function closeMenu(refocus) {
    if (!menuOpen()) return;
    pdfMenu.hidden = true;
    pdfBtn.setAttribute('aria-expanded', 'false');
    if (refocus) pdfBtn.focus({ preventScroll: true });
  }
  const toggleMenu = () => {
    if (pdfBtn.getAttribute('aria-disabled') === 'true') return;
    if (menuOpen()) return closeMenu(false);
    closeCal(false);
    const n = state.points.length;
    const items = [['this', 1, T.pdfThis]];
    // Build 55-39 P2, owner's question 4: "This answer and its follow-ups" right after "This answer", only for an answer
    // the page knows has follow-ups (its question's list read, or a reply come here).
    if (fuCounts()?.get(current()?.id) > 0) items.push(['thread', 1, T.pdfThread]);
    if (n >= 14) items.push(['last', 7, T.pdfLast(7)], ['last', 14, T.pdfLast(14)]);
    else if (n >= 8) items.push(['last', 7, T.pdfLast(7)], ['all', n, T.pdfAll(n)]);
    else if (n >= 2) items.push(['all', n, T.pdfAll(n)]);
    replace(pdfMenu, items.map(([kind, k, label]) => h('button', {
      type: 'button', class: 'pdf-item', 'data-kind': kind, 'data-n': k, onclick: () => startPdf(kind, k),
    }, label)));
    pdfMenu.hidden = false;
    pdfBtn.setAttribute('aria-expanded', 'true');
  };

  // Е.2: the progress line under the head ("Preparing 3 of 7…" and Cancel), later the failures with Try again and
  // Save without them. New buttons take the focus when it was on the menu, the line, or nowhere in particular.
  const barText = h('p', { class: 'pdf-progress-text', role: 'status' });
  const barActions = h('div', { class: 'pdf-progress-actions' });
  const bar = h('div', { class: 'pdf-progress' }, barText, barActions);
  const showBar = (words, buttons) => {
    replace(barText, words);
    if (!buttons) return;
    const ae = document.activeElement;
    const had = !ae || ae === document.body || ae === dialog || bar.contains(ae) || pdfWrap.contains(ae);
    replace(barActions, buttons);
    if (!bar.isConnected) head.after(bar);
    if (had) buttons[0].focus({ preventScroll: true });
  };
  const barButton = (label, onclick, cls = 'button button-secondary button-inline') => h('button', { type: 'button', class: cls, onclick }, label);
  const endPrep = () => {
    prep = null;
    bar.remove();
    applyLock();
  };
  // Cancel, Esc or closing: no more requests from this run, no print; the focus back on Save as PDF.
  const cancelPrep = () => {
    if (!prep) return;
    prepRun += 1;
    endPrep();
    pdfBtn.focus({ preventScroll: true });
  };

  const startPdf = (kind, k) => {
    closeMenu(false);
    if (navLocked() || state.mode !== 'points') return;
    cleanupPrint();
    const all = state.points;
    // From the newest to the oldest; "Last N" whatever answer is open.
    const one = kind === 'this' || kind === 'thread';
    const pts = one ? [current()] : all.slice(-k).reverse();
    // Build 55-39 P2, owner's question 4: the follow-ups as the popup has them at the press (its line: the question's
    // list and the replies received here); "Last N" / "All N" print originals only and note on the cover that follow-ups
    // are left out, when any of their answers has some or the question's list could not be read (unknown is not none).
    const rows = isIdNo(question?.id) ? chatList(question.id).rows : null;
    const known = rows ? [...rows, ...chatSent(question.id)] : null;
    const thread = kind === 'thread' && known ? followUps(known, current().id).items : null;
    const leftOut = !one && (!known || pts.some((p) => followUps(known, p.id).items.length > 0));
    prep = { run: ++prepRun, kind, k, pts, n: all.length, index: new Map(all.map((p, i) => [p.id, i])), llm: state.llm, thread, leftOut };
    applyLock();
    fetchAll(pts);
  };
  // One request at a time, strictly in turn; an answer in memory is taken at once. A failure doesn't stop the run:
  // at the end the line says which answers failed, by their time.
  const fetchAll = async (todo) => {
    const { run } = prep;
    const failed = [];
    const one = prep.kind === 'this' || prep.kind === 'thread';
    const progress = (i) => (one ? T.loadingAnswer : T.pdfPreparing(i, todo.length));
    let shown = false;
    for (let i = 0; i < todo.length; i++) {
      const p = todo[i];
      if (state.details.has(p.id)) continue;
      if (!shown) { showBar(progress(i + 1), [barButton(T.cancel, cancelPrep, 'link pdf-cancel')]); shown = true; } else showBar(progress(i + 1));
      try {
        await fetchDetail(p.id);
      } catch (err) {
        if (run !== prepRun || gone()) return;
        if (err.isAuth) { endPrep(); return; }
        failed.push(p);
        continue;
      }
      if (run !== prepRun || gone()) return;
      // The open answer had failed to load and has come now: the popup shows it instead of its error.
      if (state.failed && current()?.id === p.id) load();
    }
    if (!failed.length) return printNow();
    const retry = barButton(T.tryAgain, () => fetchAll(failed));
    if (one) return showBar(T.couldntLoadAnswer, [retry, barButton(T.cancel, cancelPrep, 'link pdf-cancel')]);
    // Each time is one unbroken piece, so the line breaks only after a "; " (review F6).
    const whens = failed.slice().sort((a, b) => prep.index.get(a.id) - prep.index.get(b.id)).map((p) => fmtWhen(p.created_at));
    const words = T.pdfFailed(failed.length, prep.pts.length, whens.join('; '));
    const at = words.indexOf(whens.join('; '));
    showBar([words.slice(0, at), whens.map((w, k) => [k ? '; ' : '', h('span', { class: 'pdf-when' }, w)]), words.slice(at + whens.join('; ').length)],
      [retry, barButton(T.pdfSaveWithout, () => printNow()), barButton(T.cancel, cancelPrep, 'link pdf-cancel')]);
  };

  // Е.5: the report goes into the body, html gets .print-report (only then does print show the report alone: a
  // plain Cmd+P prints the page), the title becomes the file name, and the browser's print dialog opens. A dialog
  // that blocks (desktop browsers: print() returns once it is closed) is done when print() returns, so all of it is
  // undone at once. Where print() returns at once (iOS) the sheet may read the page later, and afterprint may come
  // too early or never: the report and the title then stay until the next press or key in the page. Closing the
  // popup and the next preparation undo it too. The title goes back only if it is still the file name, so a screen
  // that set its own meanwhile (Back while the popup was open) keeps it.
  let report = null;
  let savedTitle = '';
  let fileTitle = '';
  const printNow = () => {
    const { kind, k, pts, n, index, llm, thread, leftOut } = prep;
    const rows = pts.map((p) => ({ p, i: index.get(p.id), r: state.details.get(p.id) }));
    endPrep();
    cleanupPrint();
    report = buildReport({ place, offering, question, llm, kind, k, n, rows, now: new Date().toISOString(), days, thread, leftOut, llms });
    document.body.append(report);
    document.documentElement.classList.add('print-report');
    savedTitle = document.title;
    fileTitle = T.pdfFileTitle(text(place?.title).trim(), productName(llm), T.reportScope(kind, kind === 'last' ? k : rows.length),
      dayKey(new Date(pts[0].created_at)));
    document.title = fileTitle;
    pdfBtn.focus({ preventScroll: true });
    const t0 = Date.now();
    window.print();
    if (Date.now() - t0 >= PRINT_BLOCKED_MS) return cleanupPrint();
    window.addEventListener('pointerdown', cleanupPrint, true);
    window.addEventListener('keydown', cleanupPrint, true);
  };
  function cleanupPrint() {
    window.removeEventListener('pointerdown', cleanupPrint, true);
    window.removeEventListener('keydown', cleanupPrint, true);
    if (!report) return;
    report.remove();
    report = null;
    document.documentElement.classList.remove('print-report');
    if (document.title === fileTitle) document.title = savedTitle;
  }
  // Route teardown (ctx cleanup) closes the popup; its "close" event comes a task later, so the page's own hook
  // undoes the print at once.
  dialog.cleanupPrint = cleanupPrint;

  // В.3, one column: a line found in the full answer is scrolled to just under the sticky top (on a short phone only
  // the head sticks and the top box is flattened, hence the larger of the two). Its height is kept in --top-h, set
  // through the CSSOM (the CSP allows no style attributes) and updated whenever either changes size. The strip is
  // laid out again when its row changes width.
  const setTopH = () => dialog.style.setProperty('--top-h', `${Math.round(Math.max(top.offsetHeight, head.offsetHeight))}px`);
  const topSize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { setTopH(); fitCal(); }) : null;
  let stripW = 0;
  const navSize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
    const w = Math.round(stripBox.clientWidth);
    if (state.mode === 'points' && w && w !== stripW) { stripW = w; drawStrip(); }
  }) : null;
  // Owner's question 1: whether the composer is pinned follows the answer column's height (and its own height is the
  // column's scroll-padding-bottom while pinned, so a focused line never hides under it).
  const colSize = typeof ResizeObserver === 'function' ? new ResizeObserver(() => syncPin()) : null;
  // The popup's share of the page's AI state (ai.views): Save as PDF for an answer whose follow-up is awaited, the
  // strip dot that waits, the late-reply checks of this popup's question (owner's decision of 14 Nov 2026).
  const late = isIdNo(question?.id) ? lateWatch(question.id, () => gone()) : null;
  let stripWait = null;
  function popupView() {
    if (gone()) return;
    applyLock();
    const w = ai.busy?.kind === 'chat' ? ai.busy.root : null;
    // Build 55-39 P2: the follow-ups now known (the list read, a reply come) redraw the dashes, the key and the position.
    const fu = state.mode === 'points' && stripSvg ? fuSig(fuCounts()) : stripFu;
    if (w !== stripWait || fu !== stripFu) {
      stripWait = w;
      if (state.mode === 'points' && stripSvg) { drawStrip(); showPos(); }
    }
    late?.sync();
  }
  // The jump link in view (from two follow-ups) follows the column's scroll, or the popup's in one column.
  let scrollFrame = false;
  const onScroll = () => {
    if (scrollFrame || !chatBlock) return;
    scrollFrame = true;
    requestAnimationFrame(() => { scrollFrame = false; chatBlock?.syncCurrent(); });
  };
  textCol.addEventListener('scroll', onScroll, { passive: true });
  dialog.addEventListener('scroll', onScroll, { passive: true });

  dialog.addEventListener('close', () => {
    clearTimeout(copyTimer);
    topSize?.disconnect();
    navSize?.disconnect();
    // Decision 80: nothing more is drawn here; a follow-up on its way still lands in memory (sendChat). The late-reply
    // checks stop with the popup (owner's decision of 14 Nov 2026).
    chatBlock?.drop();
    chatBlock = null;
    ai.views.delete(popupView);
    late?.stop();
    colSize?.disconnect();
    prepRun += 1;
    prep = null;
    cleanupPrint();
    // The browser hands focus back to the opener; if the chart was redrawn meanwhile (opener gone), focus is
    // left on the closed dialog or the body: then the same answer's new point takes it. Always the point that
    // opened the popup, whatever was read in it since (Б.4).
    const lost = !document.activeElement || document.activeElement === document.body || dialog.contains(document.activeElement);
    dialog.remove();
    if (!lost) return;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    else document.querySelector(`g.pt[data-id="${point.id}"]`)?.focus({ preventScroll: true });
  });
  // A click on the backdrop (outside the box) closes it; a drag that merely ends there doesn't.
  let pressedOutside = false;
  dialog.addEventListener('pointerdown', (e) => { pressedOutside = e.target === dialog; });
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && pressedOutside) return dialog.close();
    if (menuOpen() && !(e.target instanceof Element && pdfWrap.contains(e.target))) closeMenu(false);
    // The calendar: a click outside it and its button. The path is the one at dispatch, so a press on a day whose
    // cell was just redrawn still counts as inside.
    const path = e.composedPath();
    if (calOpen() && !path.includes(cal) && !path.includes(posBtn)) closeCal(false);
  });
  // Б.4: Esc closes the calendar first (ТЗ v4 3.3), then the PDF menu (the focus back on its button), then stops a
  // preparation, and only then closes the popup. Handled on keydown (that stops the dialog's own cancel) and on
  // cancel as well.
  const escape = (e) => {
    // E.2: the Esc that just cleared the search closes nothing (if the browser still sends the dialog its cancel).
    if (e.type === 'cancel' && findSwallow) { e.preventDefault(); findSwallow = false; return; }
    findSwallow = false;
    if (calOpen()) { e.preventDefault(); closeCal(true); } else if (menuOpen()) { e.preventDefault(); closeMenu(true); } else if (prep) { e.preventDefault(); cancelPrep(); }
    else if (findInput.value !== '' && !findRow.hidden) {
      // Review M3/F6: a search still on clears first, wherever the focus is (‹ ›, a copy link, the text); the focus
      // goes to the field, so the next Esc closes the popup.
      e.preventDefault();
      if (e.type === 'keydown') findSwallow = true;
      findInput.value = '';
      runFind();
      findInput.focus({ preventScroll: true });
    }
  };
  dialog.addEventListener('cancel', escape);
  // Г.3: ←/→ anywhere in the popup open the answer before or after. Not with a modifier (Alt+← is the browser's
  // Back), not for a held key, not on the tabs (their own row); the strip dots handle their keys themselves.
  dialog.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return escape(e);
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.defaultPrevented) return;
    if (e.target instanceof Element && e.target.closest('.popup-tabs, .pdf-menu, .answer-cal, input, textarea')) return;
    if (state.mode !== 'points' || navLocked()) return;
    e.preventDefault();
    if (!e.repeat) go(state.index + (e.key === 'ArrowLeft' ? -1 : 1));
  });
  document.body.append(dialog);
  dialog.showModal();
  drawNav();
  setTopH();
  topSize?.observe(top);
  topSize?.observe(head);
  navSize?.observe(nav);
  colSize?.observe(textCol);
  colSize?.observe(composerBox);
  ai.views.add(popupView);
  late?.sync(); // a lost reply of this question still within its 30 minutes: the next check 2 minutes after the opening
  // Start on the dialog itself: keyboard users are inside it, without a ring on "Close" after a mouse click.
  dialog.tabIndex = -1;
  dialog.focus({ preventScroll: true });

  // В.3: the lines highlighted by the last press on a business, and the note under a business not found.
  let hit = [];
  let missNote = null;
  const clearHit = () => {
    for (const line of hit) { line.classList.remove('is-hit', 'is-hit-ours'); line.removeAttribute('tabindex'); }
    hit = [];
    missNote?.remove();
    missNote = null;
  };
  // Decision 78, second step (build 55-37): a line as findMention reads it, the text Copy answer writes for it: a
  // table row's cells joined by " · " (so a name ending one cell is still a whole word), a list item's first line
  // after its marker (data-mark, mdView's line mode: "3." keeps the item's number, as the line model had it).
  const lineText = (el) => [el.dataset.mark, el.tagName === 'TR' ? [...el.cells].map((c) => c.textContent).join(' · ') : el.textContent]
    .filter(Boolean).join(' ');
  const showMention = (m, li, mine) => {
    clearHit();
    const lines = [...textBody.querySelectorAll('.answer-line')];
    const found = findMention(lines.map((el) => ({
      text: lineText(el), strong: [...el.querySelectorAll('strong')].map((b) => b.textContent),
    })), m);
    if (!found) {
      // Not found: no scroll; a short note under that business, and the same words for screen readers.
      missNote = h('p', { class: 'mention-note' }, T.notInAnswer);
      li.append(missNote);
      say(T.notInAnswer);
      return;
    }
    status.textContent = '';
    hit = lines.slice(found[0], found[1] + 1);
    for (const line of hit) line.classList.add('is-hit', ...(mine ? ['is-hit-ours'] : []));
    const first = hit[0];
    first.tabIndex = -1;
    // The focus goes to the place, so a screen reader reads it; the scroll is the column's (two columns) or the
    // popup's (one column), to the line's scroll-margin under the column title or the sticky top.
    first.focus({ preventScroll: true });
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    first.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
  };

  // The columns' content is about to change: a focus inside them (a business, a highlighted line, Try again) would
  // be lost with the old nodes, so it goes to the dialog first, where ←/→ and Tab still work.
  const leaveCols = () => { if (cols.contains(document.activeElement)) dialog.focus({ preventScroll: true }); };
  const swapCols = (...content) => {
    leaveCols();
    cols.hidden = false;
    replace(cols, content);
  };
  const showDetail = (p, r) => {
    leaveCols();
    showHead(p, r);
    const mentions = rankedMentions(r);
    // L-2g/L-2i: one row per place (its first mention jumps; one clean quote, "mentioned again"), no websites and apps.
    const { rows: placesRows, hidden: hiddenSites } = answerPlaces(mentions, oursOf(p, mentions, place));
    const hasText = text(r?.response_text) !== '';
    // A row reads as one line of text: "3. Hyatt Regency Sochi — Your business" (the dash only for screen readers).
    // With a full answer the name is a button (В.1): it shows where the AI named this business; stretched over the
    // row by CSS, so the quote is part of the target too.
    const mentionRow = ({ m, all, ours: mine, title: name, alsoWritten, quote }) => {
      const li = h('li', { class: mine ? 'mention mention-ours' : 'mention' });
      const label = hasText
        ? h('button', { type: 'button', class: 'mention-jump', onclick: () => showMention(m, li, mine) },
          name, h('span', { class: 'sr-only' }, T.showInAnswer))
        : name;
      li.append(
        h('p', { class: 'mention-title' },
          m.position != null
            ? [h('span', { class: 'mention-pos' }, `${m.position}.`), ' ']
            : [h('span', { class: 'mention-pos', 'aria-hidden': 'true' }, '–'), h('span', { class: 'sr-only' }, T.notRankedMention)],
          h('span', { class: 'mention-name' }, label,
            mine ? [h('span', { class: 'sr-only' }, ' — '), h('span', { class: 'tag' }, T.yourHotel)] : null),
          mapLink(name, mentionMap(m, r, question?.text))),
        ...[alsoWritten.length ? h('p', { class: 'also-written mention-also' }, T.alsoWritten(alsoWritten)) : null,
          all.length > 1 ? h('p', { class: 'also-written mention-also mention-again' }, T.mentionedAgain(all.length)) : null,
          quote ? h('blockquote', { class: 'mention-context' }, quoteNodes(quote)) : null].filter(Boolean));
      return li;
    };
    clearHit();
    const findings = findingsList(r, 'findings', (list) => [h('h3', { id: 'answer-findings-title', class: 'mentions-title' }, T.findingsTitle), list]);
    replace(findingsBox, findings);
    findingsBox.hidden = !findings;
    replace(listTitle, T.hotelsNamed, placesRows.length ? h('span', { class: 'count' }, T.count(placesRows.length)) : null);
    replace(listBody, placesRows.length
      ? h('ol', { class: 'mentions', role: 'list' }, placesRows.map(mentionRow))
      : h('p', { class: 'muted' }, T.noHotelsNamed),
    hiddenSites ? h('p', { class: 'muted mentions-hidden' }, T.hiddenSites(hiddenSites)) : null);
    replace(textBody, hasText
      ? h('div', { class: 'answer-text' }, answerText(r.response_text))
      : h('p', { class: 'muted answer-missing' }, T.noAnswerText));
    // E: what the copy links copy, and the search kept from the answer before (its first match current, no scroll).
    resetCopy();
    drawnNow = { p, r };
    copyAnsBtn.hidden = !hasText;
    findRow.hidden = !hasText;
    syncTools();
    // Review 55-61: the new answer's thread first, so the search never counts the replies of the answer before.
    drawChat(p, hasText);
    runFind({ scroll: false });
    swapCols(listCol, textCol);
    listCol.scrollTop = 0;
    textCol.scrollTop = 0;
    dialog.scrollTop = 0;
  };

  // ТЗ v5 E.1: copy. Only navigator.clipboard.writeText; where there is none, or it is refused, the column's text is
  // selected for the reader to copy (the answer in place; the summary in a read-only box under the left title).
  let drawnNow = null; // { p, r }: the answer drawn in the columns, null while loading, failed or none
  let copyTimer = null;
  let copyFail = [];
  const syncTools = () => {
    const off = !drawnNow;
    for (const el of [copySumBtn, copyAnsBtn, findInput, findPrev, findNext]) el.setAttribute('aria-disabled', String(off || ((el === findPrev || el === findNext) && !findHits.length)));
    findInput.readOnly = off;
  };
  const resetCopy = () => {
    clearTimeout(copyTimer);
    // One "Copied" at a time: the two column links and every reply's "Copy reply" (build 55-39 P2).
    for (const b of [copySumBtn, copyAnsBtn, ...chatBox.querySelectorAll('.copy-btn')]) b.firstChild.textContent = b.dataset.label;
    for (const el of copyFail) el.remove();
    copyFail = [];
  };
  // `what`: 'summary' (Copy list), 'answer' (Copy answer / Copy original answer: the original only) or 'reply' (build
  // 55-39 P2, owner's question 4: a follow-up's "Copy reply", `reply` = { btn, row, el }: its reply as drawn, plainAnswer
  // of its text, the line model of Copy answer).
  const copyNow = async (what, reply = null) => {
    const btn = what === 'reply' ? reply?.btn : what === 'answer' ? copyAnsBtn : copySumBtn;
    if (!drawnNow || !btn || btn.getAttribute('aria-disabled') === 'true') return;
    const { p, r } = drawnNow;
    const words = what === 'answer' ? plainAnswer(r.response_text) : what === 'reply' ? plainAnswer(reply.row.response_text)
      : summaryText({ place, offering, question, llm: state.llm, p, r });
    const at = drawnNow;
    let ok = false;
    try {
      if (typeof navigator.clipboard?.writeText === 'function') { await navigator.clipboard.writeText(words); ok = true; }
    } catch { ok = false; }
    if (gone() || drawnNow !== at || !btn.isConnected) return;
    resetCopy();
    if (ok) {
      btn.firstChild.textContent = T.copied;
      say(what === 'reply' ? T.copiedReply : what === 'answer' ? T.copiedAnswer : T.copiedList);
      copyTimer = setTimeout(() => { btn.firstChild.textContent = btn.dataset.label; }, 2000);
      return;
    }
    if (what === 'reply') {
      // No clipboard: the reply is selected in place, the note under its heading (open for the owner: its words).
      const note = h('p', { class: 'copy-note chat-copy-note', role: 'status' }, T.copyFailReply);
      (btn.closest('.chat-turn-head') ?? btn).after(note);
      copyFail = [note];
      getSelection()?.selectAllChildren(reply.el);
      return;
    }
    if (what === 'answer') {
      const note = h('p', { class: 'copy-note', role: 'status' }, T.copyFailAnswer);
      textHead.after(note);
      copyFail = [note];
      getSelection()?.selectAllChildren(textBody);
      return;
    }
    const note = h('p', { id: 'copy-note-summary', class: 'copy-note', role: 'status' }, T.copyFailSummary);
    const box = h('textarea', { class: 'copy-fallback', readonly: true, rows: 6, 'aria-labelledby': 'copy-note-summary' }, words);
    listHead.after(note, box);
    copyFail = [note, box];
    box.focus({ preventScroll: true });
    box.select();
  };

  // ТЗ v5 E.2: the search. The lines' text nodes are cut where a match starts and ends, each piece wrapped in
  // mark.find-hit (data-i: its match; one across a bold edge is several marks with one index); clearing unwraps them
  // and joins the text again, so the answer's DOM is what it was. The mention's plate (.is-hit, whole lines) is left
  // alone, and the marks don't change what findMention() reads (textContent).
  let findHits = []; // per match, its marks in reading order
  let findCur = -1; // the current match; -1: found, none shown yet (review L1: the count says "4 matches", Enter shows 1)
  let findSwallow = false;
  const clearMarks = () => {
    const touched = new Set();
    for (const m of textCol.querySelectorAll('mark.find-hit')) { touched.add(m.parentNode); m.replaceWith(...m.childNodes); }
    for (const el of touched) el.normalize();
    findHits = [];
    findCur = -1;
  };
  const markLine = (line, list) => {
    const nodes = [];
    const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(), at = 0; n; n = walk.nextNode()) { nodes.push({ n, at }); at += n.data.length; }
    // From the end, so the offsets still to be cut stay in the (shortened) earlier nodes.
    for (const m of list.slice().reverse()) {
      for (const { n, at } of nodes.slice().reverse()) {
        const a = Math.max(m.start - at, 0), b = Math.min(m.end - at, n.data.length);
        if (a >= b) continue;
        if (b < n.data.length) n.splitText(b);
        const piece = a > 0 ? n.splitText(a) : n;
        const mark = h('mark', { class: 'find-hit', 'data-i': m.i });
        piece.replaceWith(mark);
        mark.append(piece);
        findHits[m.i].unshift(mark);
      }
    }
  };
  // Review L1: the count says "2 of 5" for a match shown, "5 matches" before one is, "Type 2 or more letters" under two.
  const showFind = (scroll) => {
    for (const m of textCol.querySelectorAll('mark.find-hit.is-current')) m.classList.remove('is-current');
    const q = findInput.value.trim();
    const n = findHits.length;
    findCount.textContent = !drawnNow || !q ? '' : q.length < 2 ? T.findShort : !n ? T.findNone : findCur < 0 ? T.findTotal(n) : T.findCount(findCur + 1, n);
    syncTools();
    if (findCur < 0) return;
    for (const m of findHits[findCur]) m.classList.add('is-current');
    if (!scroll) return;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    findHits[findCur][0].scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' });
  };
  // A new query or a new answer. Typing where the column scrolls on its own (two columns: the field stays in view)
  // shows the first match at once; in one column, and for a new answer, the matches are marked and counted, and the
  // first Enter shows the first one (review L1: every Enter moves to a match and brings it into view).
  // Decision 78, second step (build 55-37): a table row is searched cell by cell, so a match never runs from the end of
  // one cell into the next; a match in a cell off to the side is scrolled into view with its table's box.
  const runFind = ({ scroll = null } = {}) => {
    clearMarks();
    // The design spec (13 Nov 2026): Find covers the original and the follow-ups' replies (their lines, never the
    // mention's plates, which stay on the original).
    const lines = drawnNow ? [...textBody.querySelectorAll('.answer-line'), ...chatBox.querySelectorAll('.chat-reply .answer-line')] : [];
    const units = lines.flatMap((line) => (line.tagName === 'TR' ? [...line.cells] : [line]));
    const matches = findMatches(units.map((el) => el.textContent), findInput.value).map((m, i) => ({ ...m, i }));
    findHits = matches.map(() => []);
    units.forEach((unit, k) => { const list = matches.filter((m) => m.line === k); if (list.length) markLine(unit, list); });
    const show = findHits.length > 0 && (scroll ?? twoCols());
    findCur = show ? 0 : -1;
    showFind(show);
  };
  const stepFind = (step) => {
    if (!drawnNow || !findHits.length) return;
    const n = findHits.length;
    findCur = findCur < 0 ? (step > 0 ? 0 : n - 1) : (findCur + step + n) % n;
    showFind(true);
  };
  const findKey = (e) => {
    findSwallow = false;
    if (e.key === 'Escape' && findInput.value !== '' && !e.altKey && !e.ctrlKey && !e.metaKey) {
      // Esc in a field with text clears the search, not the popup (nor the calendar or the PDF menu). A browser that
      // still sends the dialog its cancel for this key gets it refused, up to the key's release (findSwallow).
      e.preventDefault();
      e.stopPropagation();
      findSwallow = true;
      findInput.value = '';
      runFind();
      return;
    }
    if (e.key !== 'Enter' || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    e.preventDefault();
    stepFind(e.shiftKey ? -1 : 1);
  };

  // Г.4: loading. One "Loading the answer…" line in the headline; the columns keep what they had, dimmed, without
  // the highlight, and take no clicks, no Tab and no reading.
  const loading = h('p', { class: 'skeleton loading-line', role: 'status' }, T.loadingAnswer);
  const busy = (on, line = on) => {
    if (line) headline.append(loading); else loading.remove();
    // inert: no Tab, no press and no screen reader into what is about to go.
    // tz-1.3.0 §D.2: the last answer's findings go at once, so they are never read as the new answer's.
    if (on) { clearHit(); resetCopy(); drawnNow = null; syncTools(); findingsBox.hidden = true; replace(findingsBox); cols.setAttribute('aria-busy', 'true'); cols.classList.add('is-loading'); cols.inert = true; }
    else { cols.removeAttribute('aria-busy'); cols.classList.remove('is-loading'); cols.inert = false; }
  };

  // One answer's detail: from memory, or one GET /analytics_data/<id>.json, kept in memory once it comes (whoever
  // still waits for it). A request already on its way for this id is awaited, not sent again.
  const fetchDetail = (id) => memDetail(mem, id);

  // The open answer's detail: from memory, or one GET /analytics_data/<id>.json (a request already on its way for
  // this id is awaited, not repeated). A response is drawn only while it is still the one asked for last (`seq`)
  // and the popup is open; it is kept in `details` either way. `refocus`: the popup's Try again held the focus; the
  // retry removes it, so the dialog holds the focus while loading and a new failure gives it to the new Try again.
  // `announce`: a move inside the popup, said by #answer-status once the answer is drawn.
  const load = async ({ refocus = false, announce = false } = {}) => {
    const p = current();
    const mySeq = ++state.seq;
    state.failed = false;
    if (refocus) dialog.focus({ preventScroll: true });
    const drawn = (r) => {
      busy(false);
      showDetail(p, r);
      if (announce) say(pointLabel(p, state.index, state.points.length));
    };
    if (state.details.has(p.id)) return drawn(state.details.get(p.id));
    showHead(p, null);
    busy(true);
    // One column: the popup scrolls, and a reader deep in the old answer would not see "Loading the answer…" (review
    // F3); back to the top at once, not only when the answer is drawn. Two columns: the popup itself never scrolls.
    dialog.scrollTop = 0;
    let r;
    try {
      r = await fetchDetail(p.id);
    } catch (err) {
      if (err.isAuth || gone() || mySeq !== state.seq) return;
      busy(false);
      state.failed = true;
      // The result in the headline stays: it comes from the point.
      const block = errorBlock(T.couldntLoadAnswer, T.tryAgain, (had) => load({ refocus: had }), err);
      swapCols(block);
      if (refocus) focusRetry(block);
      return;
    }
    if (gone() || mySeq !== state.seq) return;
    drawn(r);
  };

  // Г.4: to answer i of this assistant. At once, from the point: the strip, the position, the date and the result;
  // then the detail (from memory or one request). The open answer again does nothing, unless it failed to load.
  const go = (i, { fromDot = false } = {}) => {
    if (state.mode !== 'points' || navLocked() || i < 0 || i >= state.points.length) return;
    if (i === state.index && !state.failed) { if (fromDot) drawStrip({ focusCurrent: true }); return; }
    leaveCols();
    state.index = i;
    state.tRef = Date.parse(current().created_at);
    drawNav({ focusCurrent: fromDot });
    load({ announce: true });
  };

  // Д: another assistant. At once: the tab, the title and the assistant line; the result is hidden until one of its
  // answers is open. Its answers come from memory or from one GET /analytics_data.json for this business and
  // question; then its answer closest in time to the one open before opens (a tie goes to the earlier one, then the
  // smaller id). An assistant without answers says so in the strip row; the popup stays, the tabs still work.
  const switchLlm = (l) => {
    if (l.id === state.llm?.id || navLocked()) return;
    leaveCols();
    state.llm = l;
    state.seq += 1; // a detail still on its way belongs to the other assistant: it is kept, not drawn
    for (const b of tabs?.querySelectorAll('.switch-tab') || []) b.setAttribute('aria-pressed', String(b.dataset.llm === String(l.id)));
    showTitle();
    showHead(null, null);
    loading.remove();
    // E: nothing to copy or search until one of its answers is drawn.
    resetCopy();
    drawnNow = null;
    syncTools();
    loadPoints(l);
  };
  const loadPoints = async (l, refocus = false) => {
    const mySwitch = ++state.llmSeq;
    // ТЗ v5 §1/B.3: the page's memory first (cut to the chart's period, ending at the same moment), else one request,
    // the page's own (memSeries, review R1/F8): one already on its way for this assistant (just switched on) is awaited.
    const key = pointsKey(place.id, question.id, l.id);
    let pts = state.pointsByLlm.get(l.id) ?? (mem.points.has(key) ? inPeriod(mem.points.get(key), days, now) : null);
    if (!pts) {
      state.mode = 'loading';
      drawNav();
      if (refocus) dialog.focus({ preventScroll: true });
      busy(true, false);
      try {
        const all = await memSeries(mem, place.id, question.id, l.id, () => !gone() && mySwitch === state.llmSeq);
        pts = inPeriod(all, days, now);
      } catch (err) {
        if (err.isAuth || gone() || mySwitch !== state.llmSeq) return;
        busy(false);
        state.mode = 'error';
        const block = errorBlock(T.couldntLoadAnswers, T.tryAgain, (had) => loadPoints(l, had), err);
        drawNav(block);
        cols.hidden = true;
        if (refocus) focusRetry(block);
        return;
      }
      if (gone() || mySwitch !== state.llmSeq) return;
    }
    busy(false);
    state.pointsByLlm.set(l.id, pts);
    state.points = pts;
    if (!pts.length) {
      state.emptyInPeriod = !!days && (mem.points.get(key)?.length ?? 0) > 0;
      state.mode = 'empty';
      drawNav();
      cols.hidden = true;
      return;
    }
    let best = 0;
    pts.forEach((p, k) => { if (Math.abs(Date.parse(p.created_at) - state.tRef) < Math.abs(Date.parse(pts[best].created_at) - state.tRef)) best = k; });
    state.mode = 'points';
    state.index = best;
    state.tRef = Date.parse(current().created_at);
    drawNav();
    load({ announce: true });
  };

  load();
  // Owner's question 0 (the design spec accepted on 13 Nov 2026): the question's follow-ups are read the first time a
  // popup opens for it (ONE GET /responses?question_id= per question per page, after the answer's own request;
  // never on hover or focus). After a failure only Try again reads it again.
  if (isIdNo(question?.id)) {
    const list = chatList(question.id);
    if (!list.rows && !list.reading && !list.checkedAt) readChats(question.id).catch(() => {});
  }
}

render();
