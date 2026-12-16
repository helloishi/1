// Owner's decision 82 (11 Nov 2026, contract 1.5.0, package P10): the business's website (place param :website_url,
// c:349 of 2.0.0; no column in places, c:112-118; the sample's "https://hyatt.com", c:715). The pure rule of what a website
// field sends (texts.js websiteInput): trimmed; nothing typed → '' (no key is sent); no scheme → "https://" in front,
// as the owner approved ("hyatt.com" → "https://hyatt.com"); anything that is not an http(s) address with a host, or
// one with a user name or password before the host (review of P10) → null (refused under the field, nothing sent);
// otherwise the text as typed, never rewritten by the URL parser. And the
// words. The screens: e2e/website.test.js. The sample is read verbatim from the contract text by line number.
// P10b (owner's decision of 11 Nov 2026, evening, on the backend's answer 97: "можно передать только website_url"):
// app.js writes a place only from the offers screen's saveSite, with {"place": {"website_url": …}} and nothing else,
// then reads GET /places/:id again.
// FRONT_DIR points the checks at another copy (a mutant or a deployed build), as in static.test.js.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const FRONT = process.env.FRONT_DIR
  ? pathToFileURL(path.resolve(process.env.FRONT_DIR) + path.sep)
  : new URL('../../ai-connect/', import.meta.url);
