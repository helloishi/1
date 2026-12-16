// Property test of the offers screen (contract 1.2.0: an offering is a free title + place_id) against the mock.
//
// Each sequence seeds a hotel with 0-4 saved options and plays 6-12 random owner actions with real mouse and
// keyboard input: add a new title, add an existing title in another case, Rename to a fresh / a taken title,
// untick, re-tick, Esc during Rename, Save, Save with one injected POST/PATCH/DELETE failure (500 before or
// after the server applied it, or a network error), a "Pool" option that FAIL_POOL=1 always rejects, reload.
//
// Oracle: a reference model of the documented semantics (README "Source of truth", app.js comments):
//   - options are records tracked by offering id; titles are unique on screen regardless of case: a taken title
//     in Rename keeps the field open with "“X” is already in the list" under it (#rename-error), one typed in Add
//     ticks the existing row and says so under the Add field (#add-error) until the next keystroke;
//   - Save ("Save and continue") sends exactly the needed POST (new) / PATCH (renamed) / DELETE (unticked), writes
//     before removes, one at a time; a failed step stops the save and names the option ("Couldn't save “X”…" /
//     "Couldn't remove “X”…", plus the connection line on a network error); the owner's ticks and titles stay
//     (Р6): the re-read of the server only updates ids and saved titles; from then on every row that is not saved
//     says "Not saved yet" and the counter adds "· k not saved"; the next Save sends exactly the rows still unsaved
//     (the screen is diffed again after the re-read; a resume keeps Save enabled with nothing ticked until the owner
//     changes something). With nothing on the list there is no counter.
// After every action the screen (rows, ticks, marks, Rename field and its message, counter, hint, error, Save state,
// Add field and its message) must equal the model; after every save the request list and the server must equal the model. After every
// successful save the server holds exactly the options that were ticked when that save (chain) started:
// same titles, no duplicates, and options that existed keep their ids (a rename is a PATCH, never DELETE+POST).
// No console errors anywhere.
//
// Reproduce one sequence: OFFERS_SEED=<seed> node --test tests/fuzz/offers-property.test.js
// Other knobs: FUZZ_SEED (base seed), FUZZ_SEQUENCES (default 25).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { e2eSuite, makeJwt } from '../e2e/fixture.js';
import { offeringWrites } from '../e2e/ui.js';
import { rng, hashSeed, baseSeed, clickOn, typeOver } from './lib.js';

const BASE_SEED = baseSeed(0x08192026);
const SEQUENCES = Number(process.env.FUZZ_SEQUENCES) || 25;
const ONLY = process.env.OFFERS_SEED ? Number(process.env.OFFERS_SEED) >>> 0 : null;
const SEQUENCE_TIMEOUT = 120000;

const TAKEN = (t) => `\u201c${t}\u201d is already in the list`;
const COULDNT = (t) => `Couldn't save \u201c${t}\u201d. Your ticks are kept; press Save and continue to try again.`;
const COULDNT_REMOVE = (t) => `Couldn't remove \u201c${t}\u201d. Your ticks are kept; press Save and continue to try again.`;
const OFFLINE = 'Check your internet connection.'; // a block under the message: textContent joins them
const PICK = 'Tick at least one';
const ADD_ONE = 'Add at least one';
const SAVE = 'Save and continue';
const ADD_INPUT = '.own-form:not(.own-rename) input';
const WRITE_RE = /\/api\/v2\/offerings(\/\d+)?$/;

// Option titles. None contains "Pool" (FAIL_POOL hook) or the mock's "noq" / "nodata" hooks.
const WORDS = ['Spa', 'Gym', 'Sauna', 'Late checkout', 'Dog-friendly', 'Rooftop bar', 'Free Wi-Fi', 'Kids club',
  'Airport shuttle', 'Breakfast', 'Parking', 'EV charging', 'Bike hire', 'Concierge', 'Meeting rooms', 'Garden',
  'Terrace', 'Cinema', 'Library', 'Vegan menu', 'Room service', 'Laundry', 'Steam room', 'Tennis court',
  'Yoga classes', 'Cocktail bar', 'Family rooms', 'Accessible rooms', 'Quiet rooms', 'Afternoon tea', 'Valet',
  '24h reception', 'Café', 'Crème brûlée', 'Hammam', 'Über-luxe suites', '🐶 Pet-friendly', 'Бар на крыше',
  'مطعم حلال', '日本料理'];
