// Consumer-driven contract checks for ai-connect-api-v2-contract-2.0.0-202612111640 (line 1 names the file itself, see
// the fixture's "version"). "c:N" is a line of the 2.0.0 text (build 55-69 moved every c:N of the 1.7.1 text to it; the
// fixture's $comment lists what 1.8.1 and 2.0.0 changed). "1.5.0" ... "1.8.1" in front of a ref says when a rule came.
// The contract itself lives in contract-2.0.0.json (derived from the contract text only); this module turns it into
// a request checker (and a reply checker for the POSTs whose reply is given in prose), records what the page
// sends, and reads the contract text for the verbatim samples.
// Shared by consumer.test.js and samples.test.js; not a test file itself.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(HERE, '..', '..');
export const contract = JSON.parse(fs.readFileSync(path.join(HERE, 'contract-2.0.0.json'), 'utf8'));
export const CONTRACT_TEXT = path.join(ROOT, contract.source);
export const contractLines = fs.readFileSync(CONTRACT_TEXT, 'utf8').split('\n');

export const API_PREFIX = contract.auth.bearer.appliesToPrefix; // "/api/v2/"
export const FRONT_PREFIX = contract.constraints.frontendRoot.value; // "/admin/"
export const ALLOWED_PREFIXES = contract.constraints.allowedPrefixes.value;
// Line ranges for messages, from the fixture's anchors (1.3.1 had "lines 147-181" and "lines 191-208" hard-coded).
const ROUTE_LINES = `${contract.routes[0].line}-${contract.routes.at(-1).line}`;
const PARAMS_LINES = (() => {
  let last = contract.tables.samplesHeader.line - 1;
  while (!contractLines[last - 1].trim()) last -= 1;
  return `${contract.tables.paramsHeader.line}-${last}`;
})();

// Generous waits: another workflow may be loading the machine.
export const LONG = 30000;

// Retries a wait-and-read helper (ui.js helpers time out after 10 s) until `timeout`.
export async function patient(fn, timeout = LONG) {
  const end = Date.now() + timeout;
  for (;;) {
    try {
      return await fn();
    } catch (err) {
      if (Date.now() >= end) throw err;
    }
  }
}

// ------------------------------------------------------------------ the contract text

// Verbatim text at a line (string) or a [first, last] range (array of lines), as "quote"/"line" pairs use it.
export function textAt(line) {
  return Array.isArray(line) ? contractLines.slice(line[0] - 1, line[1]) : contractLines[line - 1];
}

// The sample response exactly as written in the contract file (served verbatim by samples.test.js).
export function sampleText(key) {
  const s = contract.samples[key];
  if (!s) throw new Error(`no sample ${key}`);
  return contractLines.slice(s.line[0] - 1, s.line[1]).join('\n');
}

// Every {quote, line} pair in the JSON, with where it sits.
export function quotes(node = contract, where = '') {
  const out = [];
  if (Array.isArray(node)) {
    node.forEach((v, i) => out.push(...quotes(v, `${where}[${i}]`)));
  } else if (node && typeof node === 'object') {
    if (Object.hasOwn(node, 'quote')) out.push({ where: where || '(root)', quote: node.quote, line: node.line });
    for (const [k, v] of Object.entries(node)) {
      if (k === 'quote' || (k === 'body' && where.startsWith('samples.'))) continue;
      out.push(...quotes(v, where ? `${where}.${k}` : k));
    }
  }
  return out;
}

// JSON blocks of the contract text: a line that is just "[" or "{" up to its matching bracket (string-aware).
export function jsonBlocks(lines = contractLines) {
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t !== '[' && t !== '{') continue;
    let depth = 0, inStr = false, esc = false, end = -1;
    outer: for (let j = i; j < lines.length; j++) {
      for (const c of lines[j]) {
        if (inStr) {
          if (esc) esc = false;
          else if (c === '\\') esc = true;
          else if (c === '"') inStr = false;
        } else if (c === '"') inStr = true;
        else if (c === '[' || c === '{') depth++;
        else if (c === ']' || c === '}') {
          depth--;
          if (depth === 0) { end = j; break outer; }
        }
      }
    }
    if (end < 0) throw new Error(`unclosed JSON block at line ${i + 1}`);
    blocks.push({ start: i + 1, end: end + 1, text: lines.slice(i, end + 1).join('\n') });
    i = end;
  }
  return blocks;
}

// ------------------------------------------------------------------ types

const ISO_DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));