const { T, websiteInput } = await import(new URL('texts.js', FRONT).href);
const app = fs.readFileSync(new URL('app.js', FRONT), 'utf8');
const css = fs.readFileSync(new URL('styles.css', FRONT), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');

// The contract text, always the repository's copy (C[n - 1] is line n).
const C = fs.readFileSync(new URL('../../ai-connect/ai-connect-api-v2-contract-2.0.0-202612111640.txt', import.meta.url), 'utf8').split('\n');

describe('decision 82: websiteInput (texts.js)', () => {
  test('the contract: website_url is an optional place param (c:345-349 of 2.0.0) with no column (c:112-118); the sample\'s value (c:715) is sent as it is', () => {
    assert.equal(C[344], 'place:', 'c:345');
    assert.equal(C[348], '    :website_url,', 'c:349: no "*обязательно"');
    assert.equal(C.slice(110, 118).some((l) => /website/.test(l)), false, 'places has no website column (c:111-118)');
    const sample = C[714].match(/^\s*"website_url": "([^"]*)",$/)?.[1];
    assert.equal(sample, 'https://hyatt.com', 'c:715');
    assert.equal(websiteInput(sample), sample);
  });

  test('nothing typed: \'\' (no key is sent); spaces only too; null and undefined too', () => {
    for (const s of ['', ' ', '\t \n', ' ', null, undefined]) assert.equal(websiteInput(s), '', JSON.stringify(s) ?? String(s));
  });

  test('no scheme: "https://" in front (the owner\'s example "hyatt.com"); trimmed; a colon before a digit after a host (with a dot) is a port, not a scheme', () => {
    const cases = {
      'hyatt.com': 'https://hyatt.com',
      '  hyatt.com  ': 'https://hyatt.com',
      'www.hyatt.com': 'https://www.hyatt.com',
      'hyatt.com/sochi?lang=en#rooms': 'https://hyatt.com/sochi?lang=en#rooms',
      'hyatt.com:8080': 'https://hyatt.com:8080',
      'отель.рф': 'https://отель.рф',
      'пример.рф/меню': 'https://пример.рф/меню',
      'xn--e1afmkfd.xn--p1ai': 'https://xn--e1afmkfd.xn--p1ai',
      '8.8.8.8': 'https://8.8.8.8',
    };
    for (const [typed, sent] of Object.entries(cases)) assert.equal(websiteInput(typed), sent, typed);
  });

  test('an http or https address is sent as typed (trimmed only): no "/" added, the case and the Unicode kept', () => {
    for (const s of ['https://hyatt.com', 'http://hyatt.com', 'HTTPS://Hyatt.COM', 'https://grandhotelrodina.ru/', 'https://отель.рф/номера',
      'https://hyatt.com:8443/a?b=c#d', 'https://hyatt.com/@team', 'http://hyatt.com/?mail=info@hyatt.com#a@b']) {
      assert.equal(websiteInput(s), s, s);
      assert.equal(websiteInput(` ${s}\n`), s, `${s} with spaces around`);
    }
  });

  test('anything that is not an http(s) address with a host is refused (null): other schemes (review of P10: "tel:112" and "sms:12345" too, a scheme with only digits after it, not a host and its port), a scheme without "//", no host, a space inside, a bad port', () => {
    for (const s of ['javascript:alert(1)', 'JavaScript:void(0)', 'mailto:hello@zeroeight.app', 'ftp://hyatt.com', 'data:text/html,x', 'file:///etc/hosts',
      'tel:+441234', 'tel:112', 'sms:12345', 'TEL:999', 'http:80', 'https:443', 'https:hyatt.com', 'http:/hyatt.com', 'https://', 'http://', '//hyatt.com', '?x', '#x', '/path', 'hyatt.com:',
      'hyatt .com', 'https://hyatt.com/a b', 'hyatt.com\tx', 'https://hyatt.com:99999', 'https://hy att.com']) {
      assert.equal(websiteInput(s), null, s);
    }
  });

  test('fix round C of 55-39: a host with no dot between two labels is refused (null), with a scheme or without, a port or a path ("zerobakery" was sent as "https://zerobakery"); an IDN host and an IP address keep their dot and stay valid', () => {
    for (const s of ['zerobakery', 'ZeroBakery', 'https://zerobakery', 'http://zerobakery/', 'zerobakery/menu', 'zerobakery:8080', 'https://zerobakery?x=1',
      'localhost', 'localhost:3000/x', 'http://localhost', 'пример', 'https://пример', 'example.', 'https://example./x', '.com', 'https://.com', 'a..b', 'https://[::1]/']) {
      assert.equal(websiteInput(s), null, s);
    }
    for (const s of ['пример.рф', 'https://пример.рф', 'a.b', 'https://192.168.0.1:8080/x', 'sub.zerobakery.co.uk', 'zerobakery.com']) {
      assert.equal(websiteInput(s), /^https?:/i.test(s) ? s : `https://${s}`, s);
    }
  });

  test('second fix of round C: the dot is looked for in the host as typed (what is sent), since the URL parser turns digits or hex into a dotted IPv4 address ("12345" → 0.0.48.57): a postcode, a house number or a short number is refused; a dotted IP address and an IDN host keep their typed dot', () => {
    for (const s of ['12345', '123', '2130706433', '0x7f', '0X7F', 'https://12345', 'http://2130706433/', '12345:80', '12345/menu', 'https://123?x=1', '0x7f#top']) {
      assert.equal(websiteInput(s), null, s);
    }
    for (const s of ['192.168.0.1', '1.2', '8.8.8.8:8080', 'https://10.0.0.1/x', 'пример.рф', 'xn--e1afmkfd.xn--p1ai/x']) {
      assert.equal(websiteInput(s), /^https?:/i.test(s) ? s : `https://${s}`, s);
    }
  });

  test('review of P10: a user name or password before the host is refused (null), with a scheme or without: an e-mail typed into the field is not saved as "https://info@hyatt.com", a password is never sent nor shown; an "@" after the host (path, query, fragment) is kept', () => {
    for (const s of ['info@hyatt.com', 'hello@zeroeight.app', 'https://info@hyatt.com', 'http://user@hyatt.com', 'https://admin:secret@site.com',
      'HTTPS://Admin:Secret@Site.com/x', 'user:pass@hyatt.com', 'https://@hyatt.com', 'https://:@hyatt.com', 'hyatt.com@evil.example', 'https://hyatt.com@evil.example/a']) {
      assert.equal(websiteInput(s), null, s);
    }
    assert.equal(websiteInput('hyatt.com/contact@team'), 'https://hyatt.com/contact@team');
    assert.equal(websiteInput('hyatt.com?mail=info@hyatt.com'), 'https://hyatt.com?mail=info@hyatt.com');
  });

  test('the words', () => {
    assert.deepEqual({
      websiteOptional: T.websiteOptional, website: T.website, websiteInvalid: T.websiteInvalid, line: T.websiteLine('https://hyatt.com'),
      websiteChange: T.websiteChange, websiteChangeLabel: T.websiteChangeLabel, websiteAdd: T.websiteAdd, websiteSave: T.websiteSave,
      websiteSaving: T.websiteSaving, websiteSaved: T.websiteSaved, websiteCouldntSave: T.websiteCouldntSave,
    }, {
      websiteOptional: 'Website (optional)',
      website: 'Website',
      websiteInvalid: 'Enter a website address, like yourbusiness.co.uk',
      line: 'Website: https://hyatt.com',
      websiteChange: 'Change',
      websiteChangeLabel: 'Change website',
      websiteAdd: 'Add your website',
      websiteSave: 'Save',
      websiteSaving: 'Saving…',
      websiteSaved: 'Website saved.',
      websiteCouldntSave: "Couldn't save the website.",
    });
    // Label in name (WCAG 2.5.3): the accessible name of Change starts with its visible word.
    assert.ok(T.websiteChangeLabel.startsWith(T.websiteChange));
  });
});

