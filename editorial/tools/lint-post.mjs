#!/usr/bin/env node
// Linter for draft news posts of aimpex.co. Node built-ins only (Node >= 22.18). Reads the repo, never writes to it.
//
//   node lint-post.mjs [--json] [--draft] [--repo <path to the london folder>] post.json [more.json ...]
//
// It imports the site's own modules read-only (news.mjs buildPost, checks.mjs, data.mjs loadSeo) and runs the real
// validation on the draft with DUMMY answers, so the rules cannot drift from the build. The one third-party import on
// that path (@resvg/resvg-wasm, draws pictures) is replaced by an empty stub in memory.
//
// Draft: { kind, slug, headline, lead, sections: [{ heading, text, image, alt, caption }], takeaway, correction,
//          quote: { text }, legalChecked: null|"YYYY-MM-DD" }. A real post.json works too. Optional extras:
//   "questionTranslation": { "<question id>": "English text" }   checked like a heading: no digit, place, client name or guard word
//   "answers":    [34799, ...]     ids that {{model:<id>}} etc. may name (default: every id found in the tokens)
//   "placeNames": ["Cafe X", ...]  places named in the real answers: switches the place-name rule on for the draft
//   "landmark":   "Seven Dials"    the post's landmark (its name is allowed in the headline)
//
// By default the file is treated as the post.json that will be published: "legalChecked", "cardsChecked" and "updated"
// must then be null or a date, exactly as the build demands, and anything else is a build error. With --draft the file is
// a text draft: true or false in the two flags, and a missing "updated" next to a correction, are tolerated (the text is
// tested as if the site owner had said yes and the corrected day were today) and reported as guide warnings.
//
// Severity: "build-error" = the site build would refuse the post; "guide-warning" = it would pass, but our editorial
// guide or common sense says no. Exit code: 0 no build errors, 1 build errors, 2 the linter could not run.
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const DEFAULT_REPO = '/home/user/zeroeight-aiconnect/london';

// ------------------------------------------------------------------ the site's own code

async function loadRepo(repo) {
  process.env.LONDON_PUBLIC = '1'; // as `npm run site:build` does
  const at = (file) => pathToFileURL(path.join(repo, file)).href;
  await import(at('scripts/unit/register.mjs')); // the repo's own TypeScript/Vite hooks
  registerHooks({
    resolve(specifier, context, next) {
      if (!specifier.startsWith('@resvg/')) return next(specifier, context);
      const stub = 'export class Resvg {} export function initWasm() { throw new Error("stub: no images in the linter"); }';
      return { url: `data:text/javascript,${encodeURIComponent(stub)}`, shortCircuit: true };
    },
  });
  const [news, checks, data, dates] = await Promise.all([
    import(at('scripts/site/news.mjs')),
    import(at('scripts/site/checks.mjs')),
    import(at('scripts/site/data.mjs')),
    import(at('src/lib/dates.ts')),
  ]);
  const seo = data.loadSeo();
  const posts = news.readPostFiles(path.join(repo, 'content', 'news'));
  return { news, checks, seo, posts, today: dates.todayLondon() };
}

// ------------------------------------------------------------------ constants the repo does not export (news.mjs)

/** news.mjs tokenValue(): name → what it needs. */
const TOKENS = {
  answers: 'number', models: 'number', distinct: 'number', shared: 'number', once: 'number', days: 'number',
  acrossLandmarks: 'number', compareMin: 'number', common: 'number, ids', places: 'number, id', alsoNamed: 'number, id',
  sharedNames: 'text', acrossLandmarksNames: 'text', commonNames: 'text, ids', date: 'text', year: 'text', day: 'text, id',
  landmark: 'text, id optional', landmarks: 'text', model: 'text, id', maker: 'text, id', language: 'text, id',
  question: 'question, id',
};
const TOKEN = /\{\{([^{}]*)\}\}/g;
/** Tokens that print place names: the build refuses place names in a headline, lead, heading, alt, caption or correction. */
const NAME_TOKENS = new Set(['sharedNames', 'commonNames', 'acrossLandmarksNames']);
const LINK = /\[([^[\]]+)\]\(([^()\s]*)\)/g;
/** checks.mjs jsonLdProblems (headline, lead, slug) and build.mjs (llms.txt: headline, lead). */
const JSONLD_CONTACT = /wa\.me|whatsapp|\+?44\s?7586|447586/i;
const LLMS_FORBIDDEN = /wa\.me|whatsapp|447586|\/api\/|ChatGPT|through their APIs/i;
/** checks.mjs htmlProblems: the only map link queries that survive the page check. */
const MAP_QUERY = /^anchor=\d+(&answer=\d+)?(&tab=[a-z]+)?(&period=(1d|7d|30d)&to=\d{4}-\d{2}-\d{2})?$/;