export function typeOk(value, type) {
  if (Array.isArray(type)) return type.some((t) => typeOk(value, t));
  switch (type) {
    case 'integer': return Number.isInteger(value);
    case 'string': return typeof value === 'string';
    case 'boolean': return typeof value === 'boolean';
    case 'null': return value === null;
    case 'datetime': return typeof value === 'string' && ISO_DATETIME.test(value) && Number.isFinite(Date.parse(value));
    // 1.6.0: a t.decimal column (points.lat / lng, c:130-131) as Rails writes it in JSON, a string ("51.507923",
    // "-0.12792", c:868-869); a JSON number is not what the samples show.
    case 'decimal': return typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value);
    case 'object': return isPlainObject(value);
    case 'array': return Array.isArray(value);
    default: throw new Error(`unknown type ${type}`);
  }
}

// Problems of one record against {fields, optional, types, values}: keys in the sample's order, every value of its
// type, and a string where the text lists the values a key may take (1.5.1: GET /responses' category, c:780-785) one
// of them (its null stays its column's business, in `types`). 1.8.1: a key in `optional` may be absent (a question's
// "dayphase", c:899: "если присутствует dayphase"); when it is there it sits in its place among the others.
export function recordProblems(record, spec) {
  if (!isPlainObject(record)) return [`not an object: ${JSON.stringify(record)}`];
  const problems = [];
  const keys = Object.keys(record);
  const expected = spec.fields.filter((k) => !(spec.optional || []).includes(k) || Object.hasOwn(record, k));
  if (JSON.stringify(keys) !== JSON.stringify(expected)) problems.push(`keys ${JSON.stringify(keys)} != ${JSON.stringify(expected)}`);
  for (const [name, type] of Object.entries(spec.types)) {
    if (Object.hasOwn(record, name) && !typeOk(record[name], type)) problems.push(`${name}=${JSON.stringify(record[name])} is not ${JSON.stringify(type)}`);
  }
  for (const [name, allowed] of Object.entries(spec.values || {})) {
    const v = record[name];
    if (typeof v === 'string' && !allowed.includes(v)) problems.push(`${name}=${JSON.stringify(v)} is not one of ${JSON.stringify(allowed)}`);
  }
  return problems;
}

// Records under a nested path of a sample: "mentions[]", "mentions[].recognized", "tags[]", "response". A null reached
// by a plain key (summaries' "response" is ["object", "null"]) has nothing under it; its own type is checked by
// recordProblems. So has a plain key that is absent (1.8.1: a question's optional "dayphase"); whether it may be absent
// is recordProblems' business too (its key list). A null element of an array ("tags": [null]) is kept, so it is
// reported as not an object.
export function nestedRecords(record, where) {
  let items = [record];
  let many = false;
  for (const part of where.split('.')) {
    many = part.endsWith('[]');
    const key = many ? part.slice(0, -2) : part;
    items = items.flatMap((x) => (x === null ? [] : many ? (Array.isArray(x[key]) ? x[key] : []) : [x[key]]));
  }
  return many ? items : items.filter((x) => x !== null && x !== undefined);
}

// The spec a record is checked against: the first of spec.variants whose "when" key the record has, else spec itself.
// 1.6.0: GET /questions' geo rows (c:850-896; c:898 "если присутствует point - тип запроса был \"гео\""), which have
// point_id and point and no created_at / updated_at, where the plain rows (c:789-849) have neither key.
export const specFor = (record, spec) => (isPlainObject(record) && (spec.variants || []).find((v) => Object.hasOwn(record, v.when))) || spec;

// Problems of a whole reply against a sample's "shape" ({type: "array", items} or an object spec), nested records
// included (1.5.0: questions' tags[], summaries' response; 1.6.0: points' district, place and point_category, a geo
// question's point and the analytics question's).
export function shapeProblems(value, shape) {
  const base = shape.type === 'array' ? shape.items : shape;
  if (shape.type === 'array' && !Array.isArray(value)) return [`not an array: ${JSON.stringify(value)?.slice(0, 80)}`];
  const records = shape.type === 'array' ? value : [value];
  const problems = [];
  records.forEach((rec, i) => {
    const spec = specFor(rec, base);
    problems.push(...recordProblems(rec, spec).map((p) => `[${i}] ${p}`));
    if (!isPlainObject(rec)) return;
    for (const [where, sub] of Object.entries(spec.nested || {})) {
      nestedRecords(rec, where).forEach((item, j) => problems.push(...recordProblems(item, sub).map((p) => `[${i}] ${where}[${j}] ${p}`)));
    }
  });
  return problems;
}

// ------------------------------------------------------------------ replies given in prose (1.5.0)

// The prose reply of a POST route (c:360, c:364, c:368, c:373, c:377): a route object or its action. null = none in the text.
const replySpec = (route) => contract.replies[typeof route === 'string' ? route : route?.reply] ?? null;

