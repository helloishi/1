// Offers screen (contract 1.2.0): the business's own options as free titles, one record per option (id).
// "Save and continue" (Р5) sends POST (new) / PATCH (renamed) / DELETE (unticked) one at a time, then opens
// analytics. After a failed save the owner's ticks stay and unsaved rows say "Not saved yet" (Р6).
// Regression checks for sequences where the screen and the server used to disagree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, assertNoJsErrors, TEST_TIMEOUT } from './fixture.js';
import { offersSetup, offeringWrites, failOnce, apiCalls, until, delay, BOOM } from './ui.js';

const PATCH_RE = /\/api\/v2\/offerings\/\d+$/;
const POST_RE = /\/api\/v2\/offerings$/;
const idOf = (list, title) => list.find((o) => o.title === title)?.id;
const couldntSave = (t) => `Couldn't save \u201c${t}\u201d. Your ticks are kept; press Save and continue to try again.`;
const couldntRemove = (t) => `Couldn't remove \u201c${t}\u201d. Your ticks are kept; press Save and continue to try again.`;
// Р6: titles of the rows marked "Not saved yet", in screen order (the mark sits right after the title).
const notSavedRows = (page) => page.evaluate(() => [...document.querySelectorAll('label.check-row')]
  .filter((l) => l.querySelector('.check-title + .not-saved')?.textContent === 'Not saved yet')
  .map((l) => l.querySelector('.check-title').textContent));
const renameError = (page) => page.evaluate(() => {
  const e = document.getElementById('rename-error');
  return { text: e?.textContent ?? null, describedBy: document.querySelector('.own-rename input')?.getAttribute('aria-describedby') ?? null,
    underForm: !!e && e.parentElement === document.querySelector('form.own-rename') && !e.nextElementSibling
      && e.previousElementSibling?.matches('button[type=submit]') && e.classList.contains('field-error') && e.tagName === 'P' };
});
const addError = (page) => page.evaluate(() => ({
  text: document.getElementById('add-error')?.textContent ?? null,
  describedBy: document.getElementById('add-own')?.getAttribute('aria-describedby') ?? null,
}));

