// The London map's public build for aimpex.co (london/README "Public build"; docs/map-public-api.md): the page at a
// site's root, reading the API of another origin with no token. Everything runs on this machine: the mock with
// PUBLIC=1 on one port, the page on another (so every API call is cross-origin, CORS included), headless Chrome.
// The public bundle is built here, into a temp folder, because the API origin is baked into it and the mock's port is
// only known now (LONDON_PUBLIC=1 LONDON_API_ORIGIN=http://localhost:<mock port> vite build --outDir <temp>; about 2 s,
// it copies london/public/, 45 MB). london/dist-public/ is not touched; nothing ever goes to aiconnectplaces.com.
// Run: node --test --test-timeout=180000 tests/e2e/london-public.test.js   (needs london/node_modules and Chrome)
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome, chromeFound, SKIP_REASON } from './cdp.js';
import { freePort, startMock } from '../helpers/mock.js';

const LONDON = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'london');
const VITE = path.join(LONDON, 'node_modules', 'vite', 'bin', 'vite.js');
const TIMEOUT = 120000;

/** The seven GETs the public map may send (docs/map-public-api.md §1); /offerings and /places are not among them. */
const PUBLIC_API = [
  /^\/api\/v2\/points$/,
  /^\/api\/v2\/point_categories$/,
  /^\/api\/v2\/districts$/,
  /^\/api\/v2\/questions$/,
  /^\/api\/v2\/llms$/,
  /^\/api\/v2\/responses\?question_id=\d+$/,
  /^\/api\/v2\/analytics_data\/\d+\.json$/,
];

/** The mock's one geo question is asked from point 2, Trafalgar Square (mock/server.js seed). */
const TRAFALGAR = 2;

const ARCHIVE = /\/geo\/london-[0-9a-f]{8}\.pmtiles$/;

async function until(check, message, timeout = 30000) {
  const end = Date.now() + timeout;
  while (!check()) {
    if (Date.now() > end) throw new Error(`${message} after ${timeout}ms`);
    await new Promise((r) => setTimeout(r, 100));
  }
}

function buildPublic(outDir, apiOrigin) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [VITE, 'build', '--outDir', outDir, '--emptyOutDir', '--logLevel', 'error'], {
      cwd: LONDON,
      env: { ...process.env, LONDON_PUBLIC: '1', LONDON_API_ORIGIN: apiOrigin },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let log = '';
    child.stdout.on('data', (d) => { log += d; });
    child.stderr.on('data', (d) => { log += d; });
    child.once('exit', (code) => (code === 0 ? resolve() : reject(new Error(`public build failed (${code}):\n${log}`))));
  });
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.geojson': 'application/geo+json', '.woff2': 'font/woff2', '.pbf': 'application/x-protobuf',
  '.pmtiles': 'application/octet-stream', '.md': 'text/markdown', '.txt': 'text/plain',
};

/**
 * A static server for the built folder at the site's root, as aimpex.co would be: index.html at /, the page's CSP (the
 * public preview's: connect-src 'self' plus the API origin) and HTTP Range (206) for the basemap archive.
 */
