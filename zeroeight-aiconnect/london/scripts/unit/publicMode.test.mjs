// Unit tests, the public build for aimpex.co (config PUBLIC_MODE, docs/map-public-api.md): its config values, and that
// its API client never reads the cookie, sends no Authorization and treats 401 and a redirect as ordinary http errors,
// so the session never ends; the signed-in build beside it, unchanged. src/config.ts is read once per process, so each
// build runs scripts/unit/publicProbe.mjs in its own child Node.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const REGISTER = fileURLToPath(new URL('./register.mjs', import.meta.url));
const PROBE = fileURLToPath(new URL('./publicProbe.mjs', import.meta.url));

function probe(env) {
  const base = { ...process.env };
  delete base.LONDON_PUBLIC;
  delete base.LONDON_API_ORIGIN;
  const run = spawnSync(process.execPath, ['--import', REGISTER, PROBE], { env: { ...base, ...env }, encoding: 'utf8' });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout.trim().split('\n').at(-1));
}

const ACCEPT_ONLY = { Accept: 'application/json' };
const FETCH_INIT = { credentials: 'omit', cache: 'no-store', redirect: 'manual' };

test('public config: the API of aiconnectplaces.com by default, the site root, no service panel', () => {
  const { config } = probe({ LONDON_PUBLIC: '1' });
  assert.deepEqual(config, {
    PUBLIC_MODE: true,
    API_BASE: 'https://aiconnectplaces.com/api/v2',
    BASE: '/',
    SERVICE_PANEL_ENABLED: false,
  });
});

test('public config: LONDON_API_ORIGIN moves the API', () => {
  const { config } = probe({ LONDON_PUBLIC: '1', LONDON_API_ORIGIN: 'http://localhost:4321' });
  assert.equal(config.API_BASE, 'http://localhost:4321/api/v2');
});

test('public client: no cookie read or written, only Accept, the fetch options kept', () => {
  const run = probe({ LONDON_PUBLIC: '1', LONDON_API_ORIGIN: 'http://api.test' });
  assert.deepEqual(run.cookie, { reads: 0, writes: 0 });
  assert.deepEqual(run.calls.map((call) => call.url), [
    'http://api.test/api/v2/points',
    'http://api.test/api/v2/questions',
    'http://api.test/api/v2/llms',
  ]);
  for (const call of run.calls) {
    assert.deepEqual(call.headers, ACCEPT_ONLY);
    assert.deepEqual({ credentials: call.credentials, cache: call.cache, redirect: call.redirect }, FETCH_INIT);
  }
});

test('public client: 401 and a redirect are http errors, and the session never ends', () => {
  const { results, sessionAtEnd } = probe({ LONDON_PUBLIC: '1' });
  assert.deepEqual(results['/points'], { ok: [{ id: 1 }], session: 'signedIn' });
  assert.deepEqual(results['/questions'], { kind: 'http', status: 401, session: 'signedIn' });
  assert.deepEqual(results['/llms'], { kind: 'http', status: 302, session: 'signedIn' });
  assert.equal(sessionAtEnd, 'signedIn', 'markSessionExpired does nothing in the public build');
});

test('signed-in build unchanged: same-origin API, the Bearer token from the cookie, 401 ends the session', () => {
  const run = probe({});
  assert.deepEqual(run.config, {
    PUBLIC_MODE: false,
    API_BASE: '/api/v2',
    BASE: '/admin/london/',
    SERVICE_PANEL_ENABLED: true,
  });
  assert.ok(run.readsAtStart > 0, 'the session reads the cookie at start');
  assert.equal(run.cookie.writes, 0);
  assert.equal(run.calls[0].url, '/api/v2/points');
  assert.deepEqual(run.calls[0].headers, { Authorization: 'Bearer probe-token', Accept: 'application/json' });
  assert.deepEqual(run.results['/points'], { ok: [{ id: 1 }], session: 'signedIn' });
  assert.deepEqual(run.results['/questions'], { kind: 'auth', status: 401, session: 'expired' });
  // The cookie is still there (London never clears it on a 401, O-6), so /llms is sent; its redirect is auth too.
  assert.equal(run.results['/llms'].kind, 'auth');
  assert.equal(run.sessionAtEnd, 'expired');
});