e2eSuite('e2e: offers screen', (fresh) => {
  test('saved options are ticked; Rename keeps the record: one PATCH, same id, nothing else', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'Gym'] });
    const before = await s.server();
    assert.deepEqual(await s.rows(), [{ title: 'A', ticked: true }, { title: 'Gym', ticked: true }]);
    assert.equal(await s.counter(), '2 selected');
    await s.rename('A', 'B');
    assert.deepEqual(await s.rows(), [{ title: 'B', ticked: true }, { title: 'Gym', ticked: true }]);
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(offeringWrites(s.page), [`PATCH /offerings/${idOf(before, 'A')}`]);
    const after = await s.server();
    assert.equal(idOf(after, 'B'), idOf(before, 'A'), 'B is the renamed original');
    assert.equal(idOf(after, 'Gym'), idOf(before, 'Gym'));
    assert.deepEqual(after.map((o) => o.title).sort(), ['B', 'Gym']);
    assertNoJsErrors(s.page);
  });

  test('rename a saved option away, then add an option with its old title: both end up saved', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    const [a] = await s.server();
    await s.rename('A', 'B');
    await s.add('A');
    assert.deepEqual(await s.checked(), ['A', 'B']);
    await s.save();
    await s.waitAnalytics();
    const server = await s.server();
    assert.deepEqual(server.map((o) => o.title).sort(), ['A', 'B']);
    assert.equal(idOf(server, 'B'), a.id, 'B is the renamed original (PATCH)');
    assert.deepEqual(offeringWrites(s.page), [`PATCH /offerings/${a.id}`, 'POST /offerings']);
    assertNoJsErrors(s.page);
  });

  test('rename chain and swap keep screen and server equal (by id)', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'B'] });
    const before = await s.server();
    await s.rename('A', 'T');
    await s.rename('B', 'A');
    await s.rename('T', 'B');
    assert.deepEqual(await s.rows(), [{ title: 'B', ticked: true }, { title: 'A', ticked: true }]);
    await s.save();
    await s.waitAnalytics();
    const after = await s.server();
    assert.equal(idOf(after, 'B'), idOf(before, 'A'), 'titles swapped by id');
    assert.equal(idOf(after, 'A'), idOf(before, 'B'), 'titles swapped by id');
    assert.equal(after.length, 2);
    assert.deepEqual(offeringWrites(s.page).map((w) => w.split(' ')[0]), ['PATCH', 'PATCH'], 'no POST/DELETE for a swap');
  });

  test('rename + untick deletes the record (no PATCH); rename + untick + re-tick renames it', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'C', 'Gym'] });
    const before = await s.server();
    await s.rename('A', 'B');
    await s.tick('B'); // untick
    await s.rename('C', 'D');
    await s.tick('D'); // untick
    await s.tick('D'); // re-tick
    assert.deepEqual(await s.checked(), ['D', 'Gym']);
    assert.equal(await s.counter(), '2 selected');
    await s.save();
    await s.waitAnalytics();
    // Writes before removes: a failing write never leaves an option already deleted.
    assert.deepEqual(offeringWrites(s.page), [`PATCH /offerings/${idOf(before, 'C')}`, `DELETE /offerings/${idOf(before, 'A')}`]);
    const after = await s.server();
    assert.deepEqual(after.map((o) => o.title).sort(), ['D', 'Gym']);
    assert.equal(idOf(after, 'D'), idOf(before, 'C'));
  });

  test('untick everything: "Tick at least one", Save disabled; a new option added and unticked is never sent', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    await s.tick('A');
    assert.equal(await s.counter(), '0 selected');
    assert.equal(await s.hint(), 'Tick at least one');
    assert.equal((await s.saveButton()).disabled, true);
    await s.add('New');
    assert.equal(await s.hint(), '');
    await s.tick('New');
    await s.tick('A');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(offeringWrites(s.page), [], 'unticked new option: nothing to write');
    assert.deepEqual(await s.titles(), ['A']);
  });

  test('PATCH fails → "Couldn\'t save “B”…", the ticks stay as the owner left them, Save resumes and renames', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    const [a] = await s.server();
    await failOnce(s.page, PATCH_RE, 'PATCH');
    await s.rename('A', 'B');
    await s.add('Gym');
    await s.save();
    await s.waitSaveError(couldntSave('B'));
    assert.deepEqual(await s.titles(), ['A'], 'nothing changed on the server');
    assert.deepEqual(await s.rows(), [{ title: 'B', ticked: true }, { title: 'Gym', ticked: true }], 'Р6: ticks kept');
    assert.deepEqual(await notSavedRows(s.page), ['B', 'Gym'], 'both rows are not saved yet');
    assert.equal(await s.counter(), '2 selected · 2 not saved');
    assert.equal((await s.saveButton()).disabled, false, 'retry possible');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(offeringWrites(s.page), [`PATCH /offerings/${a.id}`, `PATCH /offerings/${a.id}`, 'POST /offerings'],
      'the retry starts at the failed step');
    const after = await s.server();
    assert.deepEqual(after.map((o) => o.title).sort(), ['B', 'Gym']);
    assert.equal(idOf(after, 'B'), a.id);
    assertNoJsErrors(s.page);
  });

  test('PATCH fails, owner adds another option, saves: the rename is not lost', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    const [a] = await s.server();
    await failOnce(s.page, PATCH_RE, 'PATCH');
    await s.rename('A', 'B');
    await s.save();
    await s.waitSaveError(couldntSave('B'));
    await s.add('Gym');
    assert.equal(await s.error(), '', 'a change on screen clears the error');
    await s.save();
    await s.waitAnalytics();
    const after = await s.server();
    assert.deepEqual(after.map((o) => o.title).sort(), ['B', 'Gym']);
    assert.equal(idOf(after, 'B'), a.id);
  });

  test('a step applied on the server but answered with an error is not repeated (no duplicate POST)', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    // The server stores the option, the answer is lost on the way back.
    await failOnce(s.page, POST_RE, 'POST', async (req) => {
      await s.mock.api('POST', '/offerings', { token: s.token, body: JSON.parse(req.postData) });
      return BOOM;
    });
    await s.add('Spa');
    await s.add('Gym');
    await s.save();
    await s.waitSaveError(couldntSave('Spa'));
    assert.deepEqual(await s.checked(), ['A', 'Gym', 'Spa'], 'ticks kept');
    assert.deepEqual(await notSavedRows(s.page), ['Gym'], 'the re-read found Spa saved; only Gym is not');
    assert.equal(await s.counter(), '3 selected · 1 not saved');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['A', 'Gym', 'Spa'], 'exactly one Spa');
    assert.deepEqual(offeringWrites(s.page), ['POST /offerings', 'POST /offerings'], 'Spa once (failed answer), Gym once');
  });

  test('first step fails with nothing saved (FAIL_POOL): Save stays available, the retry re-sends it; a change re-plans', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { env: { FAIL_POOL: '1' } });
    await s.add('Pool');
    await s.add('Gym');
    await s.save();
    await s.waitSaveError(couldntSave('Pool'));
    assert.deepEqual(await s.checked(), ['Gym', 'Pool'], 'Р6: the ticks stay, nothing is saved');
    assert.equal(await s.counter(), '2 selected · 2 not saved');
    assert.deepEqual(await notSavedRows(s.page), ['Pool', 'Gym']);
    assert.equal(await s.hint(), '');
    assert.equal((await s.saveButton()).disabled, false, 'retry is possible');
    const posts = () => apiCalls(s.page, 'POST', /^\/offerings$/).length;
    assert.equal(posts(), 1);
    await s.save();
    await until(() => posts() === 2, 'retry POST');
    await s.waitSaveError(couldntSave('Pool'));
    assert.deepEqual(await s.titles(), []);

    await s.tick('Pool'); // untick the one the server rejects
    assert.equal(await s.error(), '');
    assert.equal(await s.counter(), '1 selected · 1 not saved', 'marks stay for this visit');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['Gym'], 'after a change only the ticked option is saved');
  });

  test('typed but unconfirmed text counts on Save: open Rename and the Add field', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    const [a] = await s.server();
    await s.openRename('A');
    await s.setRename('Z');
    await s.typeAdd('Dog-friendly');
    await s.save();
    await s.waitAnalytics();
    const after = await s.server();
    assert.deepEqual(after.map((o) => o.title).sort(), ['Dog-friendly', 'Z']);
    assert.equal(idOf(after, 'Z'), a.id);
  });

  test('Add while a Rename is half-typed keeps the typed title', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    await s.openRename('A');
    await s.setRename('Z');
    await s.add('Dog');
    assert.deepEqual(await s.rows(), [{ title: 'Z', ticked: true }, { title: 'Dog', ticked: true }]);
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['Dog', 'Z']);
  });

  test('Add with a title already on screen ticks it instead of adding a duplicate and says so under the field', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['Dog-friendly'] });
    await s.tick('Dog-friendly');
    await s.add('dog-FRIENDLY');
    assert.deepEqual(await s.rows(), [{ title: 'Dog-friendly', ticked: true }]);
    assert.deepEqual(await addError(s.page), { text: '\u201cDog-friendly\u201d is already in the list', describedBy: 'add-error' });
    assert.equal(await s.error(), '', 'the footer stays empty');
    await s.add('  Spa  ');
    assert.deepEqual(await addError(s.page), { text: '', describedBy: null }, 'cleared on the next input');
    assert.deepEqual(await s.rows(), [{ title: 'Dog-friendly', ticked: true }, { title: 'Spa', ticked: true }], 'trimmed');
  });

  test('Rename to a title already on screen: “B” is already in the list, next to the field; Save and Add wait for it', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'B'] });
    await s.openRename('A');
    await s.submitRename('b');
    assert.ok(await s.renameOpen(), 'taken title keeps the field open');
    assert.deepEqual(await renameError(s.page), { text: '\u201cb\u201d is already in the list', describedBy: 'rename-error', underForm: true });
    assert.equal(await s.error(), '', 'the footer stays empty');
    assert.equal(await s.page.evaluate(() => document.activeElement === document.querySelector('.own-rename input')), true);

    await s.save();
    assert.ok(await s.renameOpen(), 'Save does not close it');
    await s.typeAdd('X');
    await s.page.click('.own-form:not(.own-rename) button[type=submit]');
    assert.ok(await s.renameOpen(), 'Add does not close it');
    assert.equal((await s.rows()).length, 1, 'X not added while the rename is invalid');
    assert.deepEqual(offeringWrites(s.page), []);

    await s.submitRename('C');
    await s.page.waitFor(() => !document.querySelector('.own-rename'), { message: 'free title accepted' });
    assert.equal(await s.error(), '');
    assert.equal(await s.page.evaluate(() => document.getElementById('rename-error')), null);
    assert.deepEqual(await s.rows(), [{ title: 'C', ticked: true }, { title: 'B', ticked: true }]);
  });

  // Section 11 acceptance: Rename Pool → Dog-friendly with Dog-friendly on screen.
  test('Rename Pool → Dog-friendly: the message is next to the field, the footer is empty, the field stays open', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['Pool', 'Dog-friendly'] });
    await s.openRename('Pool');
    await s.submitRename('Dog-friendly');
    assert.ok(await s.renameOpen());
    assert.equal((await renameError(s.page)).text, '\u201cDog-friendly\u201d is already in the list');
    assert.equal(await s.error(), '');
  });

  test('closing Rename with the unchanged title after a taken one removes the message', {
    timeout: TEST_TIMEOUT,
  }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'B'] });
    await s.openRename('A');
    await s.submitRename('B');
    assert.equal((await renameError(s.page)).text, '\u201cB\u201d is already in the list');
    await s.submitRename('A');
    await s.page.waitFor(() => !document.querySelector('.own-rename'), { message: 'rename closed' });
    assert.equal(await s.page.evaluate(() => document.getElementById('rename-error')), null, 'no message once the field is closed');
    assert.equal(await s.error(), '');
  });

  // Frontend bug: with nothing ticked, sync() disables Save (app.js:340) although the click handler counts text
  // typed in the Add field (app.js:424-426). A new hotel's owner who types "Dog-friendly" and taps Save is stuck
  // on a disabled button with "Pick at least one".
  test('nothing ticked + text typed in the Add field: Save is enabled and saves it', {
    timeout: TEST_TIMEOUT,
  }, async (t) => {
    const s = await offersSetup(fresh, t);
    await s.typeAdd('Dog-friendly');
    assert.equal((await s.saveButton()).disabled, false, 'Save enabled for the typed option');
    assert.equal(await s.hint(), '', 'no "Pick at least one" while an option is typed');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['Dog-friendly']);
  });

  test('422 on an option shows the server message under the button; the option stays ticked, not saved yet', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    await s.page.route(POST_RE, (req) => (req.method === 'POST' && /Bad title/.test(req.postData || '')
      ? { status: 422, body: { errors: { title: ['is too long (maximum is 255 characters)'] } } } : null));
    await s.add('Bad title');
    await s.save();
    await s.waitSaveError('is too long (maximum is 255 characters)');
    assert.deepEqual(await s.rows(), [{ title: 'A', ticked: true }, { title: 'Bad title', ticked: true }]);
    assert.deepEqual(await notSavedRows(s.page), ['Bad title']);
    assert.deepEqual(await s.titles(), ['A']);
    // A 422 is not resumed: Save diffs the screen again, so the same POST fails the same way.
    await s.save();
    await until(() => offeringWrites(s.page).length === 2, 'second POST');
    await s.waitSaveError('is too long (maximum is 255 characters)');
    await s.tick('Bad title');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(offeringWrites(s.page), ['POST /offerings', 'POST /offerings']);
  });

  test('422 without a field message on PATCH → "Please check the field"', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    await failOnce(s.page, PATCH_RE, 'PATCH', { status: 422, body: { errors: {} } });
    await s.rename('A', 'B');
    await s.save();
    await s.waitSaveError('Please check the field');
    assert.deepEqual(await s.titles(), ['A']);
  });

  test('while saving: controls are disabled and the button counts the steps', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'], env: { LATENCY: '400' } });
    await s.add('B');
    await s.rename('A', 'C');
    await s.save();
    await s.page.waitFor(() => /^Saving \d of 2$/.test(document.querySelector('.actions button.button').textContent),
      { message: 'Saving i of n' });
    const state = await s.page.evaluate(() => ({
      button: document.querySelector('.actions button.button').disabled,
      boxes: [...document.querySelectorAll('input.check')].every((b) => b.disabled),
      rename: [...document.querySelectorAll('.row-action')].every((b) => b.disabled),
      add: document.querySelector('.own-form input').disabled,
    }));
    assert.deepEqual(state, { button: true, boxes: true, rename: true, add: true });
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['B', 'C']);
  });
  // Р6, section 11 acceptance: one PATCH fails for "Rooftop bar" after another write went through.
  for (const variant of ['before', 'after']) {
    test(`Р6: PATCH 500 for “Rooftop bar” (${variant} the server applied it) → its name in the error, ticks kept, the retry sends only what is unsaved`, { timeout: TEST_TIMEOUT }, async (t) => {
      const s = await offersSetup(fresh, t, { saved: ['Gym', 'Spa', 'Sauna'] });
      const before = await s.server();
      let left = 1; // the first PATCH to "Rooftop bar" only
      await s.page.route(PATCH_RE, async (req) => {
        if (req.method !== 'PATCH' || !/Rooftop bar/.test(req.postData || '') || left <= 0) return null;
        left -= 1;
        if (variant === 'after') await s.mock.api('PATCH', new URL(req.url).pathname.slice('/api/v2'.length), { token: s.token, body: JSON.parse(req.postData) });
        return BOOM;
      });
      await s.rename('Gym', 'Gym and pool');
      await s.rename('Spa', 'Rooftop bar');
      await s.tick('Sauna'); // untick: a DELETE after the writes, never reached
      await s.save();
      await s.waitSaveError(couldntSave('Rooftop bar'));
      assert.deepEqual(await s.rows(), [
        { title: 'Gym and pool', ticked: true }, { title: 'Rooftop bar', ticked: true }, { title: 'Sauna', ticked: false },
      ], 'the screen keeps what the owner set');
      const spa = idOf(before, 'Spa');
      if (variant === 'before') {
        assert.deepEqual(await notSavedRows(s.page), ['Rooftop bar', 'Sauna']);
        assert.equal(await s.counter(), '2 selected · 2 not saved');
      } else {
        assert.deepEqual(await notSavedRows(s.page), ['Sauna'], 'the re-read found the rename applied');
        assert.equal(await s.counter(), '2 selected · 1 not saved');
      }
      const writes = offeringWrites(s.page).length;
      await s.save();
      await s.waitAnalytics();
      assert.deepEqual(offeringWrites(s.page).slice(writes), [
        ...(variant === 'before' ? [`PATCH /offerings/${spa}`] : []), `DELETE /offerings/${idOf(before, 'Sauna')}`,
      ], 'only the unsaved writes, nothing twice');
      const after = await s.server();
      assert.deepEqual(after.map((o) => o.title).sort(), ['Gym and pool', 'Rooftop bar']);
      assert.equal(idOf(after, 'Rooftop bar'), spa);
      assertNoJsErrors(s.page);
    });
  }

  test('Р6: the "Not saved yet" mark follows each step of the retry; the counter with it', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'], env: { LATENCY: '300' } });
    await failOnce(s.page, POST_RE, 'POST');
    await s.add('B');
    await s.add('C');
    await s.save();
    await s.waitSaveError(couldntSave('B'));
    assert.deepEqual(await notSavedRows(s.page), ['B', 'C']);
    await s.save();
    await s.page.waitFor(() => document.querySelector('.actions .counter').textContent === '3 selected · 1 not saved',
      { message: 'B saved, C still marked' });
    assert.deepEqual(await notSavedRows(s.page), ['C']);
    await s.waitAnalytics();
  });

  test('a failed DELETE → "Couldn\'t remove “X”…"; a network error adds the connection line, a 500 does not', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'Spa'] });
    await failOnce(s.page, PATCH_RE, 'DELETE');
    await s.tick('Spa');
    await s.save();
    await s.waitSaveError(couldntRemove('Spa'));
    assert.deepEqual(await s.rows(), [{ title: 'A', ticked: true }, { title: 'Spa', ticked: false }]);
    assert.deepEqual(await notSavedRows(s.page), ['Spa']);
    assert.equal(await s.counter(), '1 selected · 1 not saved');
    await failOnce(s.page, PATCH_RE, 'DELETE', { fail: true });
    await s.save();
    await s.waitSaveError(`${couldntRemove('Spa')}\nCheck your internet connection.`);
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['A']);
  });

  test('a new business: path line, empty hint, focus in "Add your own", "Add at least one", no "Back to answers"', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t);
    const v = await s.page.evaluate(() => ({
      path: [...document.querySelectorAll('ol.path > li')].map((li) => [li.textContent, li.getAttribute('aria-current')]),
      pathLabel: document.querySelector('ol.path')?.getAttribute('aria-label'),
      pathBeforeH1: document.querySelector('ol.path')?.nextElementSibling?.tagName,
      h1: document.querySelector('main h1').textContent,
      hint: document.querySelector('main h1 ~ p.muted').textContent,
      label: (() => { const l = document.querySelector('label[for="add-own"]'); return l && [l.textContent, l.classList.contains('field-label')]; })(),
      inputLabel: document.getElementById('add-own')?.getAttribute('aria-label'),
      placeholder: document.getElementById('add-own')?.placeholder,
      focused: document.activeElement?.id,
      back: !!document.querySelector('.actions a'),
      button: document.querySelector('.actions button.button').textContent,
      title: document.title,
    }));
    assert.deepEqual(v, {
      path: [['Business', null], ['What you offer', 'step'], ['Answers', null]],
      pathLabel: 'Steps',
      pathBeforeH1: 'H1',
      h1: s.place.title,
      hint: "Add 5–8 things people choose you for, one at a time, in the words they'd use: a product, a service, a dish, an occasion.", // review UX12
      label: ['Add your own', true],
      inputLabel: null,
      placeholder: 'e.g. Free parking',
      focused: 'add-own',
      back: false,
      button: 'Save and continue',
      title: `${s.place.title} — what you offer · AI check`,
    });
    assert.equal(await s.hint(), 'Add at least one');
    assert.deepEqual(await s.saveButton(), { text: 'Save and continue', disabled: true });
  });

  test('a business with saved options: "Tick at least one", Rename names its row, "Back to answers" leaves without a write', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'Gym'] });
    const v = await s.page.evaluate(() => ({
      hint: document.querySelector('main h1 ~ p.muted').textContent,
      renames: [...document.querySelectorAll('.row-action')].map((b) => b.getAttribute('aria-label')),
      back: (() => { const a = document.querySelector('.actions a'); return a && [a.textContent, a.getAttribute('href'), a.previousElementSibling?.matches('button.button')]; })(),
      checkboxLast: [...document.querySelectorAll('label.check-row')].every((l) => l.lastElementChild.matches('input.check')),
      // On screen too, not only in the DOM (CSS `order` could move it): right of the title and of Rename (mutant M54).
      tickRight: [...document.querySelectorAll('label.check-row')].every((l) => {
        const box = l.querySelector('input.check').getBoundingClientRect().left;
        return box > l.querySelector('.check-title').getBoundingClientRect().right && box > l.querySelector('.row-action').getBoundingClientRect().right;
      }),
      rowHeight: Math.min(...[...document.querySelectorAll('label.check-row')].map((l) => l.getBoundingClientRect().height)) >= 52,
      focused: document.activeElement === document.body,
    }));
    assert.deepEqual(v, {
      hint: "Tick 5–8 things people choose you for, in the words they'd use: a product, a service, a dish, an occasion. One line per idea, no repeats.",
      renames: ['Rename A', 'Rename Gym'],
      back: ['Back to answers', `/admin/analytics?place=${s.place.id}`, true],
      checkboxLast: true, // Р4: the tick stays on the right
      tickRight: true,
      rowHeight: true, // min-height 52
      focused: true, // opened by address: no route change, no focus move
    });
    await s.tick('A');
    await s.tick('Gym');
    assert.equal(await s.hint(), 'Tick at least one');
    await s.add('Unsaved');
    await s.page.clickText('Back to answers');
    await s.waitAnalytics();
    // The analytics screen writes ?place=&offering=… only once its four GETs are back: wait for that, not the path.
    await s.page.waitFor(() => /[?&]offering=/.test(location.search) && document.querySelector('#chart-title'), { message: 'analytics rendered' });
    assert.match(await s.page.evaluate(() => location.search), new RegExp(`^\\?place=${s.place.id}&`), 'the analytics of this business');
    assert.deepEqual(offeringWrites(s.page), [], 'no POST/PATCH/DELETE');
    assert.deepEqual(await s.titles(), ['A', 'Gym'], 'unsaved changes are dropped');
    assertNoJsErrors(s.page);
  });

  // Р6 with someone else editing: the re-read can take a saved option off the server. Its row says "Not saved yet",
  // so the retry must send it (the retry diffs the screen; it used to replay the old step list and skip it).
  test('Р6: an option deleted elsewhere is marked "Not saved yet" after a failed save, and the retry re-creates it', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A', 'Gym'] });
    await s.mock.api('DELETE', `/offerings/${idOf(await s.server(), 'Gym')}`, { token: s.token }); // another tab
    await failOnce(s.page, POST_RE, 'POST');
    await s.add('Spa');
    await s.save();
    await s.waitSaveError(couldntSave('Spa'));
    assert.deepEqual(await s.checked(), ['A', 'Gym', 'Spa'], 'ticks kept');
    assert.deepEqual(await notSavedRows(s.page), ['Gym', 'Spa']);
    assert.equal(await s.counter(), '3 selected · 2 not saved');
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['A', 'Gym', 'Spa'], 'every row marked unsaved was sent');
    assert.deepEqual(offeringWrites(s.page), ['POST /offerings', 'POST /offerings', 'POST /offerings'], 'Spa (failed), then Gym and Spa');
  });

  // A POST that reached the server with its answer lost, and the re-read lost too (a flaky phone network): the next
  // Save reads GET /offerings before sending anything, so the option is not created twice.
  test('Р6: answer and re-read both lost → the next Save reads first; nothing is sent twice', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    let posts = 1, gets = 2;
    await s.page.route(POST_RE, async (req) => {
      if (req.method === 'POST' && posts > 0) {
        posts -= 1;
        await s.mock.api('POST', '/offerings', { token: s.token, body: JSON.parse(req.postData) });
        return { fail: true };
      }
      if (req.method === 'GET' && posts === 0 && gets > 0) { gets -= 1; return { fail: true }; }
      return null;
    });
    const base = apiCalls(s.page, 'GET', /^\/offerings$/).length; // the analytics landing and this screen's own load
    const offeringGets = () => apiCalls(s.page, 'GET', /^\/offerings$/).length - base;
    await s.add('Rooftop bar');
    await s.save();
    await s.waitSaveError(`${couldntSave('Rooftop bar')}\nCheck your internet connection.`);
    assert.deepEqual(await notSavedRows(s.page), ['Rooftop bar'], 'unknown yet: still marked');
    assert.equal(offeringGets(), 1, 'the failed re-read');
    // The read before resuming fails as well: nothing is sent, the same message stays.
    await s.save();
    await until(() => offeringGets() === 2, 'the read before resuming');
    await s.waitSaveError(`${couldntSave('Rooftop bar')}\nCheck your internet connection.`);
    assert.deepEqual(offeringWrites(s.page), ['POST /offerings'], 'no POST without knowing the server');
    // Now it reads: the option is on the server already, so the save just goes on.
    await s.save();
    await s.waitAnalytics();
    assert.deepEqual(await s.titles(), ['A', 'Rooftop bar'], 'exactly one Rooftop bar');
    assert.deepEqual(offeringWrites(s.page), ['POST /offerings'], 'one POST in all');
    assert.equal(offeringGets(), 4, 'three reads here, then the analytics page\'s own GET /offerings');
  });

  test('Р5: while the screen loads, its disabled button already says "Save and continue"', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    await delay(s.page, /\/api\/v2\/offerings$/, 1500);
    await s.page.goto(`${s.mock.base}/admin/hotels/${s.place.id}/offers`);
    await s.page.waitFor(() => document.querySelector('main .skeleton') && document.querySelector('.footer button'), { message: 'skeleton' });
    assert.deepEqual(await s.page.evaluate(() => { const b = document.querySelector('.footer button'); return [b.textContent, b.disabled]; }),
      ['Save and continue', true]);
  });

  test('V8: a failed save reads as an error notice; "Not saved yet" is a line under its title, not beside Rename', { timeout: TEST_TIMEOUT }, async (t) => {
    const s = await offersSetup(fresh, t, { saved: ['A'] });
    await failOnce(s.page, POST_RE, 'POST');
    await s.add('Spa');
    await s.save();
    await s.waitSaveError(couldntSave('Spa'));
    const v = await s.page.evaluate(() => {
      const e = getComputedStyle(document.querySelector('.actions .field-error'));
      const row = [...document.querySelectorAll('label.check-row')].find((l) => l.querySelector('.not-saved'));
      const title = row.querySelector('.check-title').getBoundingClientRect();
      const mark = row.querySelector('.not-saved').getBoundingClientRect();
      return { rule: [e.borderLeftWidth, e.borderLeftStyle, e.borderLeftColor], color: e.color,
        under: mark.top >= title.bottom - 0.5 && Math.abs(mark.left - title.left) < 1 };
    });
    assert.deepEqual(v.rule, ['3px', 'solid', 'rgb(163, 22, 26)'], 'the error rule');
    assert.equal(v.color, 'rgb(20, 20, 19)', 'the message in ink');
    assert.equal(v.under, true, 'the mark sits under the title');
  });
});
