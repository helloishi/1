// Review of build 55-26 (29 Oct 2026), package B2: the pure parts. C-2 / F-422 `anyError` (the first readable message
// of a 422, whatever its key; "base" as it is; a bare {"error": "…"}; null when nothing is readable), F-NFD (one
// Unicode form in titleKey / questionKey), J5 (Save as PDF: findings a plain disc list, no black rule on the left).
// Honors FRONT_DIR, so each can be run against build 55-26 (where they fail).
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { installCookieJar } from '../helpers/browser-globals.js';

installCookieJar();
const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const apiMod = await import(new URL('api.js', FRONT).href);
const { titleKey, questionKey } = await import(new URL('texts.js', FRONT).href);
const css = fs.readFileSync(fileURLToPath(new URL('styles.css', FRONT)), 'utf8');

const err = (body) => ({ status: 422, body });

describe('review 55-26 C-2 / F-422: anyError', () => {
  test('exported by api.js', () => {
    assert.equal(typeof apiMod.anyError, 'function');
  });
  test('the first readable message of any key: "base" as it is, another key with its name in front (as full_messages)', () => {
    const { anyError } = apiMod;
    assert.equal(anyError(err({ errors: { base: ['Questions are limited to 10 per offer'] } })), 'Questions are limited to 10 per offer');
    assert.equal(anyError(err({ errors: { place: ['must exist'] } })), 'Place must exist');
    assert.equal(anyError(err({ errors: { user_id: ["can't be blank"] } })), "User can't be blank");
    assert.equal(anyError(err({ errors: { title: [], base: [' Too many offerings '] } })), 'Too many offerings', 'an empty list is skipped');
    assert.equal(anyError(err({ errors: { base: 'One string' } })), 'One string');
  });
  test('the list shape as it is; a bare {"error": "…"}; null when nothing is readable', () => {
    const { anyError } = apiMod;
    assert.equal(anyError(err({ errors: ['', 'Text is too long'] })), 'Text is too long');
    assert.equal(anyError(err({ error: 'Offer limit reached' })), 'Offer limit reached');
    assert.equal(anyError(err({ status: 422, error: 'Unprocessable Entity' })), 'Unprocessable Entity');
    for (const body of [{}, null, { errors: {} }, { errors: [] }, { errors: { base: [] } }, { error: '  ' }, { error: 42 }, { errors: { x: [1] } }]) {
      assert.equal(anyError(err(body)), null, JSON.stringify(body));
    }
    assert.equal(anyError(null), null);
  });
});

describe('review 55-26 F-NFD: one Unicode form in the keys', () => {
  test('"café" typed as é (NFC) or as e + combining accent (NFD) is one title and one question', () => {
    const nfc = 'Café terrace', nfd = 'Café terrace';
    assert.notEqual(nfc, nfd);
    assert.equal(titleKey(nfd), titleKey(nfc));
    assert.equal(questionKey(`Is the ${nfd} open?`), questionKey(`is the ${nfc} open`));
  });
});

describe('review 55-26 J5: Save as PDF findings', () => {
  test('a plain disc list (as in the popup), no black rule on the left (that rule marks "your business", .pr-ours)', () => {
    const block = (sel) => {
      const m = css.match(new RegExp(`${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\{([^}]*)\\}`));
      assert.ok(m, `${sel} in styles.css`);
      return m[1];
    };
    assert.match(block('.pr-findings'), /list-style:\s*disc/);
    assert.doesNotMatch(block('.pr-findings li'), /border-left/);
  });
});