async function serveStatic(root, apiOrigin) {
  const port = await freePort();
  const csp = ["default-src 'self'", "script-src 'self'", "style-src 'self'", "img-src 'self' data:",
    `connect-src 'self' ${apiOrigin}`, "frame-ancestors 'none'"].join('; ');
  let ranges = 0;
  const received = []; // {url, headers}: what reached this server, as it arrived
  const server = http.createServer((req, res) => {
    received.push({ url: req.url, headers: req.headers });
    const { pathname } = new URL(req.url, 'http://localhost');
    const file = path.join(root, decodeURIComponent(pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      return res.end('Not found');
    }
    const size = fs.statSync(file).size;
    const headers = { 'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream', 'Accept-Ranges': 'bytes',
      'Content-Security-Policy': csp, 'Referrer-Policy': 'no-referrer', 'Cache-Control': 'no-cache' };
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (range) {
      const start = range[1] === '' ? size - Number(range[2]) : Number(range[1]);
      const end = range[1] === '' || range[2] === '' ? size - 1 : Math.min(Number(range[2]), size - 1);
      if (start > end || start >= size) {
        res.writeHead(416, { 'Content-Range': `bytes */${size}` });
        return res.end();
      }
      if (ARCHIVE.test(pathname)) ranges += 1;
      res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': end - start + 1 });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { ...headers, 'Content-Length': size });
    if (req.method === 'HEAD') return res.end();
    return fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    base: `http://localhost:${port}`, ranges: () => ranges, received,
    close: () => new Promise((r) => server.close(r)),
  };
}

/**
 * Every request of the page and of its workers (MapLibre fetches the label GeoJSON from a dedicated worker, which
 * reports on its own target, so cdp.js's page.requests never sees it), with the headers Chrome really sent:
 * requestWillBeSent leaves out what the network stack adds later, Cookie among them, which comes only in
 * requestWillBeSentExtraInfo. Call before the first goto.
 */
async function recordNetwork(browser, page) {
  const sessions = new Set([page.sessionId]);
  const byId = new Map(); // requestId → {url, method, headers, worker}
  const entry = (id) => byId.get(id) ?? byId.set(id, { url: '', method: '', headers: {}, worker: false }).get(id);
  const listener = (msg) => {
    if (!sessions.has(msg.sessionId)) return;
    const p = msg.params;
    if (msg.method === 'Target.attachedToTarget') {
      // Paused until its Network is on, so not one of its requests goes unseen.
      sessions.add(p.sessionId);
      browser.send('Network.enable', {}, p.sessionId).catch(() => {})
        .then(() => browser.send('Runtime.runIfWaitingForDebugger', {}, p.sessionId)).catch(() => {});
    } else if (msg.method === 'Network.requestWillBeSent') {
      const e = entry(p.requestId);
      Object.assign(e, { url: p.request.url, method: p.request.method, worker: msg.sessionId !== page.sessionId });
      Object.assign(e.headers, p.request.headers);
    } else if (msg.method === 'Network.requestWillBeSentExtraInfo') {
      Object.assign(entry(p.requestId).headers, p.headers);
    }
  };
  browser.listeners.add(listener);
  await page.send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });
  return {
    all: () => [...byId.values()].filter((r) => r.url !== ''),
    stop: () => browser.listeners.delete(listener),
  };
}

/** The header names of a request, lower case. */
const headerNames = (headers) => Object.keys(headers).map((h) => h.toLowerCase());

describe('e2e: London public build (aimpex.co)', { skip: chromeFound() ? false : SKIP_REASON }, () => {
  const s = {};
  before(async () => {
    s.mock = await startMock({ PUBLIC: '1' });
    s.dir = await mkdtemp(path.join(os.tmpdir(), 'london-public-'));
    await buildPublic(s.dir, s.mock.base);
    s.site = await serveStatic(s.dir, s.mock.base);
    s.browser = await launchChrome();
  }, { timeout: TIMEOUT });
  after(async () => {
    await s.browser?.close();
    await s.site?.close();
    await s.mock?.stop();
    if (s.dir) await rm(s.dir, { recursive: true, force: true });
  }, { timeout: 30000 });

  test('loads with no token, shows the landmarks and a landmark\'s answers, and sends nothing private', { timeout: TIMEOUT }, async (t) => {
    const page = await s.browser.newPage({ width: 1280, height: 900 });
    const network = await recordNetwork(s.browser, page);
    t.after(() => { network.stop(); return page.close(); });
    const apiOrigin = s.mock.base;
    s.site.received.length = 0;

    await page.goto(`${s.site.base}/`);
    // The start: the basemap archive read in ranges from the site, the landmarks from the API.
    await until(() => page.requests.some((r) => ARCHIVE.test(r.url)), 'the basemap archive not requested');
    await page.waitFor(() => !document.body.innerText.includes('Loading'), { timeout: 30000, message: 'the start still loading' });
    // The landmarks are on the map: the keyboard list of plaques in view names them.
    await page.waitFor(() => [...document.querySelectorAll('button[aria-label]')].some((b) => /Trafalgar Square/.test(b.getAttribute('aria-label'))),
      { timeout: 30000, message: 'Trafalgar Square on the map' });
    const header = await page.evaluate(() => document.querySelector('header')?.innerText ?? '');
    for (const absent of ['Sign in', 'Sign out', 'AI check', 'Service']) {
      assert.ok(!header.includes(absent), `no "${absent}" in the public header: ${JSON.stringify(header)}`);
    }
    assert.ok(!/seen by/i.test(await page.text()), 'no Seen by');

    // Open the landmark with the geo question: its answers load from the other origin.
    await page.goto(`${s.site.base}/?anchor=${TRAFALGAR}`);
    await page.waitFor(() => /Trafalgar Square/.test(document.body.innerText), { timeout: 30000, message: 'Trafalgar Square drawer' });
    await page.waitFor((origin) => performance.getEntriesByType('resource').some((e) => e.name.startsWith(`${origin}/api/v2/analytics_data/`)),
      { timeout: 30000, message: 'analytics requested' }, apiOrigin);
    // The drawer counts the answers and lists the places they name (The Ned leads on the mock's answers).
    await page.waitFor(() => /\b\d+ answers\b/.test(document.body.innerText) && /Places AI named/.test(document.body.innerText)
      && /The Ned/.test(document.body.innerText), { timeout: 30000, message: 'answers and named places shown' });

    const requests = network.all().filter((r) => /^https?:/.test(r.url));
    assert.ok(requests.some((r) => r.worker), 'the map worker\'s requests are recorded too');
    const api = requests.filter((r) => r.url.startsWith(`${apiOrigin}/`));
    const apiPaths = api.map((r) => r.url.slice(apiOrigin.length));
    for (const p of ['/api/v2/points', '/api/v2/questions', '/api/v2/llms', `/api/v2/responses?question_id=2`]) {
      assert.ok(apiPaths.includes(p), `${p} requested: ${apiPaths.join(', ')}`);
    }
    assert.ok(apiPaths.some((p) => /^\/api\/v2\/analytics_data\/\d+\.json$/.test(p)), 'an analysis requested');
    for (const p of apiPaths) assert.ok(PUBLIC_API.some((re) => re.test(p)), `only the public endpoints: ${p}`);
    assert.ok(!apiPaths.some((p) => /\/(offerings|places)\b/.test(p)), 'never /offerings or /places');
    for (const r of api) assert.equal(r.method, 'GET', r.url);
    // The headers as sent (ExtraInfo included), and as the site's server received them.
    for (const r of [...requests, ...s.site.received]) {
      const names = headerNames(r.headers);
      assert.ok(!names.includes('authorization'), `no Authorization: ${r.url}`);
      assert.ok(!names.includes('cookie'), `no Cookie: ${r.url}`);
    }
    for (const r of requests) {
      assert.ok(r.url.startsWith(`${s.site.base}/`) || r.url.startsWith(`${apiOrigin}/`), `only the two origins: ${r.url}`);
    }

    assert.deepEqual(await page.getCookies(), [], 'no cookie');
    assert.equal(await page.evaluate(() => [localStorage.length, sessionStorage.length].join()), '0,0', 'no storage');
    assert.deepEqual(page.consoleErrors, [], 'no console errors');
    assert.deepEqual(page.logErrors.filter((e) => /Content Security Policy|CORS|Access-Control/i.test(e)), [], 'no CSP or CORS errors');
    assert.ok(s.site.ranges() > 0, 'the archive answered in ranges (206)');

    // LONDON_PUBLIC_SHOT=<file.png>: a picture of the start view once the basemap has drawn, for a person to look at.
    if (process.env.LONDON_PUBLIC_SHOT) {
      await page.goto(`${s.site.base}/`);
      await new Promise((r) => setTimeout(r, 6000));
      const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(process.env.LONDON_PUBLIC_SHOT, Buffer.from(data, 'base64'));
    }

  });

  // The API as aiconnectplaces.com answers today, before it opens: 401 and no CORS header (docs/map-public-api.md). On a
  // phone the open drawer covers the map's banner, so the drawer says `Couldn't load` itself, with its own Retry,
  // instead of skeleton rows that never end; no Sign in, no navigation. Retry once the API answers loads the drawer.
  test('a closed API: the drawer says it could not load, and its Retry loads it once the API answers', { timeout: TIMEOUT }, async (t) => {
    const page = await s.browser.newPage({ width: 390, height: 844, mobile: true });
    t.after(() => page.close());
    const closed = new RegExp(`^${s.mock.base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/api/v2/`);
    await page.route(closed, () => ({ status: 401, body: { error: 'You need to sign in or sign up before continuing.' } }));

    const url = `${s.site.base}/?anchor=${TRAFALGAR}`;
    await page.goto(url);
    await page.waitFor(() => /Couldn't load this landmark's answers\./.test(document.querySelector('aside')?.innerText ?? ''),
      { timeout: 30000, message: 'the drawer says it could not load' });
    const drawer = await page.evaluate(() => ({
      heading: document.querySelector('aside h2')?.innerText,
      buttons: [...document.querySelectorAll('aside button')].map((b) => b.innerText.trim()),
      text: document.querySelector('aside').innerText,
    }));
    assert.equal(drawer.heading, "Couldn't load", 'the heading, as /points failed too');
    assert.ok(drawer.buttons.includes('Retry'), `the drawer's Retry: ${drawer.buttons.join(', ')}`);
    assert.ok(!/Loading answers/.test(drawer.text), `not loading any more: ${drawer.text}`);
    assert.ok(!/Sign in|session/i.test(await page.text()), 'no Sign in and no session state');
    assert.equal(await page.url(), url, 'no navigation');
    assert.deepEqual(await page.getCookies(), [], 'no cookie');

    // The API opens: the drawer's Retry brings the landmark and its answers.
    page.unroute(closed);
    await page.clickText('Retry', { within: 'aside button' });
    await page.waitFor(() => /Trafalgar Square/.test(document.querySelector('aside')?.innerText ?? '')
      && !/Couldn't load/.test(document.querySelector('aside')?.innerText ?? ''),
      { timeout: 30000, message: 'the drawer loaded after Retry' });
    await page.waitFor(() => /Places AI named/.test(document.querySelector('aside')?.innerText ?? '')
      && /The Ned/.test(document.querySelector('aside')?.innerText ?? ''),
      { timeout: 30000, message: 'the named places after Retry' });
  });
});