const POOLS = ['Pool', 'Indoor Pool', 'Pool bar', 'Rooftop Pool', 'Kids Pool'];

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// ------------------------------------------------------------------ reference model

class Model {
  constructor(server) {
    this.server = server.map(({ id, title }) => ({ id, title })); // what the mock holds, in its order
    this.nextKey = 1;
    this.nextPh = 1; // placeholder ids for records the next server read will name
    this.reset();
  }

  // A freshly loaded screen: every server offering, ticked, in server order.
  reset() {
    this.items = this.server.map((o) => ({ key: this.nextKey++, sid: o.id, stitle: o.title, title: o.title, ticked: true }));
    this.pending = false; // a failed save can be resumed
    this.intended = null; // ticked options when the failed save chain started
    this.editing = null; // { key, value } while Rename is open
    this.renameError = ''; // under the open Rename field
    this.addText = '';
    this.addError = ''; // under the Add field
    this.error = '';
    this.failed = false; // a save failed on this visit: unsaved rows are marked
  }

  clone() {
    const m = Object.create(Model.prototype);
    return Object.assign(m, structuredClone({
      server: this.server, nextKey: this.nextKey, nextPh: this.nextPh, items: this.items, pending: this.pending,
      intended: this.intended, editing: this.editing, renameError: this.renameError, addText: this.addText,
      addError: this.addError, error: this.error, failed: this.failed,
    }));
  }

  item(key) { return this.items.find((i) => i.key === key); }
  get count() { return this.items.filter((i) => i.ticked).length; }
  typed() { return this.addText.trim() !== ''; }
  saveDisabled() { return this.count === 0 && !this.pending && !this.typed(); }
  // What a save would still have to send for this row.
  unsaved(i) { return (i.ticked && i.sid == null) || (!i.ticked && i.sid != null) || (i.sid != null && i.title !== i.stitle); }

  changed() { // any change on screen drops the resume
    this.pending = false;
    this.intended = null;
    this.error = '';
  }

  // Rename keeps titles unique on screen; a taken title keeps the field open with "“X” is already in the list"
  // under it (the footer stays as it is).
  commitEdit() {
    if (!this.editing) return true;
    const item = this.item(this.editing.key);
    const to = this.editing.value.trim();
    if (to && to !== item.title) {
      if (this.items.some((o) => o !== item && same(o.title, to))) {
        this.renameError = TAKEN(to);
        return false;
      }
      item.title = to;
      this.changed();
    }
    this.editing = null;
    this.renameError = '';
    return true;
  }

  openRename(key) {
    if (!this.commitEdit()) return false;
    this.editing = { key, value: this.item(key).title };
    this.renameError = '';
    return true;
  }

  // Typing in the Rename field (an input event) clears its message.
  typeRename(value) {
    this.editing.value = value;
    this.renameError = '';
  }

  escape() {
    this.editing = null;
    this.renameError = '';
  }

  // Typing in the Add field (an input event) clears its message.
  typeAdd(text) {
    this.addText = text;
    this.addError = '';
  }

  // A title already on screen (any case) just gets ticked, and the owner is told under the field; otherwise it
  // becomes a new option.
  addTyped() {
    const title = this.addText.trim();
    if (!title) return;
    const existing = this.items.find((i) => same(i.title, title));
    if (existing) {
      existing.ticked = true;
      this.addError = TAKEN(existing.title);
    } else {
      this.items.push({ key: this.nextKey++, sid: null, stitle: null, title, ticked: true });
    }
    this.addText = '';
    this.changed();
  }

  submitAdd() {
    if (!this.commitEdit()) return false;
    this.addTyped();
    return true;
  }

  tick(key) {
    const item = this.item(key);
    item.ticked = !item.ticked;
    this.changed();
  }

