import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { installCookieJar } from '../helpers/browser-globals.js';
import { makeJwt } from '../helpers/mock.js';

const env = installCookieJar();
const { looksLikeJwt, readExp, acceptToken, readToken, writeToken, clearToken } = await import('../../ai-connect/auth.js');

const now = () => Math.floor(Date.now() / 1000);

beforeEach(() => {
  env.jar.clear();
  env.writes.length = 0;
  env.setProtocol('http:');
});

describe('looksLikeJwt', () => {
  test('accepts a real HS256 token', () => assert.equal(looksLikeJwt(makeJwt(1)), true));
  test('rejects non-strings', () => {
    for (const v of [null, undefined, 42, {}, []]) assert.equal(looksLikeJwt(v), false);
  });
  test('rejects wrong part count and empty parts', () => {
    for (const v of ['', 'abc', 'a.b', 'a.b.c.d', 'a..c', '.b.c', 'a.b.']) assert.equal(looksLikeJwt(v), false, v);
  });
  test('rejects tokens that would break the cookie string (space, ;, comma)', () => {
    for (const v of ['a.b.c d', 'a.b.c;x=1', 'a.b.c,x']) assert.equal(looksLikeJwt(v), false, v);
  });
});

describe('readExp', () => {
  test('reads exp from payload', () => {
    assert.equal(readExp(makeJwt(1, { iat: 100, exp: 1234567890 })), 1234567890);
  });
  test('handles base64url chars and missing padding', () => {
    // payload chosen so that base64url contains - or _ and needs padding
    for (let i = 0; i < 20; i++) {
      const exp = 2000000000 + i;
      const t = makeJwt(1, { exp, extra: { pad: 'x'.repeat(i), u: 'ÿþ?>' } });
      assert.equal(readExp(t), exp);
    }
  });
  test('returns null when exp missing or not a number', () => {
    const head = Buffer.from('{"alg":"HS256"}').toString('base64url');
    const p1 = Buffer.from('{"sub":"4"}').toString('base64url');
    const p2 = Buffer.from('{"exp":"123"}').toString('base64url');
    assert.equal(readExp(`${head}.${p1}.sig`), null);
    assert.equal(readExp(`${head}.${p2}.sig`), null);
  });
  test('returns no exp (null/undefined) for garbage instead of throwing', () => {
    for (const v of ['a.b.c', 'a.!!!.c', 'a.bnVsbA.c', 'onlyone', '', null]) assert.ok(readExp(v) == null, String(v));
  });
});

// Spec: air_jwt; Path=/admin; Max-Age=<exp-now>; SameSite=Lax; Secure (always).
function parseWrite(raw) {
  const [pair, ...rest] = raw.split(';').map((s) => s.trim());
  const attrs = {};
  for (const a of rest) { const [k, ...v] = a.split('='); attrs[k.toLowerCase()] = v.length ? v.join('=') : true; }
  const eq = pair.indexOf('=');
  return { name: pair.slice(0, eq), value: pair.slice(eq + 1), attrs };
}

describe('cookie helpers', () => {
  for (const protocol of ['http:', 'https:']) {
    test(`writeToken on ${protocol}: air_jwt, Path=/admin, Max-Age, SameSite=Lax, Secure`, () => {
      env.setProtocol(protocol);
      writeToken('a.b.c', 120);
      const w = parseWrite(env.writes[0]);
      assert.equal(w.name, 'air_jwt');
      assert.equal(w.value, 'a.b.c');
      assert.equal(w.attrs.path, '/admin');
      assert.equal(w.attrs['max-age'], '120');
      assert.equal(w.attrs.samesite, 'Lax');
      assert.equal(w.attrs.secure, true, 'Secure is always set');
      assert.equal(readToken(), 'a.b.c');
    });
  }
  test('readToken finds the cookie among others and returns null when absent', () => {
    assert.equal(readToken(), null);
    document.cookie = 'other=1';
    document.cookie = 'air_jwt_x=nope';
    assert.equal(readToken(), null);
    document.cookie = 'air_jwt=x.y.z';
    document.cookie = 'z=9';
    assert.equal(readToken(), 'x.y.z');
  });
  test('readToken treats empty value as null', () => {
    document.cookie = 'air_jwt=';
    assert.equal(readToken(), null);
  });
  test('clearToken expires the cookie on the same path', () => {
    writeToken('a.b.c', 60);
    clearToken();
    const w = parseWrite(env.writes[1]);
    assert.equal(w.name, 'air_jwt');
    assert.equal(w.value, '');
    assert.equal(w.attrs.path, '/admin', 'cleared on the same path it was written');
    assert.equal(w.attrs['max-age'], '0');
    assert.equal(readToken(), null);
  });
});

describe('acceptToken', () => {
  test('stores a valid token with Max-Age = exp - now', () => {
    const exp = now() + 3600;
    const t = makeJwt(1, { exp });
    assert.equal(acceptToken(t), true);
    assert.equal(readToken(), t);
    const maxAge = Number(env.jar.get('air_jwt').attrs['max-age']);
    assert.ok(Math.abs(maxAge - 3600) <= 2, `Max-Age ${maxAge}`);
  });
  test('rejects an expired token without writing a cookie', () => {
    assert.equal(acceptToken(makeJwt(1, { iat: now() - 7200, exp: now() - 10 })), false);
    assert.equal(env.writes.length, 0);
  });
  test('rejects token expiring exactly now', () => {
    assert.equal(acceptToken(makeJwt(1, { exp: now() })), false);
  });
  test('rejects malformed tokens without writing', () => {
    for (const v of [null, undefined, '', 'abc', 'a.b', 'a.b.c.d', 'a..c']) assert.equal(acceptToken(v), false, String(v));
    assert.equal(env.writes.length, 0);
  });
  test('3-part token with unreadable payload is stored with the 24h default (server decides)', () => {
    const notJson = 'eyJhbGciOiJIUzI1NiJ9.bm90LWpzb24.sig'; // payload "not-json"
    const jsonNull = 'eyJhbGciOiJIUzI1NiJ9.bnVsbA.sig'; // payload "null"
    for (const v of ['a.b.c', notJson, jsonNull]) {
      env.jar.clear();
      assert.equal(acceptToken(v), true, v);
      assert.equal(readToken(), v);
      assert.equal(env.jar.get('air_jwt').attrs['max-age'], String(24 * 3600), v);
    }
  });
  test('token without exp gets the 24h default Max-Age', () => {
    const head = Buffer.from('{"alg":"HS256"}').toString('base64url');
    const body = Buffer.from('{"sub":"4","company_id":1}').toString('base64url');
    assert.equal(acceptToken(`${head}.${body}.sig`), true);
    assert.equal(env.jar.get('air_jwt').attrs['max-age'], String(24 * 3600));
  });
});