describe('P10b (backend 97, owner\'s decision of 11 Nov 2026, evening): the place update in app.js', () => {
  test('one place write, from saveSite only: PATCH /places/:id with exactly {place: {website_url: value}} (never the title, the category or notes; no PUT), value from websiteInput (refused → nothing sent), then GET /places/:id again', () => {
    const code = app.replace(/\/\/.*$/gm, ''); // comments may quote the old body
    assert.equal((code.match(/api\('(?:PATCH|PUT)', `\/places\//g) || []).length, 1, 'one place update in app.js');
    const at = app.indexOf('const saveSite = async () => {');
    assert.ok(at >= 0, 'saveSite found');
    const save = app.slice(at, app.indexOf('\n  };\n', at));
    const patch = "api('PATCH', `/places/${placeId}`, { place: { website_url: value } })";
    assert.equal(save.split(patch).length - 1, 1, 'exactly {"place": {"website_url": …}}');
    assert.match(save, /const value = websiteInput\(input\.value\);/);
    assert.match(save, /if \(value === ''\) return;/, 'no Remove: an empty field sends nothing');
    assert.match(save, /if \(value == null\) \{\s*error\.textContent = T\.websiteInvalid;/, 'not an http(s) address: refused under the field');
    assert.ok(save.indexOf('if (value == null)') < save.indexOf(patch), 'refused before anything is sent');
    assert.ok(save.indexOf("api('GET', `/places/${placeId}`)") > save.indexOf(patch), 'read again after the PATCH (PATCH has no reply sample, c:266)');
  });
});

// Fix round A of 55-39 (the design spec accepted on 13 Nov 2026, function "website": "Invalid: 'Enter a website address,
// like yourbusiness.co.uk' under the field, with a 1px #A3161A border"; principle 7: red for error words and invalid fields
// only). The screens: e2e/website.test.js.
describe('fix round A of 55-39: the invalid website field', () => {
  test('styles.css: .input[aria-invalid="true"] takes the error colour as its border, after .input:focus (same specificity), so the red shows while the field has the focus back', () => {
    const focus = css.indexOf('.input:focus {');
    const invalid = css.indexOf('.input[aria-invalid="true"] {');
    assert.ok(focus >= 0 && invalid > focus, 'after .input:focus');
    assert.match(css.slice(invalid, css.indexOf('}', invalid)), /border-color:\s*var\(--error\)/);
    assert.match(css, /--error:\s*#A3161A;/);
  });
  test('app.js: the form and the offers screen set aria-invalid with the "invalid" words (the page\'s check, a 422 on the website) and clear it on typing and before a send; a failed save (500, no connection) is no invalid field', () => {
    assert.match(app, /const siteInvalid = \(on\) => \(on \? site\.setAttribute\('aria-invalid', 'true'\) : site\.removeAttribute\('aria-invalid'\)\);/);
    assert.match(app, /site\.addEventListener\('input', \(\) => \{ siteError\.textContent = ''; siteInvalid\(false\); \}\);/);
    assert.match(app, /siteError\.textContent = join\(onSite\);\s*siteInvalid\(onSite\.length > 0\);/);
    assert.match(app, /siteError\.textContent = '';\s*siteInvalid\(false\);\s*const website = websiteInput\(site\.value\);\s*if \(website == null\) \{\s*siteError\.textContent = T\.websiteInvalid;\s*siteInvalid\(true\);/);
    const at = app.indexOf('const saveSite = async () => {');
    const save = app.slice(at, app.indexOf('\n  };\n', at));
    assert.match(save, /error\.textContent = T\.websiteInvalid;\s*input\.setAttribute\('aria-describedby', 'site-error'\);\s*input\.setAttribute\('aria-invalid', 'true'\);/);
    assert.match(save, /input\.removeAttribute\('aria-describedby'\);\s*input\.removeAttribute\('aria-invalid'\);/);
    assert.match(save, /if \(err\.status === 422\) input\.setAttribute\('aria-invalid', 'true'\);/);
    assert.match(app, /oninput: \(\) => \{ error\.textContent = ''; input\.removeAttribute\('aria-describedby'\); input\.removeAttribute\('aria-invalid'\); paintSite\(\); \},/);
  });
});