  // Writes (adds, renames) first in screen order, removes last.
  plan() {
    const writes = [];
    const removes = [];
    for (const i of this.items) {
      const onServer = i.sid != null;
      if (i.ticked && !onServer) writes.push({ kind: 'add', key: i.key, title: i.title });
      else if (!i.ticked && onServer) removes.push({ kind: 'remove', key: i.key });
      else if (onServer && i.title !== i.stitle) writes.push({ kind: 'rename', key: i.key, title: i.title });
    }
    return [...writes, ...removes];
  }

  // Re-read after a failed save (Р6): only the server copy changes, never a tick or a title the owner set.
  // Options with an id: found → its saved title (a title not changed here follows the server's); gone → no id.
  // Options without one: a record with the exact title gives it. Records not on screen join, saved and ticked.
  applyServer() {
    const rest = [...this.server];
    for (const i of this.items) {
      if (i.sid == null) continue;
      const o = rest.find((x) => x.id === i.sid);
      if (o) {
        rest.splice(rest.indexOf(o), 1);
        if (i.title === i.stitle) i.title = o.title;
        i.stitle = o.title;
      } else {
        Object.assign(i, { sid: null, stitle: null });
      }
    }
    for (const i of this.items) {
      if (i.sid != null) continue;
      const o = rest.find((x) => x.title === i.title);
      if (!o) continue;
      rest.splice(rest.indexOf(o), 1);
      Object.assign(i, { sid: o.id, stitle: o.title });
    }
    for (const o of rest) this.items.push({ key: this.nextKey++, sid: o.id, stitle: o.title, title: o.title, ticked: true });
  }

  // Click on Save. inject = { method, variant: before|after|network } fails the first request with that method.
  save(inject) {
    if (this.saveDisabled()) return { kind: 'disabled', writes: [] };
    if (!this.commitEdit()) return { kind: 'blocked', writes: [] };
    this.addTyped(); // text typed in Add but not confirmed counts
    if (this.count === 0 && !this.pending) return { kind: 'noop', writes: [] };
    this.error = '';
    const resume = this.pending;
    // A resume diffs the screen again too: after the re-read the plan is exactly the rows still unsaved.
    const steps = this.plan();
    const intended = resume ? this.intended : this.items.filter((i) => i.ticked).map((i) => ({ sid: i.sid, title: i.title }));
    this.pending = false;
    this.intended = null;

    const writes = [];
    let armed = inject ? { ...inject } : null;
    let fired = false;
    const send = (method, path, title) => {
      writes.push(`${method} ${path}`);
      const accepted = !(method === 'POST' && title.includes('Pool')); // FAIL_POOL=1
      if (armed && armed.method === method) {
        const { variant } = armed;
        armed = null;
        fired = true;
        return { applied: variant === 'after' && accepted, ok: false, network: variant === 'network' };
      }
      return { applied: accepted, ok: accepted, network: false };
    };

    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      const item = this.item(step.key);
      let ok = true;
      let network = false;
      // A rename of a record gone from the server (seen on a re-read) creates it under the new title.
      const kind = step.kind === 'rename' && item.sid == null ? 'add' : step.kind;
      if (kind === 'add') {
        if (item.sid == null) { // already created (seen on a re-read): skipped
          const res = send('POST', '/offerings', step.title);
          let rec = null;
          if (res.applied) {
            rec = { id: `ph${this.nextPh++}`, title: step.title };
            this.server.push(rec);
          }
          if (res.ok) Object.assign(item, { sid: rec.id, stitle: step.title, ticked: true });
          ({ ok, network } = res);
        }
      } else if (kind === 'remove') {
        if (item.sid != null) {
          const res = send('DELETE', `/offerings/${item.sid}`);
          if (res.applied) this.server = this.server.filter((o) => o.id !== item.sid);
          ({ ok, network } = res);
        }
        if (ok) Object.assign(item, { sid: null, stitle: null, ticked: false });
      } else if (item.stitle !== step.title) { // rename; skipped when already applied
        const res = send('PATCH', `/offerings/${item.sid}`, step.title);
        if (res.applied) this.server.find((o) => o.id === item.sid).title = step.title;
        if (res.ok) Object.assign(item, { stitle: step.title, title: step.title, ticked: true });
        ({ ok, network } = res);
      }
      if (!ok) { // 5xx or network error: resumable; the ticks stay, the server copy is re-read
        this.pending = true;
        this.intended = intended;
        this.applyServer();
        this.failed = true;
        this.error = (step.kind === 'remove' ? COULDNT_REMOVE(item.title) : COULDNT(step.title)) + (network ? OFFLINE : '');
        return { kind: 'fail', writes, intended, fired };
      }
    }
    return { kind: 'success', writes, intended, fired };
  }

  // Replaces placeholder ids with the ids the server gave the new records (they are appended in order).
  resolve(actual) {
    const known = new Set(this.server.filter((o) => typeof o.id === 'number').map((o) => o.id));
    const fresh = actual.filter((o) => !known.has(o.id));
    const phs = this.server.filter((o) => typeof o.id === 'string');
    assert.deepEqual(fresh.map((o) => o.title), phs.map((o) => o.title),
      `records created by this save: server ${JSON.stringify(actual)} vs model ${JSON.stringify(this.server)}`);
    const map = new Map(phs.map((ph, i) => [ph.id, fresh[i].id]));
    for (const o of this.server) if (map.has(o.id)) o.id = map.get(o.id);
    for (const i of this.items) if (map.has(i.sid)) i.sid = map.get(i.sid);
  }

  screen() {
    const unsaved = this.failed ? this.items.filter((i) => this.unsaved(i)).length : 0;
    return {
      path: '/admin/hotels/:id/offers',
      rows: this.items.map((i) => (this.editing?.key === i.key
        ? { rename: this.editing.value, message: this.renameError }
        : { title: i.title, ticked: i.ticked, notSaved: this.failed && this.unsaved(i) })),
      counter: !this.items.length ? '' : unsaved ? `${this.count} selected · ${unsaved} not saved` : `${this.count} selected`,
      hint: this.saveDisabled() ? (this.items.length ? PICK : ADD_ONE) : '',
      error: this.error,
      saveDisabled: this.saveDisabled(),
      saveText: SAVE,
      addValue: this.addText,
      addError: this.addError,
    };
  }
}

