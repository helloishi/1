import { test, describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { installCookieJar } from '../helpers/browser-globals.js';

const env = installCookieJar();
const { api, ApiError, fieldError, setAuthLostHandler } = await import('../../ai-connect/api.js');
const { readToken, writeToken } = await import('../../ai-connect/auth.js');

let calls;
let authLost;
const realFetch = globalThis.fetch;

function respond(status, body, { raw } = {}) {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(raw ?? (body === undefined ? null : JSON.stringify(body)), { status });
  };
}

beforeEach(() => {
  env.jar.clear();
  env.writes.length = 0;
  calls = [];
  authLost = [];
  setAuthLostHandler((expired) => authLost.push(expired));
  writeToken('h.p.s', 3600);
});
afterEach(() => { globalThis.fetch = realFetch; });

describe('api()', () => {
  test('sends Bearer token, JSON headers and body to /api/v2', async () => {
    respond(201, { id: 5 });
    const res = await api('POST', '/places', { place: { title: 'X' } });
    assert.deepEqual(res, { status: 201, data: { id: 5 } });
    const { url, init } = calls[0];
    assert.equal(url, '/api/v2/places');
    assert.equal(init.method, 'POST');
    assert.equal(init.headers.Authorization, 'Bearer h.p.s');
    assert.equal(init.headers['Content-Type'], 'application/json');
    assert.equal(init.body, JSON.stringify({ place: { title: 'X' } }));
    assert.equal(init.credentials, 'omit', 'cookie must not be sent to the API');
  });

  test('GET has no body and no Content-Type', async () => {
    respond(200, []);
    await api('GET', '/places');
    assert.equal(calls[0].init.body, undefined);
    assert.equal(calls[0].init.headers['Content-Type'], undefined);
    assert.equal(calls[0].init.headers.Authorization, 'Bearer h.p.s');
  });

  test('204 / empty body gives data null', async () => {
    respond(204);
    assert.deepEqual(await api('DELETE', '/offerings/1'), { status: 204, data: null });
  });

  test('non-JSON body does not throw a parse error', async () => {
    respond(200, undefined, { raw: '<html>oops</html>' });
    assert.deepEqual(await api('GET', '/places'), { status: 200, data: null });
  });

  for (const status of [401, 403]) {
    test(`${status} clears the cookie and calls the auth-lost handler with expired=true`, async () => {
      respond(status, { error: 'Please sign in again' });
      await assert.rejects(api('GET', '/places'), (err) => {
        assert.ok(err instanceof ApiError);
        assert.equal(err.status, status);
        assert.equal(err.isAuth, true);
        return true;
      });
      assert.equal(readToken(), null);
      const last = env.writes.at(-1);
      assert.match(last, /^air_jwt=;/);
      assert.match(last, /;\s*Path=\/admin(;|$)/);
      assert.match(last, /;\s*Max-Age=0(;|$)/);
      assert.deepEqual(authLost, [true]);
    });
  }

  test('no token: no request, handler called with expired=false, 401 thrown', async () => {
    env.jar.clear();
    respond(200, []);
    await assert.rejects(api('GET', '/places'), (err) => err instanceof ApiError && err.status === 401);
    assert.equal(calls.length, 0);
    assert.deepEqual(authLost, [false]);
  });

  test('422 rejects with body and fieldError extracts the first message', async () => {
    respond(422, { errors: { title: ["can't be blank", 'second'], base: ['Select at least one option'] } });
    const err = await api('POST', '/places', {}).catch((e) => e);
    assert.equal(err.status, 422);
    assert.equal(err.isAuth, false);
    assert.equal(fieldError(err, 'title'), "can't be blank");
    assert.equal(fieldError(err, 'base'), 'Select at least one option');
    assert.equal(fieldError(err, 'notes'), null);
    assert.equal(readToken(), 'h.p.s', 'non-auth errors keep the cookie');
    assert.deepEqual(authLost, []);
  });

  test('fieldError tolerates odd shapes', () => {
    assert.equal(fieldError(null, 'x'), null);
    assert.equal(fieldError({ body: null }, 'x'), null);
    assert.equal(fieldError({ body: { errors: { x: 'str' } } }, 'x'), 'str', 'a single message string per field');
    assert.equal(fieldError({ body: { errors: { x: [1] } } }, 'x'), null);
    assert.equal(fieldError({ body: { errors: { y: ['other field'] } } }, 'x'), null);
    assert.equal(fieldError({ body: { error: 'Not found' } }, 'x'), null, '{"error"} is not a 422 field message');
  });

  test('fieldError reads the staging backend\'s list of full messages', () => {
    assert.equal(fieldError({ body: { errors: ["Title can't be blank"] } }, 'title'), "Title can't be blank");
    assert.equal(fieldError({ body: { errors: [] } }, 'title'), null);
  });

  test('fieldError for the category of POST /places (contract 1.2.0): category_id, category, the list shape', () => {
    const hash = { body: { errors: { title: ["can't be blank"], category_id: ['must exist'] } } };
    assert.equal(fieldError(hash, 'category_id'), 'must exist');
    assert.equal(fieldError(hash, 'title'), "can't be blank");
    assert.equal(fieldError({ body: { errors: { category: ['must exist'] } } }, 'category'), 'must exist');
    assert.equal(fieldError({ body: { errors: { category: ['must exist'] } } }, 'category_id'), null);
    assert.equal(fieldError({ body: { errors: ['Air category must exist'] } }, 'category_id'), 'Air category must exist');
  });

  test('500 rejects with status and keeps cookie', async () => {
    respond(500, { error: 'Something went wrong' });
    const err = await api('GET', '/places').catch((e) => e);
    assert.equal(err.status, 500);
    assert.deepEqual(err.body, { error: 'Something went wrong' });
    assert.equal(readToken(), 'h.p.s');
  });

  test('fetch never follows redirects; a redirect counts as a rejected token', async () => {
    globalThis.fetch = async (url, init) => {
      calls.push({ url, init });
      return { type: 'opaqueredirect', status: 0, ok: false, text: async () => '' };
    };
    const err = await api('GET', '/places').catch((e) => e);
    assert.equal(calls[0].init.redirect, 'manual');
    assert.ok(err instanceof ApiError);
    assert.equal(err.isAuth, true);
    assert.equal(readToken(), null, 'cookie cleared');
    assert.deepEqual(authLost, [true]);
  });

  test('network error becomes ApiError status 0', async () => {
    globalThis.fetch = async () => { throw new TypeError('Failed to fetch'); };
    const err = await api('GET', '/places').catch((e) => e);
    assert.ok(err instanceof ApiError);
    assert.equal(err.status, 0);
    assert.equal(err.isAuth, false);
    assert.equal(readToken(), 'h.p.s');
    assert.deepEqual(authLost, []);
  });
});