/** news.mjs resolver() (not exported): the pages a post may link to. */
function makeResolver({ seo, posts, slug }) {
  const paths = new Set(['/', '/london', '/how-we-count', '/about', '/news']);
  for (const [p, entry] of Object.entries(seo.dates)) if (p.startsWith('/london/') && entry.removed === undefined) paths.add(p);
  for (const post of posts) if (post.json.status === 'published') paths.add(`/news/${post.json.slug}`);
  if (typeof slug === 'string') paths.add(`/news/${slug}`);
  const resolves = (target) => {
    const [urlPath, query] = target.split('?');
    if (urlPath === '/' && query !== undefined) return /^anchor=\d+(&|$)/.test(query);
    return query === undefined && paths.has(urlPath);
  };
  return { paths, resolves };
}

// ------------------------------------------------------------------ dummy facts

const DUMMY_PLACES = [
  'Quillon Yard', 'Ferncastle Row', 'Ostrel Kitchen', 'Mossbeck Rooms', 'Tarnwick Pantry', 'Hollis Quern', 'Varley Nook', 'Brindle Hatch',
  'Coppergate Larder', 'Wrenfold House', 'Pellam Corner', 'Lindrick Parlour', 'Askrigg Tables', 'Thornby Cellar', 'Marrick Loft', 'Eskdale Counter',
];
/** Two sets of plausible values: a length rule broken in both is an error, in one only a warning. */
const PROFILES = {
  short: {
    models: [['model-a', 'openai'], ['model-b', 'openai']], places: 3, landmark: 'Angel Station',
    question: 'Where can I get coffee?', dates: ['2026-12-02'],
  },
  long: {
    models: [['sample-model-aa-5', 'anthropic'], ['sample-model-bb-5', 'gemini'], ['sample-model-cc', 'deepseek'], ['sample-model-dd-5', 'anthropic'], ['sample-model-ee', 'openai']],
    places: 16, landmark: 'Shoreditch High Street Station',
    question: 'I am near the station with two friends. Where can we get a good coffee and sit down?',
    dates: ['2026-11-28', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05'],
  },
};

function dummyData(profile, ids, { placeNames, landmark, quoteText }) {
  const title = landmark ?? profile.landmark;
  const places = [...placeNames, ...DUMMY_PLACES].slice(0, Math.max(profile.places, placeNames.length));
  const models = profile.models.map(([label, provider], i) => ({ id: i + 1, label, provider, active: true }));
  const answersById = new Map();
  const byAnswer = new Map();
  ids.forEach((id, i) => {
    const day = profile.dates[i % profile.dates.length];
    answersById.set(id, {
      questionId: 1,
      landmarkId: 1,
      answer: {
        modelId: models[i % models.length].id, requestText: profile.question, createdAt: `${day}T10:00:00Z`, londonDate: day,
        text: { kind: 'shown', markdown: quoteText ?? 'Dummy answer.' },
      },
    });
    byAnswer.set(id, {
      kind: 'mentions', hidden: [],
      mentions: places.map((place, k) => ({
        id: k + 1, ordinal: k + 1, position: k + 1, quote: null, quoteFromTable: false,
        place: { id: k + 1, key: `p${k}`, title: place, categoryId: null },
      })),
    });
  });
  return {
    answersById, byAnswer, models,
    questionClass: () => 'research',
    questionById: new Map([[1, { id: 1, text: profile.question, language: { code: 'english', title: 'English' } }]]),
    landmarks: [{ id: 1, title }],
  };
}

/** A 1080×1080 PNG header with no pixels: enough for the build's size and metadata checks. */
function dummyPng() {
  const chunk = (type, body) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4, 'latin1');
    return Buffer.concat([head, body, Buffer.alloc(4)]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(1080, 0);
  ihdr.writeUInt32BE(1080, 4);
  return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), chunk('IHDR', ihdr), chunk('IEND', Buffer.alloc(0))]);
}