function readScreen() {
  const list = document.querySelector('.own-list');
  const b = document.querySelector('.actions button.button');
  return {
    path: location.pathname.replace(/\/hotels\/\d+\//, '/hotels/:id/'),
    rows: list ? [...list.children].map((el) => (el.matches('form.own-rename')
      ? { rename: el.querySelector('input').value, message: el.querySelector('#rename-error')?.textContent ?? null }
      : {
        title: el.querySelector('.check-title').textContent,
        ticked: el.querySelector('input.check').checked,
        notSaved: el.querySelector('.check-title + .not-saved')?.textContent === 'Not saved yet',
      })) : null,
    counter: document.querySelector('.actions .counter')?.textContent ?? null,
    hint: document.querySelector('.actions .field-hint')?.textContent ?? null,
    error: document.querySelector('.actions .field-error')?.textContent ?? null,
    saveDisabled: b ? b.disabled : null,
    saveText: b ? b.textContent : null,
    addValue: document.querySelector('.own-form:not(.own-rename) input')?.value ?? null,
    addError: document.getElementById('add-error')?.textContent ?? null,
  };
}

// ------------------------------------------------------------------ action generator

function freshTitle(r, model, pool = WORDS) {
  for (let i = 0; i < 40; i++) {
    let t = r.pick(pool);
    if (r.chance(0.3)) t = `${t} ${r.range(2, 99)}`;
    if (!model.items.some((it) => same(it.title, t))) return t;
  }
  let n = 100;
  while (model.items.some((it) => same(it.title, `Option ${n}`))) n += 1;
  return `Option ${n}`;
}

const padded = (r, t) => (r.chance(0.25) ? `  ${t}  ` : t);

function caseVariants(t) {
  const swap = [...t].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
  return [...new Set([t.toUpperCase(), t.toLowerCase(), swap])].filter((v) => v !== t && same(v, t));
}
const caseVariant = (r, t) => {
  const v = caseVariants(t);
  return v.length ? r.pick(v) : `  ${t}  `;
};

function initialTitles(r) {
  const n = r.weighted([[0, 1], [1, 2], [2, 3], [3, 3], [4, 2]]);
  const titles = [];
  while (titles.length < n) {
    const t = r.pick(WORDS);
    if (!titles.some((x) => same(x, t))) titles.push(t);
  }
  return titles;
}

function chooseAction(m, r) {
  const items = m.items;
  const via = () => r.pick(['click', 'enter']);
  const part = () => r.pick(['box', 'title']);
  const q = (s) => JSON.stringify(s);
  if (m.editing) { // Rename open (after a taken title): what the owner does next
    const it = m.item(m.editing.key);
    const others = items.filter((i) => i !== it);
    const type = r.weighted([['renameFix', 2], ['escape', 2], ['renameSame', 1], ['saveBlocked', 1], ['addBlocked', 0.7],
      ['tickOther', others.length ? 1 : 0], ['reload', 0.3]]);
    if (type === 'renameFix') {
      const title = padded(r, freshTitle(r, m));
      return { type, title, via: via(), label: `fix Rename of ${q(it.title)} → ${q(title)}` };
    }
    if (type === 'renameSame') {
      const value = r.pick([it.title, ` ${it.title}  `, '', '   ']);
      return { type, value, via: via(), label: `close Rename of ${q(it.title)} with ${q(value)}` };
    }
    if (type === 'addBlocked') {
      const title = freshTitle(r, m);
      return { type, title, via: via(), label: `type ${q(title)} in Add and confirm while Rename is invalid` };
    }
    if (type === 'tickOther') {
      const o = r.pick(others);
      return { type, key: o.key, part: part(), label: `${o.ticked ? 'untick' : 'tick'} ${q(o.title)} while Rename is open` };
    }
    return { type, label: { escape: 'Esc in Rename', saveBlocked: 'Save while Rename is invalid', reload: 'reload' }[type] };
  }

  const ticked = items.filter((i) => i.ticked);
  const unticked = items.filter((i) => !i.ticked);
  const type = r.weighted([
    ['addNew', 3], ['addExistingCase', items.length ? 1.5 : 0], ['renameFresh', items.length ? 2 : 0],
    ['renameTaken', items.length >= 2 ? 1.5 : 0], ['untick', ticked.length ? 2 : 0], ['retick', unticked.length ? 1.5 : 0],
    ['escRename', items.length ? 1 : 0], ['save', 1.5], ['saveFail', 2], ['addPool', 0.6], ['reload', 0.8],
  ]);
  switch (type) {
    case 'addNew': {
      const title = padded(r, freshTitle(r, m));
      return { type, title, via: via(), label: `Add ${q(title)}` };
    }
    case 'addPool': {
      const title = freshTitle(r, m, POOLS);
      return { type, title, via: via(), label: `Add ${q(title)} (FAIL_POOL: its POST always fails)` };
    }
    case 'addExistingCase': {
      const it = r.pick(items);
      const title = caseVariant(r, it.title);
      return { type, title, via: via(), label: `Add ${q(title)} (existing ${q(it.title)})` };
    }
    case 'renameFresh': {
      const it = r.pick(items);
      const own = caseVariants(it.title);
      const title = own.length && r.chance(0.2) ? r.pick(own) : padded(r, freshTitle(r, m));
      return { type, key: it.key, title, via: via(), label: `Rename ${q(it.title)} → ${q(title)}` };
    }
    case 'renameTaken': {
      const it = r.pick(items);
      const other = r.pick(items.filter((o) => o !== it));
      const title = r.chance(0.5) ? other.title : caseVariant(r, other.title);
      return { type, key: it.key, title, via: via(), label: `Rename ${q(it.title)} → taken ${q(title)}` };
    }
    case 'untick': case 'retick': {
      const it = r.pick(type === 'untick' ? ticked : unticked);
      return { type, key: it.key, part: part(), label: `${type === 'untick' ? 'untick' : 're-tick'} ${q(it.title)}` };
    }
    case 'escRename': {
      const it = r.pick(items);
      const others = items.filter((o) => o !== it);
      const value = r.pick([freshTitle(r, m), others.length ? r.pick(others).title : 'x', '']);
      return { type, key: it.key, value, label: `Rename ${q(it.title)}, type ${q(value)}, Esc` };
    }
    case 'saveFail': {
      const methods = [...new Set(m.clone().save(null).writes.map((w) => w.split(' ')[0]))];
      if (!methods.length) return { type: 'save', label: 'Save (nothing to fail)' };
      const inject = {
        method: r.pick(methods),
        variant: r.pick(['before', 'before', 'after', 'network']),
        status: r.pick([500, 502, 503]),
        body: r.pick([{ error: 'boom' }, '', 'Bad gateway']),
      };
      const how = inject.variant === 'network' ? 'network error' : `${inject.status}${inject.variant === 'after' ? ' after the server applied it' : ''}`;
      return { type, inject, label: `Save; the first ${inject.method} fails once (${how})` };
    }
    default:
      return { type, label: type === 'save' ? 'Save' : 'reload' };
  }
}

// ------------------------------------------------------------------ driver

class Runner {
  constructor({ page, mock, token, place, r, log }) {
    Object.assign(this, { page, mock, token, place, r, log });
  }

  async serverList() {
    const data = await this.mock.offeringsOf(this.token, this.place.id);
    return data.map(({ id, title }) => ({ id, title }));
  }

  waitOffers() {
    return this.page.waitFor(() => /^\/admin\/hotels\/\d+\/offers$/.test(location.pathname)
      && document.querySelector('.own-form:not(.own-rename) input') && !document.querySelector('main .skeleton'),
    { timeout: 30000, message: 'offers screen not rendered' });
  }

  async expectScreen(what) {
    const actual = await this.page.evaluate(readScreen);
    assert.deepEqual(actual, this.model.screen(), `screen after: ${what}`);
    assert.deepEqual(this.page.consoleErrors, [], `console errors after: ${what}`);
  }

  rowIndex(key) {
    const i = this.model.items.findIndex((it) => it.key === key);
    assert.ok(i >= 0, `model has no option ${key}`);
    return i;
  }

  async clickRow(key, part) {
    await clickOn(this.page, (i, p) => {
      const row = document.querySelector('.own-list').children[i];
      return p === 'title' ? row?.querySelector('.check-title') : row?.querySelector('input.check');
    }, this.rowIndex(key), part);
    this.model.tick(key);
  }

  async typeAdd(text) {
    const event = text !== '' || this.model.addText !== ''; // typing over an empty field with nothing fires no input
    await typeOver(this.page, ADD_INPUT, text);
    if (event) this.model.typeAdd(text);
    else this.model.addText = text;
  }

  async submitAdd(via) {
    if (via === 'enter') await this.page.press('Enter'); // focus is in the Add field after typing
    else await clickOn(this.page, () => document.querySelector('.own-form:not(.own-rename) button[type=submit]'));
    this.model.submitAdd();
  }

  async openRename(key) {
    await clickOn(this.page, (i) => document.querySelector('.own-list').children[i]?.querySelector('.row-action'), this.rowIndex(key));
    await this.page.waitFor(() => document.querySelector('.own-rename input'), { timeout: 15000, message: 'Rename field not open' });
    assert.ok(this.model.openRename(key));
  }

  async typeRename(value) {
    const event = value !== '' || this.model.editing.value !== '';
    await typeOver(this.page, '.own-rename input', value);
    if (event) this.model.typeRename(value);
  }

  async submitRename(via) {
    if (via === 'enter') {
      await this.page.evaluate(() => document.querySelector('.own-rename input').focus());
      await this.page.press('Enter');
    } else {
      await clickOn(this.page, () => document.querySelector('.own-rename button[type=submit]'));
    }
    this.model.commitEdit();
  }

  async escape() {
    await this.page.evaluate(() => document.querySelector('.own-rename input').focus());
    await this.page.press('Escape');
    this.model.escape();
  }

  async reload() {
    await this.page.reload();
    await this.waitOffers();
    assert.deepEqual(await this.serverList(), this.model.server, 'server unchanged by a reload');
    this.model.reset();
  }

  // Fails the first offerings request with inject.method once (the route is removed after the save).
  async arm(inject) {
    const re = new RegExp(WRITE_RE.source);
    let left = 1;
    await this.page.route(re, async (req) => {
      if (req.method !== inject.method || left <= 0) return null;
      left -= 1;
      if (inject.variant === 'network') return { fail: true };
      if (inject.variant === 'after') {
        const path = new URL(req.url).pathname.slice('/api/v2'.length);
        await this.mock.api(req.method, path, { token: this.token, body: req.postData ? JSON.parse(req.postData) : undefined });
      }
      return { status: inject.status, body: inject.body };
    });
    return { re, fired: () => left === 0 };
  }

  waitSaveOutcome() {
    return this.page.waitFor(() => {
      if (location.pathname === '/admin/analytics') return 'success';
      const b = document.querySelector('.actions button.button');
      const e = document.querySelector('.actions .field-error');
      return b && e && b.textContent === 'Save and continue' && e.textContent !== '' ? 'fail' : null;
    }, { timeout: 30000, interval: 50, message: 'save did not finish' });
  }

  async save(inject, { final = false } = {}) {
    const sim = this.model.clone();
    const p = sim.save(inject);
    assert.notEqual(p.kind, 'noop', 'generator: Save with nothing to do');
    if (p.kind === 'disabled') {
      assert.equal((await this.page.evaluate(readScreen)).saveDisabled, true, 'Save is disabled');
      return 'disabled';
    }
    const before = offeringWrites(this.page).length;
    const route = inject && p.fired ? await this.arm(inject) : null;
    await clickOn(this.page, () => document.querySelector('.actions button.button'));
    if (p.kind === 'blocked') {
      this.model = sim;
      assert.deepEqual(offeringWrites(this.page).slice(before), [], 'a blocked Save sends nothing');
      return 'blocked';
    }
    const outcome = await this.waitSaveOutcome();
    if (route) {
      this.page.unroute(route.re);
      assert.ok(route.fired(), 'the injected failure was hit');
    }
    assert.ok(p.writes.every((w) => !w.includes('ph')), 'model: no request to an unnamed record');
    assert.deepEqual({ outcome, writes: offeringWrites(this.page).slice(before) }, { outcome: p.kind, writes: p.writes },
      'Save: outcome and exactly the needed requests, in order');
    const actual = await this.serverList();
    sim.resolve(actual);
    assert.deepEqual(actual, sim.server, 'server after Save');
    this.model = sim;
    if (outcome === 'success') {
      this.checkIntended(actual, p.intended);
      if (final) return outcome;
      if (this.r.chance(0.5)) {
        this.log.push('   ↳ analytics; back with "Edit what you offer"');
        // Wait for the chart to settle first, so the link is not hit mid-render.
        await this.page.waitFor(() => document.querySelector('a.col-link') && document.querySelector('.chart-area')
          && !document.querySelector('.chart-area .loading-line'), { timeout: 30000, message: 'analytics link, chart settled' });
        await clickOn(this.page, () => document.querySelector('a.col-link'));
      } else {
        this.log.push('   ↳ analytics; back with history.back()');
        await this.page.evaluate(() => history.back());
      }
      await this.waitOffers();
      this.model.reset();
    }
    return outcome;
  }

  // The server holds exactly the options ticked when the save (chain) started.
  checkIntended(actual, intended) {
    const titles = actual.map((o) => o.title);
    assert.deepEqual([...titles].sort(), intended.map((i) => i.title).sort(), 'server titles = the ticked options');
    const lower = titles.map((t) => t.trim().toLowerCase());
    assert.equal(new Set(lower).size, lower.length, `no duplicate titles on the server: ${JSON.stringify(titles)}`);
    for (const i of intended) {
      if (i.sid == null) continue;
      const rec = actual.find((o) => o.id === i.sid);
      assert.ok(rec && rec.title === i.title, `option #${i.sid} keeps its id as ${JSON.stringify(i.title)}: server ${JSON.stringify(actual)}`);
    }
  }

  async perform(a) {
    const m = () => this.model;
    switch (a.type) {
      case 'addNew': case 'addPool': case 'addExistingCase': case 'addBlocked':
        await this.typeAdd(a.title);
        await this.submitAdd(a.via);
        break;
      case 'untick': case 'retick': case 'tickOther':
        await this.clickRow(a.key, a.part);
        break;
      case 'renameFresh': case 'renameTaken':
        await this.openRename(a.key);
        await this.typeRename(a.title);
        await this.submitRename(a.via);
        if (a.type === 'renameTaken') assert.ok(m().editing, 'model: a taken title keeps Rename open');
        break;
      case 'escRename':
        await this.openRename(a.key);
        await this.typeRename(a.value);
        await this.escape();
        break;
      case 'renameFix': case 'renameSame':
        await this.typeRename(a.title ?? a.value);
        await this.submitRename(a.via);
        break;
      case 'escape':
        await this.escape();
        break;
      case 'save': case 'saveBlocked':
        await this.save(null);
        break;
      case 'saveFail':
        await this.save(a.inject);
        break;
      case 'reload':
        await this.reload();
        break;
      default:
        throw new Error(`unknown action ${a.type}`);
    }
    await this.expectScreen(a.label);
  }

  // Leaves the screen savable (no open Rename, no option FAIL_POOL rejects in this save, something to save)
  // and saves; the save must succeed.
  async finalize() {
    if (this.model.editing) {
      this.log.push('final: Esc in Rename');
      await this.escape();
      await this.expectScreen('final Esc');
    }
    for (let guard = 0; guard < 8; guard++) {
      if (this.model.clone().save(null).kind !== 'fail') break; // only FAIL_POOL fails without an injection
      const pool = this.model.items.find((i) => i.ticked && i.sid == null && i.title.includes('Pool'));
      const target = pool || this.model.items[0];
      this.log.push(`final: ${pool ? 'untick' : 'toggle twice (drops the resume)'} ${JSON.stringify(target.title)}`);
      await this.clickRow(target.key, 'box');
      if (!pool) await this.clickRow(target.key, 'box');
      await this.expectScreen('final cleanup');
    }
    if (this.model.saveDisabled()) {
      const title = freshTitle(this.r, this.model);
      this.log.push(`final: Add ${JSON.stringify(title)}`);
      await this.typeAdd(title);
      await this.submitAdd('click');
      await this.expectScreen('final Add');
    }
    this.log.push('final: Save');
    const outcome = await this.save(null, { final: true });
    assert.equal(outcome, 'success', 'the final Save succeeds');
    assert.deepEqual(this.page.consoleErrors, [], 'no console errors');
  }
}

async function runSequence(fresh, t, seed) {
  const r = rng(seed);
  const mobile = r.chance(0.25);
  const viewport = mobile ? { width: 375, height: 812, mobile: true } : { width: 1280, height: 900 };
  const { mock, page, login } = await fresh(t, { env: { FAIL_POOL: '1' }, viewport });
  const token = makeJwt(1);
  const initial = initialTitles(r);
  const place = await mock.seedPlace(token, `Fuzz Hotel ${seed.toString(36)}`, initial);
  const log = [`seed ${seed}: hotel #${place.id}, ${viewport.width}x${viewport.height}, saved ${JSON.stringify(initial)}`];
  const runner = new Runner({ page, mock, token, place, r, log });
  try {
    await login(token);
    await page.waitForPath('/admin/analytics', { timeout: 30000 }); // the company's one business (Р3)
    await page.goto(`${mock.base}/admin/hotels/${place.id}/offers`);
    await runner.waitOffers();
    runner.model = new Model(await runner.serverList());
    await runner.expectScreen('load');
    const n = r.range(6, 12);
    for (let k = 0; k < n; k++) {
      const a = chooseAction(runner.model, r);
      log.push(`${k + 1}. ${a.label}`);
      await runner.perform(a);
    }
    await runner.finalize();
  } catch (err) {
    err.message = `${err.message}\n\n  seed=${seed} (rerun: OFFERS_SEED=${seed} node --test tests/fuzz/offers-property.test.js)\n  ${log.join('\n  ')}`;
    throw err;
  }
}

e2eSuite('fuzz: offers screen property (model = screen = requests = server)', (fresh) => {
  const seeds = ONLY != null ? [ONLY] : Array.from({ length: SEQUENCES }, (_, i) => hashSeed(BASE_SEED, 'offers', i));
  seeds.forEach((seed, i) => {
    test(`sequence ${i + 1}/${seeds.length} (seed ${seed})`, { timeout: SEQUENCE_TIMEOUT }, (t) => runSequence(fresh, t, seed));
  });
});
