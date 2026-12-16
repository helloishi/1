// Minimal Chrome DevTools Protocol driver: zero dependencies, Node 24 global WebSocket.
// One headless Chrome per test file; each page lives in its own browser context (fresh cookies/storage).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { freePort } from '../helpers/mock.js';

export const CHROME_PATH = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const chromeFound = () => fs.existsSync(CHROME_PATH);
export const SKIP_REASON = `Google Chrome not found at "${CHROME_PATH}" (set CHROME_PATH to run e2e tests)`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// { scrollbars: true } keeps real, layout-taking scrollbars (default: hidden, as before).
export async function launchChrome({ scrollbars = false } = {}) {
  const port = await freePort();
  const userDataDir = await mkdtemp(path.join(os.tmpdir(), 'aiconnect-e2e-'));
  const proc = spawn(CHROME_PATH, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-sync',
    '--disable-background-networking', '--disable-component-update', '--disable-default-apps',
    '--disable-features=Translate,OptimizationHints,MediaRouter,AutofillServerCommunication',
    '--mute-audio', ...(scrollbars ? [] : ['--hide-scrollbars']), '--password-store=basic', '--use-mock-keychain',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] });

  let stderr = '';
  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Chrome did not start:\n${stderr}`)), 20000);
    proc.stderr.on('data', (d) => {
      stderr = (stderr + d).slice(-10000);
      const m = stderr.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.once('exit', (code) => { clearTimeout(timer); reject(new Error(`Chrome exited (${code}):\n${stderr}`)); });
  });

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener('open', resolve, { once: true });
    ws.addEventListener('error', () => reject(new Error('CDP websocket error')), { once: true });
  });
  return new Browser(proc, ws, userDataDir);
}

class Browser {
  constructor(proc, ws, userDataDir) {
    this.proc = proc;
    this.ws = ws;
    this.userDataDir = userDataDir;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Set();
    this.exited = new Promise((r) => (proc.exitCode !== null ? r() : proc.once('exit', r)));
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id !== undefined) {
        const p = this.pending.get(msg.id);
        if (!p) return;
        this.pending.delete(msg.id);
        if (msg.error) p.reject(new Error(`${p.method}: ${msg.error.message}`));
        else p.resolve(msg.result);
      } else {
        for (const fn of this.listeners) fn(msg);
      }
    });
    ws.addEventListener('close', () => {
      for (const p of this.pending.values()) p.reject(new Error('CDP connection closed'));
      this.pending.clear();
    });
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    const msg = { id, method, params };
    if (sessionId) msg.sessionId = sessionId;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject, method });
      this.ws.send(JSON.stringify(msg));
    });
  }

  async newPage({ width = 1280, height = 900, mobile = false } = {}) {
    const { browserContextId } = await this.send('Target.createBrowserContext', { disposeOnDetach: true });
    const { targetId } = await this.send('Target.createTarget', { url: 'about:blank', browserContextId });
    const { sessionId } = await this.send('Target.attachToTarget', { targetId, flatten: true });
    const page = new Page(this, sessionId, targetId, browserContextId);
    await page.init({ width, height, mobile });
    return page;
  }

  async close() {
    let timer;
    try {
      await Promise.race([this.send('Browser.close'), new Promise((r) => { timer = setTimeout(r, 3000); })]);
    } catch { /* already closing */ }
    clearTimeout(timer);
    const killer = setTimeout(() => this.proc.kill('SIGKILL'), 5000);
    await this.exited;
    clearTimeout(killer);
    // Chrome's crashpad handler outlives the browser at times and inherits its stderr; without this
    // the test process would wait for that pipe to close (seen: 10s to 5 min after the last test).
    this.proc.stderr?.destroy();
    try { this.ws.close(); } catch { /* ignore */ }
    await rm(this.userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

class Page {
  constructor(browser, sessionId, targetId, browserContextId) {
    Object.assign(this, { browser, sessionId, targetId, browserContextId });
    this.consoleErrors = []; // console.error + uncaught exceptions
    this.logErrors = []; // browser log entries (failed resource loads, CSP violations...)
    this.requests = []; // {url, method, headers, postData}
    this.waiters = new Set();
    this.routes = []; // {re, handler} for Fetch interception (test-side stubbing only)
    this.listener = (msg) => {
      if (msg.sessionId !== this.sessionId) return;
      this.onEvent(msg.method, msg.params);
      for (const w of this.waiters) w(msg.method, msg.params);
    };
    browser.listeners.add(this.listener);
  }

  send(method, params) { return this.browser.send(method, params, this.sessionId); }

  async init({ width, height, mobile }) {
    await Promise.all([
      this.send('Page.enable'), this.send('Runtime.enable'), this.send('Network.enable'), this.send('Log.enable'),
    ]);
    await this.setViewport(width, height, mobile);
  }

  onEvent(method, p) {
    if (method === 'Runtime.consoleAPICalled' && (p.type === 'error' || p.type === 'assert')) {
      this.consoleErrors.push(`console.${p.type}: ${p.args.map((a) => a.value ?? a.description ?? a.type).join(' ')}`);
    } else if (method === 'Runtime.exceptionThrown') {
      const d = p.exceptionDetails;
      this.consoleErrors.push(`exception: ${d.exception?.description || d.text}`);
    } else if (method === 'Log.entryAdded' && p.entry.level === 'error') {
      this.logErrors.push(`${p.entry.source}: ${p.entry.text} ${p.entry.url || ''}`.trim());
    } else if (method === 'Fetch.requestPaused') {
      this.handlePaused(p);
    } else if (method === 'Network.requestWillBeSent') {
      this.requests.push({ url: p.request.url, method: p.request.method, headers: p.request.headers, postData: p.request.postData ?? null });
    }
  }

  waitForEvent(name, timeout = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.waiters.delete(w); reject(new Error(`timeout waiting for ${name}`)); }, timeout);
      const w = (method, params) => {
        if (method !== name) return;
        clearTimeout(timer);
        this.waiters.delete(w);
        resolve(params);
      };
      this.waiters.add(w);
    });
  }

  // Stub responses: handler(request) returns {status, body[, type]} to fulfil, {fail: true} for a network
  // error, or null to pass through. Later routes win.
  unroute(re) { this.routes = this.routes.filter((r) => r.re !== re); }

  async route(re, handler) {
    this.routes.push({ re, handler });
    await this.send('Fetch.enable', { patterns: [{ urlPattern: '*', requestStage: 'Request' }] });
  }

  async handlePaused(p) {
    const route = [...this.routes].reverse().find((r) => r.re.test(p.request.url));
    const result = route ? await route.handler(p.request) : null;
    if (!result) return this.send('Fetch.continueRequest', { requestId: p.requestId }).catch(() => {});
    if (result.fail) return this.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'ConnectionRefused' }).catch(() => {});
    const body = typeof result.body === 'string' ? result.body : JSON.stringify(result.body);
    return this.send('Fetch.fulfillRequest', {
      requestId: p.requestId,
      responseCode: result.status ?? 200,
      responseHeaders: [{ name: 'Content-Type', value: result.type ?? 'application/json; charset=utf-8' }],
      body: Buffer.from(body).toString('base64'),
    }).catch(() => {});
  }

  // A phone (mobile: true) is also a touch screen: without touch emulation (pointer: coarse) and (hover: none)
  // would not match, and the page would think it has a mouse.
  async setViewport(width, height, mobile = false) {
    await this.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
    if (mobile || this.touch) {
      await this.send('Emulation.setTouchEmulationEnabled', mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
      this.touch = mobile;
    }
  }

  // Dates on screen follow the browser's zone: tests that assert "(GMT+3)" pin it to 'Europe/Moscow'.
  setTimezone(timezoneId) {
    return this.send('Emulation.setTimezoneOverride', { timezoneId });
  }

  async goto(url) {
    const loaded = this.waitForEvent('Page.loadEventFired');
    const res = await this.send('Page.navigate', { url });
    if (res.errorText) throw new Error(`navigate ${url}: ${res.errorText}`);
    await loaded;
  }

  async reload() {
    const loaded = this.waitForEvent('Page.loadEventFired');
    await this.send('Page.reload', { ignoreCache: true });
    await loaded;
  }

  // evaluate(fn, ...args) runs fn in the page with JSON-serialisable args; evaluate("expr") also works.
  async evaluate(fn, ...args) {
    const expression = typeof fn === 'function' ? `(${fn})(...${JSON.stringify(args)})` : fn;
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
    if (r.exceptionDetails) {
      throw new Error(`evaluate: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
    }
    return r.result.value;
  }

  // Polls fn in the page until it returns a truthy value. Survives navigations (context destroyed).
  async waitFor(fn, { timeout = 10000, interval = 100, message } = {}, ...args) {
    const end = Date.now() + timeout;
    let lastErr;
    while (Date.now() < end) {
      try {
        const v = await this.evaluate(fn, ...args);
        if (v) return v;
      } catch (e) { lastErr = e; }
      await sleep(interval);
    }
    const body = await this.text().catch(() => '<unavailable>');
    const url = await this.url().catch(() => '?');
    throw new Error(`${message || 'waitFor timed out'} after ${timeout}ms at ${url}${lastErr ? ` (last error: ${lastErr.message})` : ''}\n--- page text ---\n${body}`);
  }

  waitForText(text, opts = {}) {
    return this.waitFor((t) => document.body && document.body.innerText.includes(t),
      { message: `text "${text}" not found`, ...opts }, text);
  }

  waitForPath(re, opts = {}) {
    const src = re instanceof RegExp ? re.source : `^${String(re).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
    return this.waitFor((s) => new RegExp(s).test(location.pathname), { message: `path ${src} not reached`, ...opts }, src);
  }

  text() { return this.evaluate(() => (document.body ? document.body.innerText : '')); }
  url() { return this.evaluate(() => location.href); }

  // Finds an element (CSS selector, or visible text among clickable elements), scrolls it into view
  // and clicks it with real mouse events. Waits until it exists and is enabled.
  async click(target, { byText = false, exact = true, within = 'a, button, summary, label, [role="button"], input', timeout = 10000 } = {}) {
    const point = await this.waitFor((sel, isText, isExact, scope) => {
      const norm = (s) => s.replace(/\s+/g, ' ').trim();
      let el;
      if (isText) {
        el = [...document.querySelectorAll(scope)].find((e) => {
          const t = norm(e.innerText || e.value || '');
          return isExact ? t === sel : t.includes(sel);
        });
      } else {
        el = document.querySelector(sel);
      }
      if (!el || el.disabled) return null;
      el.scrollIntoView({ block: 'center', inline: 'center' });
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return null;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, { timeout, message: `clickable ${byText ? 'text' : 'selector'} "${target}" not found` }, target, byText, exact, within);
    const base = { x: point.x, y: point.y, button: 'left', clickCount: 1 };
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base });
  }

  clickText(text, opts = {}) { return this.click(text, { ...opts, byText: true }); }

  // A real mouse click at viewport coordinates (e.g. on a dialog backdrop).
  async clickAt(x, y) {
    const base = { x, y, button: 'left', clickCount: 1 };
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
    await this.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
    await this.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base });
  }

  // A finger tap at viewport coordinates (needs touch emulation, i.e. a page opened with mobile: true): the page
  // gets touch events and then a click with detail 1, as on a phone.
  async tapAt(x, y) {
    await this.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await this.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  // Moves the mouse to viewport coordinates without pressing (hover).
  async hoverAt(x, y) {
    await this.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  }

  // A real key press on the focused element: 'Enter', 'Escape', 'Tab', ' ', the four arrows, 'Home' or 'End';
  // `shift` (Shift+Enter, Shift+Tab) held with it.
  async press(key, { shift = false } = {}) {
    const keys = {
      Enter: { code: 'Enter', keyCode: 13, text: '\r' },
      Escape: { code: 'Escape', keyCode: 27 },
      Tab: { code: 'Tab', keyCode: 9 },
      ' ': { code: 'Space', keyCode: 32, text: ' ' },
      ArrowDown: { code: 'ArrowDown', keyCode: 40 },
      ArrowUp: { code: 'ArrowUp', keyCode: 38 },
      ArrowLeft: { code: 'ArrowLeft', keyCode: 37 },
      ArrowRight: { code: 'ArrowRight', keyCode: 39 },
      Home: { code: 'Home', keyCode: 36 },
      End: { code: 'End', keyCode: 35 },
    };
    const k = keys[key];
    if (!k) throw new Error(`press: unsupported key ${key}`);
    const base = { key, code: k.code, windowsVirtualKeyCode: k.keyCode, nativeVirtualKeyCode: k.keyCode, ...(shift ? { modifiers: 8 } : {}) };
    await this.send('Input.dispatchKeyEvent', { type: k.text ? 'keyDown' : 'rawKeyDown', ...base, ...(k.text ? { text: k.text } : {}) });
    await this.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  }

  async type(selector, text) {
    await this.waitFor((sel) => {
      const el = document.querySelector(sel);
      if (!el || el.disabled) return false;
      el.focus();
      return document.activeElement === el;
    }, { message: `input "${selector}" not focusable` }, selector);
    await this.send('Input.insertText', { text });
  }

  async getCookies() {
    const { cookies } = await this.send('Network.getAllCookies');
    return cookies;
  }

  async navigationHistory() {
    const { entries } = await this.send('Page.getNavigationHistory');
    return entries.map((e) => e.url);
  }

  async close() {
    this.browser.listeners.delete(this.listener);
    await this.browser.send('Target.disposeBrowserContext', { browserContextId: this.browserContextId }).catch(() => {});
  }
}