// Problems of such a reply: not an object, a key the prose names missing, a value not of its type. The prose is a
// Ruby-style list, not a JSON sample, so the key order is not checked; keys beyond it are replyBeyond's, not problems.
export function replyProblems(route, reply) {
  const spec = replySpec(route);
  if (!spec) return [];
  if (!isPlainObject(reply)) return [`reply is not a JSON object: ${JSON.stringify(reply)}`];
  const problems = [];
  for (const name of spec.fields) {
    if (!Object.hasOwn(reply, name)) problems.push(`${name} is missing (line ${spec.line}: "${spec.quote.trim()}")`);
    else if (!typeOk(reply[name], spec.types[name])) problems.push(`${name}=${JSON.stringify(reply[name])} is not ${JSON.stringify(spec.types[name])} (line ${spec.line})`);
  }
  return problems;
}

// Keys of such a reply beyond the ones the prose names: reported apart, not failed (whether the backend sends the
// whole record is open, see contract.replies.$comment).
export function replyBeyond(route, reply) {
  const spec = replySpec(route);
  return spec && isPlainObject(reply) ? Object.keys(reply).filter((k) => !spec.fields.includes(k)) : [];
}

// ------------------------------------------------------------------ routes

// Rails route pattern -> RegExp: "(.:format)" is an optional ".ext" suffix, ":name" one segment without "/" or ".".
export function compileRoute(pattern) {
  const FORMAT = '(.:format)';
  const hasFormat = pattern.endsWith(FORMAT);
  const body = hasFormat ? pattern.slice(0, -FORMAT.length) : pattern;
  const names = [];
  const src = body.split('/').map((seg) => {
    if (seg.startsWith(':')) {
      names.push(seg.slice(1));
      return '([^/.]+)';
    }
    return seg.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('/');
  return { re: new RegExp(`^${src}${hasFormat ? '(?:\\.([^/.]+))?' : ''}$`), names, hasFormat };
}

export const ROUTES = contract.routes.map((r) => ({ ...r, compiled: compileRoute(r.path) }));
export const routeKey = (r) => `${r.method} ${r.action}`;

// A route's documented query params: the params section (only analytics_data has them there), or null.
export const querySpec = (route) => (route.query ? contract.params[route.query] : null);
// Query params the text shows only in a sample label but a dated backend answer made documented, or null. 11 Nov 2026:
// suggested_offerings' ?place_id (c:902), required, strictly (backend question 85; contract.confirmedQuery).
export const confirmedSpec = (route) => contract.confirmedQuery[route.action] ?? null;
// Query params the text shows for a route only in a sample label, prose or an example (1.5.0: c:377, c:720, c:1036,
// c:1078; 2.0.0: GET /facts' ?place_id in the pagination example, c:320), or null. Not documented: owner question 75
// (see contract.sampleOnly.$comment).
export const sampleOnlySpec = (route) => contract.sampleOnly[route.action] ?? null;
// 1.9.0, kept by 2.0.0 (c:295-320): the optional page / per_page of the index routes the pagination section lists, or
// null for any other route.
export const paginationSpec = (route) => (contract.pagination.routes.some((r) => r.action === route.action) ? contract.pagination : null);

// First route in contract order with this method whose path matches (Rails order: /offerings/new before /:id).
export function matchRoute(method, pathname) {
  const samePath = [];
  for (const route of ROUTES) {
    const m = route.compiled.re.exec(pathname);
    if (!m) continue;
    if (route.method !== method) {
      samePath.push(route.method);
      continue;
    }
    const params = Object.fromEntries(route.compiled.names.map((n, i) => [n, m[i + 1]]));
    const format = route.compiled.hasFormat ? m[route.compiled.names.length + 1] : undefined;
    return { route, params, format };
  }
  return { route: null, samePath: [...new Set(samePath)] };
}

// ------------------------------------------------------------------ the request checker

const INTEGER = /^\d+$/; // an integer as it appears in a path or a query string
const LOCAL_URL = /^(data|about|blob|chrome|chrome-extension|devtools):/i;
// Rails' CSRF field: the old spec (docs/tz-air-admin-mvp.md:73) adds it to the contract's sign-out form.
const SIGN_OUT_EXTRA_FIELDS = ['authenticity_token'];

export function header(headers, name) {
  const key = Object.keys(headers || {}).find((k) => k.toLowerCase() === name.toLowerCase());
  return key === undefined ? null : headers[key];
}

const safeUrl = (s) => { try { return new URL(s); } catch { return null; } };

// Chrome announces a redirect hop with Network.requestWillBeSent even when fetch(redirect: 'manual') aborts it
// before anything is sent: the hop then ends in loadingFailed {canceled: true, net::ERR_ABORTED} without a response.
// Seen with a real 302 from a local server that never received the hop (consumer.test.js, journey C, checks it).
export const isUnsentRedirectHop = (e) => !!e.redirectedFrom && !!e.failed?.canceled && !e.responded;

// A recorded request: {url, method, headers, postData, type, origins: [app origins], token: JWT of the sign-in
// link (null = none was given, undefined = do not compare)}. Returns {kind, route, params, problems, undocumented,
// sampleOnly, missingShown}: kind is api | front | signout | local | unsent | outside; problems are {rule, msg} with
// rule one of prefix | route | query | id | body | auth | signout. A documented query param (the params section's, one
// in contract.confirmedQuery: GET suggested_offerings' ?place_id since 11 Nov 2026, or since 2.0.0 the pagination
// section's page / per_page on the routes it lists) that is required and left out, repeated or not an integer is a
// "query" problem. Reported apart from the hard rules: undocumented lists query
// params the contract does not name anywhere for that route; sampleOnly the ones it shows only in a sample URL or prose
// (owner question 75); missingShown those sample-only params the request leaves out (not the ones marked
// "illustration", 2.0.0: GET /facts' place_id, shown only by the pagination example c:320).
export function checkRequest(e) {
  const out = { kind: null, route: null, params: null, problems: [], undocumented: [], sampleOnly: [], missingShown: [] };
  const problem = (rule, msg) => out.problems.push({ rule, msg });
  if (LOCAL_URL.test(e.url)) { out.kind = 'local'; return out; }
  if (isUnsentRedirectHop(e)) { out.kind = 'unsent'; return out; }
  const u = safeUrl(e.url);
  if (!u) { out.kind = 'outside'; problem('prefix', `unparseable URL ${e.url}`); return out; }
  if (!(e.origins || []).includes(u.origin)) {
    out.kind = 'outside';
    problem('prefix', `request to another origin ${u.origin} (allowed: ${ALLOWED_PREFIXES.join(', ')} on the app origin; contract line 15)`);
    return out;
  }
  const p = u.pathname;
  if (p.startsWith(API_PREFIX)) {
    out.kind = 'api';
    checkApi(e, u, out, problem);
    return out;
  }
  if (p.startsWith(FRONT_PREFIX)) { out.kind = 'front'; return out; }
  const so = contract.auth.signOut;
  if (p === so.action && e.method === so.method.toUpperCase() && e.type === 'Document' && !u.search) {
    out.kind = 'signout';
    checkSignOut(e, problem);
    return out;
  }
  out.kind = 'outside';
  problem('prefix', `${p} is outside ${ALLOWED_PREFIXES.join(' and ')} (contract line 15) and is not the native sign-out form (lines 30-34)`);
  return out;
}

function checkApi(e, u, out, problem) {
  const m = matchRoute(e.method, u.pathname);
  if (!m.route) {
    problem('route', m.samePath.length
      ? `no ${e.method} route for ${u.pathname}; the contract has ${m.samePath.join('/')} there (lines ${ROUTE_LINES})`
      : `no contract route for ${e.method} ${u.pathname} (lines ${ROUTE_LINES})`);
  } else {
    out.route = m.route;
    out.params = m.params;
    if (m.format !== undefined && !contract.formats.value.includes(m.format)) {
      problem('route', `format ".${m.format}" in ${u.pathname}; routes declare {:format=>:json} (line ${m.route.line})`);
    }
    for (const [name, value] of Object.entries(m.params)) {
      if (contract.pathParams[name]?.type === 'integer' && !INTEGER.test(value)) {
        problem('id', `:${name} = "${decodeURIComponent(value)}" in ${u.pathname} is not an integer id (${m.route.action}, line ${m.route.line})`);
      }
    }
    checkQuery(m.route, u, out, problem);
    checkBody(e, m.route, problem);
  }
  checkAuth(e, problem);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const longDate = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const linesOf = (f) => `line${f.shownBy.length > 1 ? 's' : ''} ${f.shownBy.map((s) => s.line).join(', ')}`;
// Where a documented query param comes from, for messages: its params line, or (confirmedQuery) the line that shows it
// and the answer that made it documented, or (1.6.0, "documentedBy") the line of the text that does.
const sourceOf = (f) => {
  if (f.confirmedBy) return `shown on ${linesOf(f)}; ${f.required ? 'required' : 'documented'} by the answer to backend question ${f.confirmedBy.question}, ${longDate(f.confirmedBy.date)}`;
  if (f.documentedBy) return `shown on ${linesOf(f)}; documented by line ${f.documentedBy.line}`;
  return `line ${f.line}`;
};

function checkQuery(route, u, out, problem) {
  // Documented: the params section's (analytics_data), the confirmed ones (11 Nov 2026: suggested_offerings'
  // place_id) and (2.0.0, c:305-307) the pagination section's page and per_page on the eight routes it lists (c:297-304),
  // never required. Either way a required one must be there, once, and an integer one must be one.
  const documented = { ...querySpec(route)?.fields, ...confirmedSpec(route)?.fields, ...paginationSpec(route)?.fields };
  for (const [name, f] of Object.entries(documented)) {
    const values = u.searchParams.getAll(name);
    if (f.required && values.length === 0) problem('query', `${route.action}: required query param ${name} is missing (${sourceOf(f)})`);
    if (values.length > 1) problem('query', `${route.action}: ${name} is given ${values.length} times`);
    for (const v of values) {
      if (f.type === 'integer' && !INTEGER.test(v)) problem('query', `${route.action}: ${name}=${JSON.stringify(v)} is not an integer (${sourceOf(f)})`);
    }
  }
  // 1.6.0, GET /responses (c:722: "один из параметров question_id ИЛИ offering_id передавать обязательно"):
  // exactly one of the fields per request. None breaks the text's rule; both together is a judgement call of build
  // 55-41 (the text asks for one of them, and the page never sends both).
  const oneOf = confirmedSpec(route)?.oneOf;
  if (oneOf) {
    const given = oneOf.fields.filter((name) => u.searchParams.has(name));
    if (given.length === 0) problem('query', `${route.action}: one of ${oneOf.fields.join(' or ')} is required (line ${oneOf.line})`);
    if (given.length > 1) problem('query', `${route.action}: ${given.join(' and ')} are given together; the text asks for one of them (line ${oneOf.line})`);
  }
  // 1.5.0: params shown only with a sample (never required, never documented): reported, and a value that is sent
  // must still be what the sample shows, one integer.
  const shown = sampleOnlySpec(route);
  if (shown) {
    for (const [name, f] of Object.entries(shown.fields)) {
      const values = u.searchParams.getAll(name);
      if (values.length === 0) {
        // 2.0.0: a field shown only by an illustration (GET /facts' place_id in the pagination example, c:320; lead's
        // decision: not a sample address, so owner's decision 75 does not ask for it) is not "left out".
        if (!f.illustration) out.missingShown.push(name);
        continue;
      }
      out.sampleOnly.push(name);
      if (values.length > 1) problem('query', `${route.action}: ${name} is given ${values.length} times`);
      for (const v of values) {
        if (f.type === 'integer' && !INTEGER.test(v)) problem('query', `${route.action}: ${name}=${JSON.stringify(v)} is not an integer (shown as one on ${linesOf(f)})`);
      }
    }
  }
  for (const k of new Set(u.searchParams.keys())) {
    if (!Object.hasOwn(documented, k) && !(shown && Object.hasOwn(shown.fields, k))) out.undocumented.push(k);
  }
}

function checkBody(e, route, problem) {
  const hasBody = e.postData != null && e.postData !== '';
  if (!route.body) {
    if (hasBody) problem('body', `${route.method} ${route.action} takes no body, got ${e.postData}`);
    return;
  }
  const spec = updateSpec(route, contract.params[route.body]);
  if (!hasBody) {
    const shape = spec.root === null ? `{${Object.keys(spec.fields).map((k) => `"${k}"`).join(', ')}} (flat)` : `{"${spec.root}": {...}}`;
    problem('body', `${route.method} ${route.action} needs a ${shape} body (lines ${PARAMS_LINES}), sent none`);
    return;
  }
  const type = header(e.headers, 'content-type') || '';
  if (!/^application\/json\b/i.test(type)) problem('body', `body is sent as "${type}", not application/json`);
  let body;
  try { body = JSON.parse(e.postData); } catch {
    problem('body', `body is not JSON: ${e.postData}`);
    return;
  }
  for (const msg of bodyProblems(body, spec)) problem('body', `${route.method} ${route.action}: ${msg}`);
  for (const msg of ownerBodyProblems(body, route)) problem('body', `${route.method} ${route.action}: ${msg}`);
}

// Updates that may leave out params the text marks "*обязательно", by a dated answer of the backend outside the text
// (relayed by the owner). 11 Nov 2026, evening, backend question 97: "PATCH /places/:id принимает title,
// category_id, notes, website_url; можно передать только website_url" (docs/backend-questions-1.5.0.md), so a
// place update may leave out :title and :category_id (c:346-347). The text alone keeps both required (as for
// questions#update: "update needs both too"); everything else about the body (types, keys) is still checked.
// 1.8.1: :language_id, *обязательно (c:355) is in the block create and update share; the backend's answer 141 (5 Dec
// 2026): a question's language and time of day are not changed after it is added, "PATCH по-прежнему шлёт только text
// и offering_id" (docs/backend-questions-1.5.0.md), so a question update may leave out :language_id.
// 2.0.0 keeps the shared block (c:351-356); this exemption stands on answer 141 alone and is listed as such in
// tests/README.md (2.0.0): to be revisited if the backend reads c:355 as required on PUT/PATCH too.
export const partialUpdates = {
  'places#update': { optional: ['title', 'category_id'], confirmedBy: { question: 97, date: '2026-11-11' } },
  'questions#update': { optional: ['language_id'], confirmedBy: { question: 141, date: '2026-12-05' } },
};
function updateSpec(route, spec) {
  const partial = partialUpdates[route.action];
  if (!partial) return spec;
  const fields = Object.fromEntries(Object.entries(spec.fields).map(([name, f]) => [name, partial.optional.includes(name) ? { ...f, required: false } : f]));
  return { ...spec, fields };
}

// The place's website (owner's decision 82, 11 Nov 2026; c:349): the scheme is required, the form puts "https://" in
// front of an address typed without one (owner's decision of 11 Nov 2026, evening, on the backend's answer 97:
// "https:// нужен"); no Remove, so never blank.
const WEBSITE = /^https?:\/\/\S+$/i;

// Owner's decisions of 29 Oct 2026 (README "Source of truth"), on top of the contract's `question` params (1.5.0
// c:351-354, where :active is optional): a create sends active: true (the nightly automation asks the question from
// tonight); an update never sends active (there is no way to switch a question on or off in the frontend). 1.8.1
// (c:355-356; owner's decision of 4 Dec 2026, build 55-52, and the backend's answer 141 of 5 Dec 2026): an update
// never sends language_id or dayphase_id either (both are set once, on create; :language_id is required there by the
// text itself).
// Owner's decision of 11 Nov 2026, evening (decision 82 per the backend's answer 97), on top of the `place` params
// (c:345-349): an update sends only website_url (never the title, the category or notes), and a website_url sent by a
// create or an update is an http(s) address.
export function ownerBodyProblems(body, route) {
  if (route.action === 'places#create' || route.action === 'places#update') return ownerPlaceProblems(body, route);
  const obj = isPlainObject(body) ? body.question : null;
  if (!isPlainObject(obj)) return [];
  if (route.action === 'questions#create' && obj.active !== true) {
    return [`question.active must be true on create (owner's decision of 29 Oct 2026), got ${Object.hasOwn(obj, 'active') ? JSON.stringify(obj.active) : 'none'}`];
  }
  if (route.action === 'questions#update' && Object.hasOwn(obj, 'active')) {
    return [`question.active is never sent on update (owner's decision of 29 Oct 2026), got ${JSON.stringify(obj.active)}`];
  }
  if (route.action === 'questions#update') {
    const once = ['language_id', 'dayphase_id'].filter((k) => Object.hasOwn(obj, k));
    if (once.length) return [`question.${once.join(' and question.')} never sent on update (set once, on create: owner's decision of 4 Dec 2026 and the backend's answer 141, 5 Dec 2026), got ${JSON.stringify(pick(obj, once))}`];
  }
  return [];
}

function ownerPlaceProblems(body, route) {
  const obj = isPlainObject(body) ? body.place : null;
  if (!isPlainObject(obj)) return [];
  const problems = [];
  const keys = Object.keys(obj);
  if (route.action === 'places#update' && (keys.length !== 1 || keys[0] !== 'website_url')) {
    problems.push(`a place update sends only website_url (owner's decision of 11 Nov 2026, evening, on the backend's answer 97), got ${JSON.stringify(keys)}`);
  }
  if (Object.hasOwn(obj, 'website_url') && !(typeof obj.website_url === 'string' && WEBSITE.test(obj.website_url))) {
    problems.push(`place.website_url is an http(s) address, scheme included, never blank (owner's decision 82 and of 11 Nov 2026, evening, on the backend's answer 97), got ${JSON.stringify(obj.website_url)}`);
  }
  return problems;
}

// Problems of a create/update body against a params spec ({root, fields}). 1.5.0: root null = a params block headed by
// a route (c:358-376), flat: its fields are the body's own keys (the backend's answer to question 87, 11 Nov 2026,
// recorded in the fixture's `flat`), so every message about such a body names that source. 1.7.0: the block headed
// "PATCH /api/v2/fact_checkings/:id" (c:379-381; POST in 1.7.0) is the body of PATCH / PUT /fact_checkings/:id (c:232-233; the table
// has no POST there), flat too (judgement call 55-44, named in its `flat`); "facts:" (c:336-339) is wrapped in "fact"
// (judgement call 55-44, the fixture's params.facts.rootComment).
export function bodyProblems(body, spec) {
  if (!isPlainObject(body)) return [`body is not a JSON object: ${JSON.stringify(body)}`];
  const flat = spec.root === null;
  const where = flat ? 'body' : spec.root;
  const note = flat ? `; flat: ${spec.flat}` : '';
  const problems = [];
  if (!flat) {
    const extraTop = Object.keys(body).filter((k) => k !== spec.root);
    if (extraTop.length) problems.push(`top-level keys ${JSON.stringify(extraTop)} besides "${spec.root}"`);
  }
  const obj = flat ? body : body[spec.root];
  if (!isPlainObject(obj)) return [...problems, `"${spec.root}" is missing or not an object`];
  for (const [name, f] of Object.entries(spec.fields)) {
    if (!Object.hasOwn(obj, name)) {
      if (f.required) problems.push(`${where}.${name} is required (line ${f.line}: "${f.quote.trim()}"${note})`);
      continue;
    }
    const v = obj[name];
    // A field without a column (1.5.0: place.website_url, message) names its sample line or its params line instead.
    const from = f.column ? `column: ${f.column.quote.trim()}` : f.typeFrom ? `no column; the sample, line ${f.typeFrom.line}` : `no column; line ${f.line}`;
    if (!typeOk(v, f.type)) problems.push(`${where}.${name} must be ${JSON.stringify(f.type)}, got ${JSON.stringify(v)} (${from}${note})`);
    if (f.nonBlank && typeof v === 'string' && v.trim() === '') problems.push(`${where}.${name} is blank (line ${f.line}${note})`);
    if (f.const !== undefined && v !== f.const) problems.push(`${where}.${name} must be ${JSON.stringify(f.const)}, got ${JSON.stringify(v)} (line ${f.line}${note})`);
    // 1.7.0 (c:380): a field whose line names the values it takes ("'approved' или 'rejected'") must be one of them.
    if (f.values && !f.values.includes(v)) problems.push(`${where}.${name} must be one of ${JSON.stringify(f.values)}, got ${JSON.stringify(v)} (line ${f.line}${note})`);
  }
  const extra = Object.keys(obj).filter((k) => !Object.hasOwn(spec.fields, k));
  if (extra.length) problems.push(`${where} has keys the contract does not list: ${JSON.stringify(extra)}${note}`);
  return problems;
}

function checkAuth(e, problem) {
  const auth = header(e.headers, contract.auth.bearer.header);
  if (e.token === null) problem('auth', 'API request although the sign-in link gave no usable JWT');
  if (!auth) return problem('auth', `no ${contract.auth.bearer.header} header (lines 24-25: "Authorization: Bearer <JWT>")`);
  if (!/^Bearer [\w-]+\.[\w-]+\.[\w-]+$/.test(auth)) return problem('auth', `${contract.auth.bearer.header} is not "Bearer <JWT>": ${mask(auth)}`);
  if (e.token && auth !== `Bearer ${e.token}`) problem('auth', 'the Bearer token is not the JWT from the sign-in link (line 21: store it and use it for every request)');
}

function checkSignOut(e, problem) {
  const so = contract.auth.signOut;
  const type = header(e.headers, 'content-type') || '';
  if (!/^application\/x-www-form-urlencoded\b/i.test(type)) problem('signout', `sign-out is not a native urlencoded form post (Content-Type "${type}")`);
  const form = new URLSearchParams(e.postData || '');
  for (const input of so.inputs) {
    if (form.get(input.name) !== input.value) problem('signout', `${input.name}=${JSON.stringify(form.get(input.name))}, the contract form sends ${input.name}=${input.value} (lines 30-34)`);
  }
  const allowed = new Set([...so.inputs.map((i) => i.name), ...SIGN_OUT_EXTRA_FIELDS]);
  const extra = [...new Set(form.keys())].filter((k) => !allowed.has(k));
  if (extra.length) problem('signout', `sign-out form sends fields the contract form does not have: ${extra.join(', ')}`);
}

const mask = (s) => String(s).replace(/[\w-]{20,}/g, (m) => `${m.slice(0, 6)}…`);

// One line for failure messages: [journey · step] METHOD /path?query body=...
export function describeRequest(e) {
  const u = safeUrl(e.url);
  const where = (u && !LOCAL_URL.test(e.url) ? `${u.origin === (e.origins || [])[0] ? '' : u.origin}${u.pathname}${u.search}` : e.url)
    .replace(/([?&]token=)[^&]*/g, '$1<JWT>');
  const body = e.postData ? ` body=${e.postData.length > 300 ? `${e.postData.slice(0, 300)}…` : e.postData}` : '';
  return `[${e.journey || '?'}${e.step ? ` · ${e.step}` : ''}] ${e.method} ${where}${body}`;
}

// ------------------------------------------------------------------ recording what the page sends

// One clock for every recorder: `sentAt` / `respondedAt` order the sends and the answers (the browser reports them in
// the order they happen), so a test can tell that a reply (and its `status`) had come before another request was sent.
// `sentMs`: the wall clock when the send was reported (build 55-37 P7: how far apart two background checks are).
let tick = 0;

// Records every request of `page` (Network.requestWillBeSent, request bodies included) into `sink`, tagged with
// tag.journey / tag.step / tag.token / tag.origins as they are at send time, plus how it ended (responded /
// failed) and when (sentAt, respondedAt, with the reply's status). Uses the page's CDP session as is, so
// tests/e2e/cdp.js needs no change. Returns a stop function.
export function recordRequests(page, sink, tag) {
  const latest = new Map(); // requestId -> its last hop (redirects reuse the requestId)
  const listener = (msg) => {
    if (msg.sessionId !== page.sessionId) return;
    if (msg.method === 'Network.responseReceived') {
      const hop = latest.get(msg.params.requestId);
      if (hop && !hop.responded) Object.assign(hop, { responded: true, respondedAt: ++tick, status: msg.params.response?.status ?? null });
      return;
    }
    if (msg.method === 'Network.loadingFailed') {
      const hop = latest.get(msg.params.requestId);
      if (hop) hop.failed = { canceled: !!msg.params.canceled, errorText: msg.params.errorText || null };
      return;
    }
    if (msg.method !== 'Network.requestWillBeSent') return;
    const { request: r, type, redirectResponse, requestId } = msg.params;
    const entry = {
      journey: tag.journey, step: tag.step, token: tag.token, origins: [...tag.origins],
      url: r.url, method: r.method, headers: r.headers || {}, type: type || null,
      postData: r.postData ?? fromEntries(r.postDataEntries), hasPostData: !!r.hasPostData,
      redirectedFrom: redirectResponse ? redirectResponse.url : null, requestId, responded: false, failed: null,
      sentAt: ++tick, sentMs: Date.now(), respondedAt: null, status: null,
    };
    latest.set(requestId, entry);
    // Chrome leaves postData out for long bodies; fetch it then.
    if (entry.hasPostData && entry.postData == null) {
      entry.pending = page.send('Network.getRequestPostData', { requestId })
        .then((x) => { entry.postData = x.postData; }, () => { entry.postData = '<body not available>'; });
    }
    sink.push(entry);
  };
  page.browser.listeners.add(listener);
  return () => page.browser.listeners.delete(listener);
}

function fromEntries(entries) {
  if (!Array.isArray(entries) || entries.length === 0) return null;
  return Buffer.concat(entries.map((x) => Buffer.from(x.bytes || '', 'base64'))).toString('utf8');
}

export async function settleBodies(sink) {
  await Promise.all(sink.map((e) => e.pending).filter(Boolean));
}

// ------------------------------------------------------------------ a backend that redirects

// Forwards everything to `target` (the mock); after redirectApiTo(location) every /api/v2 request gets a real
// 302 with that Location instead (what Devise does with an unknown session). `received` is what really arrived
// ("METHOD /path"), the server-side truth next to the browser's own report. Local only.
export async function startRedirectProxy(target) {
  const upstream = new URL(target);
  let location = null;
  const received = [];
  const server = http.createServer((req, res) => {
    received.push(`${req.method} ${req.url.split('?')[0]}`);
    if (location && req.url.startsWith(API_PREFIX)) {
      res.writeHead(302, { Location: location, 'Cache-Control': 'no-store' });
      return res.end();
    }
    const up = http.request({ hostname: upstream.hostname, port: upstream.port, path: req.url, method: req.method, headers: req.headers }, (r) => {
      res.writeHead(r.statusCode, r.headers);
      r.pipe(res);
    });
    up.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(up);
  });
  await new Promise((resolve) => server.listen(0, resolve));
  return {
    base: `http://localhost:${server.address().port}`,
    received,
    redirectApiTo(value) { location = value; },
    async close() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(() => resolve()));
    },
  };
}