// ------------------------------------------------------------------ helpers

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const tokensOf = (text) => [...text.matchAll(TOKEN)].map((m) => m[1]);
const tokenName = (body) => body.split('|')[0].split(':')[0].trim();

/** Every text field: { where, text, guarded } (guarded = the strict rules of a headline). */
function fieldsOf(draft) {
  const out = [];
  const add = (where, text, guarded) => typeof text === 'string' && text !== '' && out.push({ where, text, guarded });
  add('headline', draft.headline, true);
  add('lead', draft.lead, true);
  (Array.isArray(draft.sections) ? draft.sections : []).forEach((s, i) => {
    if (!isObject(s)) return;
    add(`section ${i + 1} heading`, s.heading, true);
    add(`section ${i + 1} text`, s.text, false);
    add(`section ${i + 1} alt`, s.alt, true);
    add(`section ${i + 1} caption`, s.caption, true);
  });
  add('takeaway', draft.takeaway, false);
  add('correction', draft.correction, true);
  return out;
}

/** The post with `change` applied to its texts (only to the headline-like ones when `guardedOnly`). */
function mapTexts(post, change, guardedOnly = false) {
  const on = (text) => (typeof text === 'string' ? change(text) : text);
  const body = guardedOnly ? (text) => text : on;
  return {
    ...post, headline: on(post.headline), lead: on(post.lead), correction: on(post.correction), takeaway: body(post.takeaway),
    sections: post.sections.map((s) => ({ ...s, heading: on(s.heading), text: body(s.text), alt: on(s.alt), caption: on(s.caption) })),
  };
}
/** Square brackets that are not part of a link or a token, taken out. */
const stripBrackets = (text) =>
  text.split(/(\{\{[^{}]*\}\}|\[[^[\]]+\]\([^()\s]*\))/).map((part, i) => (i % 2 === 1 ? part : part.replace(/[[\]]/g, ''))).join('');

/** The words a reader sees: tokens as one word (or their written forms), links as their text. */
const plain = (text, token = '\u2116') =>
  text
    .replace(TOKEN, (_, body) => (body.includes('|') ? body.split('|').slice(1).join(' / ') : token))
    .replace(LINK, '$1')
    .replace(/\s+/g, ' ');

/** Message of the build → [rule id in build-rules.json, field]. */
function classify(message) {
  const field = /^(headline|lead|correction|takeaway|slug|quote|section \d+(?: (?:heading|text|alt|caption))?)\b/.exec(message)?.[1] ?? 'post';
  const rules = [
    [/^headline is \d+ characters/, 'headline-length'], [/^lead is \d+ characters/, 'lead-length'],
    [/invisible or control/, 'invisible-characters'], [/a digit typed by hand/, 'digits'],
    [/^slug .* has the word|^slug .* names a/, 'slug-words'], [/^slug /, 'slug-format'],
    [/names a client business/, 'client-names'], [/names a place/, 'place-names'],
    [/^quote has the word|^quote|a quote always|"quote"/, 'quote'],
    [/allowed in body text only after/, 'guard-words-body'], [/has the word/, 'guard-words'],
    [/link target|links are allowed only|"\[" or "\]"/, 'links'], [/token/, 'tokens'],
    [/alt must be/, 'alt-length'], [/caption|image|card/i, 'images'], [/orrection|orrected/, 'correction'],
    [/sections?/, 'sections'], [/takeaway/, 'takeaway'], [/"(headline|lead)" is missing/, 'required-fields'],
  ];
  return { rule: rules.find(([pattern]) => pattern.test(message))?.[1] ?? 'post-shape', field };
}

// ------------------------------------------------------------------ the linter

export function lintPost(input, repo, opts = {}) {
  const { news, checks, seo, posts, today } = repo;
  const errors = [];
  const warnings = [];
  const clients = seo.questions.clientBusinessNames;
  // Client names are confidential: never printed.
  const mask = (text) => clients.reduce((out, name) => out.split(name).join('[client name]'), text);
  const push = (list, severity, rule, field, message) => {
    const item = { severity, rule, field, message: mask(message.startsWith(`${field}: `) ? message.slice(field.length + 2) : message) };
    if (!list.some((x) => x.rule === rule && x.field === field && x.message === item.message)) list.push(item);
  };
  const error = (rule, field, message) => push(errors, 'build-error', rule, field, message);
  const guide = (rule, field, message) => push(warnings, 'guide-warning', rule, field, message);

  if (!isObject(input)) {
    error('post-shape', 'post', 'the draft is not a JSON object');
    return { errors, warnings, ids: [] };
  }
  const draft = structuredClone(input);
  const kind = draft.kind ?? 'data';
  const service = kind === 'service';
  const fields = fieldsOf(draft);
  const allTokens = fields.flatMap(({ where, text }) => tokensOf(text).map((body) => ({ where, body })));

  // Answer IDs for the dummy facts.
  const tokenIds = allTokens
    .flatMap(({ body }) => (body.split('|')[0].split(':')[1] ?? '').split(','))
    .map((x) => Number(x.trim()))
    .filter((x) => Number.isInteger(x) && x > 0);
  const given = Array.isArray(draft.answers) && draft.answers.length > 0;
  let ids = given ? draft.answers : [...new Set(tokenIds)];
  if (!service && ids.length === 0) ids = [900001, 900002];
  const dummyIds = ids.filter((id) => Number.isInteger(id) && id > 0);

  // The draft as the build's post.json, with today's date for the fields a draft leaves out.
  const legal = draft.legalChecked === true ? today : draft.legalChecked || null;
  const images = new Map();
  const planned = new Set();
  const sections = Array.isArray(draft.sections)
    ? draft.sections.map((s, i) => {
        if (!isObject(s)) return s;
        const out = { ...s };
        const hasImage = s.image !== null && s.image !== undefined && s.image !== '';
        if (!hasImage) out.image = null;
        if (!hasImage && (s.alt || s.caption)) {
          out.image = `card-${9000 + i}.png`; // checked as if the card were there
          planned.add(i + 1);
        }
        if (out.image !== null) images.set(out.image, dummyPng());
        return out;
      })
    : draft.sections;
  const hasQuote = draft.quote !== null && draft.quote !== undefined;
  const slug = draft.slug;
  const json = {
    ...draft,
    kind,
    published: draft.published ?? today,
    updated: draft.updated ?? (draft.correction ? today : null),
    correction: draft.correction ?? null,
    answers: service ? (draft.answers ?? []) : ids,
    sections,
    quote: hasQuote && isObject(draft.quote) ? { answer: draft.quote.answer ?? dummyIds[0], text: draft.quote.text } : (draft.quote ?? null),
    instagram: draft.instagram ?? null,
    cardsChecked: draft.cardsChecked || today,
    legalChecked: legal,
    questionTranslation: null, // dummy answers are English
  };

  const { paths, resolves } = makeResolver({ seo, posts, slug });
  const placeNames = Array.isArray(draft.placeNames) ? draft.placeNames.filter((x) => typeof x === 'string' && x.trim() !== '') : [];
  const run = (profile, post) => {
    const data = dummyData(profile, dummyIds, { placeNames, landmark: draft.landmark, quoteText: isObject(draft.quote) ? String(draft.quote.text ?? '') : undefined });
    const folder = typeof post.slug === 'string' ? post.slug : 'draft';
    const result = news.buildPost({ folder, dir: '', json: post, images }, { data, pages: [], seo, today, resolves });
    return (result.problems ?? []).map((problem) => problem.replace(/^news "[^]*?": /, ''));
  };

  // The build stops at shape problems before it reads any text, so a second run uses a repaired copy: all at once here.
  const GOOD = 'Plain filler words, long enough for a lead and with nothing in them that any rule could mind.';
  const repaired = {
    ...json,
    kind: service ? 'service' : 'data',
    slug: typeof slug === 'string' && news.SLUG_PATTERN.test(slug) && slug.length <= 60 && !/-(16x9|4x3|1x1)$|^(img|feed|index)$/.test(slug) ? slug : 'draft',
    published: today,
    updated: json.correction ? today : null,
    correction: typeof json.correction === 'string' ? json.correction : null,
    headline: typeof json.headline === 'string' && json.headline.trim() ? json.headline : 'Filler headline',
    lead: typeof json.lead === 'string' && json.lead.trim() ? json.lead : GOOD,
    answers: service ? [] : dummyIds.length > 0 ? [...new Set(dummyIds)] : [900001],
    takeaway: service ? null : typeof json.takeaway === 'string' && json.takeaway.trim() ? json.takeaway : GOOD,
    quote: service ? null : json.quote,
    instagram: null,
    cardsChecked: today,
    legalChecked: typeof legal === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(legal) ? legal : null,
    sections: (Array.isArray(sections) && sections.length > 0 ? sections : [{ heading: 'Filler', text: 'Filler.' }])
      .slice(0, 10)
      .map((s) => ({ ...(isObject(s) ? s : {}), heading: typeof s?.heading === 'string' ? s.heading : 'Filler', text: typeof s?.text === 'string' ? s.text : 'Filler.' })),
  };
  const found = new Set([...run(PROFILES.short, json), ...run(PROFILES.short, repaired)]);
  // The build stops at the first bad token, link or bracket of a field. Take each one out and look again, so that every
  // problem is listed at once. Lengths are not judged on such a mended text.
  let mended = repaired;
  for (let round = 0; round < 100; round += 1) {
    const before = JSON.stringify(mended);
    for (const message of run(PROFILES.short, mended)) {
      const body = /^(?:unknown )?token \{\{([^{}]*)\}\}/.exec(message)?.[1];
      const target = /link target "([^"]*)"/.exec(message)?.[1];
      if (body !== undefined) mended = mapTexts(mended, (text) => text.replaceAll(`{{${body}}}`, 'word'));
      else if (target !== undefined) mended = mapTexts(mended, (text) => text.replace(LINK, (all, label, to) => (to === target ? label : all)));
      else if (/links are allowed only/.test(message)) mended = mapTexts(mended, (text) => text.replace(/\[([^[\]]+)\]\([^()]*\)/g, '$1'), true);
      else if (/a "\[" or "\]"/.test(message)) mended = mapTexts(mended, stripBrackets);
      else if (/^(TypeError|RangeError)/.test(message)) mended = mapTexts(mended, (text) => text.replace(/\{\{\s*(date|year)[^{}]*\}\}/g, 'word'));
    }
    if (JSON.stringify(mended) === before) break;
    for (const message of run(PROFILES.short, mended)) if (!/^(headline|lead) is \d+ characters/.test(message)) found.add(message);
  }
  const lengthOf = (list, name) => list.find((m) => m.startsWith(`${name} is `) && /characters/.test(m));
  const longRun = run(PROFILES.long, repaired);
  for (const name of ['headline', 'lead']) {
    const short = lengthOf([...found], name);
    const long = lengthOf(longRun, name);
    if ((short === undefined) !== (long === undefined)) {
      if (short !== undefined) found.delete(short);
      guide(`${name}-length`, name, `length depends on the real token values: with ${short === undefined ? 'long' : 'short'} dummy values ${short ?? long}`);
    }
  }
  for (const message of found) {
    if (/^(unknown )?token \{\{/.test(message)) {
      // The build does not say which field a bad token is in; the linter does.
      const body = /\{\{([^{}]*)\}\}/.exec(message)?.[1];
      const where = allTokens.find((x) => x.body === body)?.where ?? 'post';
      error('tokens', where, message);
      continue;
    }
    if (/^(TypeError|RangeError)/.test(message)) {
      error('tokens', 'post', `a token cannot be worked out without answers (the build prints "${message}")`);
      continue;
    }
    const { rule, field } = classify(message);
    const note = [...planned].some((n) => field.startsWith(`section ${n}`)) && /alt|caption/.test(message) ? ' [checked as if the card were attached]' : '';
    error(rule, field, `${message}${note}`);
  }

  for (const { where, body } of allTokens) {
    const name = tokenName(body);
    if (service && Object.hasOwn(TOKENS, name) && name !== 'compareMin') {
      const silent = ['answers', 'models', 'distinct', 'shared', 'once', 'days', 'acrossLandmarks'].includes(name)
        ? 'shows as 0' : name === 'landmarks' ? 'shows as nothing' : /Names$/.test(name) ? 'shows as "none" or fails' : 'fails the build';
      guide('service-tokens', where, `{{${body}}} in a service post: there are no answers, so it ${silent}`);
    }
  }
  for (const { where, text, guarded } of fields) {
    if (guarded) continue;
    for (const [, , target] of text.matchAll(LINK)) {
      if (resolves(target) && target.startsWith('/?') && !MAP_QUERY.test(target.slice(2))) error('links', where, `map link with unexpected query ${target} (checks.mjs)`);
    }
  }

  // Site-wide words, on the finished pages (checks.mjs, build.mjs). Questions in body text (<q>) are exempt.
  const banned = (text, field) => {
    for (const problem of checks.bannedProblems(text, placeNames, field)) {
      const word = /banned phrase "(.*)" in our prose/.exec(problem)?.[1];
      error('banned-words', field, `site-wide banned phrase "${word}": refused in every field${legal ? ', "legalChecked" does not lift it' : ''}`);
    }
  };
  for (const { where, text } of fields) banned(plain(text, ' '), where);
  if (hasQuote && isObject(draft.quote)) banned(String(draft.quote.text ?? ''), 'quote');
  if (typeof slug === 'string') banned(`https://aimpex.co/news/${slug}`, 'slug');
  for (const field of ['headline', 'lead']) {
    const text = typeof draft[field] === 'string' ? plain(draft[field], ' ') : '';
    const hit = JSONLD_CONTACT.exec(text) ?? LLMS_FORBIDDEN.exec(text);
    if (hit) error('contact-and-llms', field, `"${hit[0]}" is refused in ${field} (JSON-LD and llms.txt checks)`);
  }
  if (placeNames.length > 0) {
    const landmarkTitles = [...Object.values(seo.slugs).map((s) => s.replace(/-/g, ' ')), ...(draft.landmark ? [draft.landmark] : [])];
    for (const field of ['headline', 'lead']) {
      if (typeof draft[field] !== 'string' || errors.some((e) => e.rule === 'place-names' && e.field === field)) continue;
      for (const problem of checks.businessNameProblems([plain(draft[field], ' ')], { placeTitles: placeNames, landmarkTitles, file: field })) {
        error('place-names', field, problem);
      }
    }
  }

  // Our translation of a non-English question is our words: the same rules as a heading (news.mjs). The build run above
  // sets it to null (dummy answers are English), so it is tested here with the build's own helpers.
  if (isObject(draft.questionTranslation)) {
    for (const [qid, value] of Object.entries(draft.questionTranslation)) {
      const where = `questionTranslation ${qid}`;
      const text = String(value ?? '');
      if (news.invisibleIn(text) !== undefined) error('question-translation', where, 'an invisible or control character: retype the text');
      if (news.digitProblem(text)) error('question-translation', where, 'a digit typed by hand: the build refuses it');
      for (const word of news.guardWordsIn(text)) error('question-translation', where, `has the word "${word}", never allowed there`);
      for (const name of clients) if (news.fold(text).includes(news.fold(name))) error('question-translation', where, 'names a client business');
      for (const place of placeNames) if (news.fold(text).includes(news.fold(place))) error('question-translation', where, `names a place ("${place}")`);
      banned(text, where);
    }
  }

  // ---------------------------------------------------------------- passes the build, but shows wrong on the page
  for (const { where, text, guarded } of fields) {
    const raw = text.replace(TOKEN, ' ');
    const md = (what) => guide('markdown', where, `${what}: there is no Markdown except [text](/path), it shows literally`);
    if (/\*/.test(raw)) md('"*"');
    if (/(^|[^\p{L}\p{N}/])_|_([^\p{L}\p{N}]|$)/u.test(raw.replace(LINK, '$1'))) md('"_"');
    if (/`/.test(raw)) md('a backtick');
    if (/^\s*#/m.test(raw)) md('"#" at the start of a line');
    if (/^\s*>/m.test(raw)) md('">" at the start of a line');
    if (/^\s*([-+•–—]|\d+[.)])\s/m.test(raw)) md('a list marker at the start of a line');
    if (/<\/?[a-z][^>]*>|&[a-z]+;|&#\d+;/i.test(raw)) guide('html', where, 'HTML tags and entities show literally');
    if (/[{}]/.test(raw)) guide('stray-braces', where, 'a "{" or "}" outside a {{token}}: the build does not notice, readers would see it');
    if (/https?:\/\/|www\./i.test(raw.replace(LINK, '$1'))) guide('bare-url', where, 'a web address shows as plain text, not as a link');
    if (guarded && /[[\]]/.test(raw)) guide('brackets', where, 'square brackets show literally here');
    if (/[^\n]\n[^\n]/.test(text.replace(/\n[ \t]*\n/g, '\n\n')) && !guarded) guide('line-break', where, 'a single line break becomes a space; paragraphs need an empty line between them');
    if (guarded && tokensOf(text).some((body) => tokenName(body) === 'question')) {
      guide('question-token', where, '{{question:<id>}} puts the real question here as plain text: if it has a guard word or a banned word ("best" ...), the build fails. NOT TESTED');
    }
    if (guarded && tokensOf(text).some((body) => NAME_TOKENS.has(tokenName(body)))) {
      error('names-token', where, '{{sharedNames}}, {{commonNames}} and {{acrossLandmarksNames}} print place names, and the build refuses place names in a headline, lead, heading, alt text, caption or correction: use them only in body text or the takeaway');
    }
  }
  sections?.forEach?.((s, i) => {
    if (!isObject(s)) return;
    if (typeof s.heading === 'string' && s.heading.trim() === '') guide('empty-section', `section ${i + 1} heading`, 'empty heading: the build lets it through');
    if (typeof s.text === 'string' && s.text.trim() === '') guide('empty-section', `section ${i + 1} text`, 'empty text: the build lets it through');
  });
  if (planned.size > 0) guide('images', 'post', `alt/caption without "image" (section ${[...planned].join(', ')}): the build ignores them until a card is attached`);
  // The shape of the flags in post.json (the build: null or YYYY-MM-DD). A text draft (--draft) may leave them out or use true/false.
  const flagProblem = opts.draft ? guide : error;
  const isDate = (value) => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  for (const key of ['cardsChecked', 'legalChecked']) {
    const value = draft[key];
    if (value === undefined || value === null || isDate(value)) continue;
    if (typeof value === 'boolean') flagProblem(`${key}-value`, 'post', `"${key}": ${value} is refused by the build: use null (not checked) or a date "YYYY-MM-DD" (the site owner has said yes)`);
    else error(`${key}-value`, 'post', `"${key}" must be null or a date "YYYY-MM-DD", not ${JSON.stringify(value)}`);
  }
  if (images.size > planned.size && !isDate(draft.cardsChecked)) flagProblem('images', 'post', 'post.json needs "cardsChecked" with a date when a picture card is attached, or the build fails');
  if (draft.correction && !draft.updated) flagProblem('correction', 'correction', 'post.json needs "updated" with a date next to a correction, or the build fails');
  if (posts.some((post) => post.folder === slug)) guide('slug-format', 'slug', 'a post with this slug is already in content/news (fine if you are editing it)');

  // ---------------------------------------------------------------- the editorial guide
  const WORDS = [
    ['unfortunately', /\bunfortunately\b/i], ['delve', /\bdelv(e|es|ed|ing)\b/i], ['game-changing', /\bgame[- ]chang(ing|er|ers)\b/i],
    ['unlock', /\bunlock(s|ed|ing)?\b/i], ['revolutionary', /\brevolutionary\b/i], ['best', /\bbest\b/i], ['worst', /\bworst\b/i],
  ];
  for (const { where, text } of fields) {
    for (const para of text.split(/\n\s*\n/)) {
      for (const sentence of plain(para).split(/(?<=[.!?…]["”’)]?)\s+/u)) {
        const count = sentence.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
        if (count > 25) guide('guide-long-sentence', where, `${count} words in one sentence (limit 25): "${sentence.trim().slice(0, 60)}..."`);
      }
    }
    if (/!/.test(text)) guide('guide-exclamation', where, 'exclamation mark');
    if (/[—―]|\s–\s|--/.test(text)) guide('guide-long-dash', where, 'long dash');
    if (/(?![©®™])\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(text)) {
      guide('guide-emoji', where, `emoji${/\u200d/.test(text) ? ' (compound, with U+200D: also a build error)' : ''}`);
    }
    for (const [word, pattern] of WORDS) if (pattern.test(plain(text, ' '))) guide('guide-word', where, `the word "${word}"`);
  }
  return { errors, warnings, ids, paths };
}

const NOT_TESTED = [
  placeNote(),
  'real token values: dummy numbers, models, dates and names were used, so real lengths may differ',
  'the quote against the real answer; Answer IDs, question classes and translations; the card files; og image text fit',
  'every dummy answer is at one landmark: in a real post with several, {{landmark}} without an id fails (use {{landmarks}})',
  'landmark pages are read from seo/dates.json; whether each still meets the page rule is known only to the live build',
];
function placeNote() {
  return (
    'place names: headline, lead, headings, alt, caption, correction and slug must not name a place from the post\'s real answers ' +
    '(3+ letters, whole words, case and accents ignored; the landmark\'s own name is fine), and headline and lead no place from ANY answer on the map. ' +
    'Give "placeNames" to test some. Client names ARE tested (seo/questions.json) and are masked here'
  );
}

// ------------------------------------------------------------------ command line

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { json: { type: 'boolean', default: false }, draft: { type: 'boolean', default: false }, repo: { type: 'string', default: process.env.LONDON_REPO ?? DEFAULT_REPO } },
  });
  if (positionals.length === 0) throw new Error('usage: node lint-post.mjs [--json] [--draft] [--repo <london folder>] post.json ...');
  if (typeof registerHooks !== 'function') throw new Error(`Node ${process.version} is too old: 22.18 or newer is needed`);
  const repoDir = path.resolve(values.repo);
  if (!existsSync(path.join(repoDir, 'scripts/site/news.mjs'))) throw new Error(`${repoDir} is not the london folder (use --repo)`);
  const repo = await loadRepo(repoDir);
  const results = [];
  for (const file of positionals) {
    let result;
    try {
      result = lintPost(JSON.parse(readFileSync(file, 'utf8')), repo, { draft: values.draft });
    } catch (cause) {
      if (!(cause instanceof SyntaxError)) throw cause;
      result = { errors: [{ severity: 'build-error', rule: 'json', field: 'post', message: `not valid JSON: ${cause.message}` }], warnings: [] };
    }
    results.push({ file, ok: result.errors.length === 0, problems: [...result.errors, ...result.warnings] });
  }
  if (values.json) console.log(JSON.stringify({ results, notTested: NOT_TESTED }, null, 2));
  else {
    for (const { file, ok, problems } of results) {
      const errors = problems.filter((p) => p.severity === 'build-error').length;
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${file}  (${errors} build errors, ${problems.length - errors} guide warnings)`);
      for (const p of problems) console.log(`  ${p.severity.padEnd(13)} [${p.rule}] ${p.field}: ${p.message}`);
    }
    console.log('NOT TESTED (needs the live data):');
    for (const note of NOT_TESTED) console.log(`  - ${note}`);
  }
  process.exitCode = results.every((r) => r.ok) ? 0 : 1;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().catch((cause) => {
    console.error(`lint-post: ${cause.message}`);
    process.exitCode = 2;
  });
}
