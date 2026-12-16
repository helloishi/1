// Shared helpers for the property / fuzz suites in tests/fuzz (not a test file: no .test.js suffix).
// Seeded PRNG (mulberry32), real mouse/keyboard input over CDP, and in-page checks (layout, DOM safety).

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export { sleep };

// ------------------------------------------------------------------ PRNG

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// FNV-1a over numbers and strings: derives stable per-sequence / per-case seeds from a base seed.
export function hashSeed(...parts) {
  let h = 0x811c9dc5;
  for (const part of parts) {
    for (const ch of String(part)) h = Math.imul(h ^ ch.codePointAt(0), 0x01000193) >>> 0;
    h = Math.imul(h ^ 0x2f, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// FUZZ_SEED overrides the default base seed of every suite (decimal or 0x-hex).
export function baseSeed(fallback) {
  const env = process.env.FUZZ_SEED;
  if (env === undefined || env === '') return fallback >>> 0;
  const n = Number(env);
  if (!Number.isFinite(n)) throw new Error(`FUZZ_SEED must be a number, got "${env}"`);
  return n >>> 0;
}

// Small random toolkit over one PRNG.
export function rng(seed) {
  const next = mulberry32(seed);
  const r = {
    seed,
    next,
    int: (n) => Math.floor(next() * n), // 0..n-1
    range: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)), // lo..hi
    chance: (p) => next() < p,
    pick: (list) => list[Math.floor(next() * list.length)],
    shuffle: (list) => {
      const a = [...list];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    // [[value, weight], ...] → value; zero weights are never picked.
    weighted: (pairs) => {
      const live = pairs.filter(([, w]) => w > 0);
      const total = live.reduce((s, [, w]) => s + w, 0);
      let x = next() * total;
      for (const [v, w] of live) {
        x -= w;
        if (x < 0) return v;
      }
      return live[live.length - 1][0];
    },
  };
  return r;
}

// ------------------------------------------------------------------ real input over CDP

// Marks the element returned by `finder` (runs in the page) with data-fuzz-click; throws if none.
export async function mark(page, finder, ...args) {
  const expr = `(() => {
    document.querySelectorAll('[data-fuzz-click]').forEach((e) => e.removeAttribute('data-fuzz-click'));
    const el = (${finder})(...${JSON.stringify(args)});
    if (!el) return false;
    el.setAttribute('data-fuzz-click', '1');
    return true;
  })()`;
  const ok = await page.evaluate(expr);
  if (!ok) throw new Error(`mark: no element for ${String(finder).slice(0, 160)} ${JSON.stringify(args).slice(0, 200)}`);
}

export async function mouseClick(page, x, y) {
  const base = { x, y, button: 'left', clickCount: 1 };
  await page.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...base });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...base });
}

// Real mouse click on the marked element, once it is enabled, visible and actually hit at its centre
// (nothing on top of it, e.g. a sticky footer).
export async function clickMarked(page, { timeout = 15000 } = {}) {
  const point = await page.waitFor(() => {
    const el = document.querySelector('[data-fuzz-click]');
    if (!el || el.disabled) return null;
    el.scrollIntoView({ block: 'center', inline: 'center' });
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    if (!hit || !(hit === el || el.contains(hit))) return null;
    return { x, y };
  }, { timeout, message: 'marked element is not clickable' });
  await mouseClick(page, point.x, point.y);
}

export async function clickOn(page, finder, ...args) {
  await mark(page, finder, ...args);
  await clickMarked(page);
}

export async function pressBackspace(page) {
  const base = { key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8, nativeVirtualKeyCode: 8 };
  await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...base });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}

// Focuses the input, selects its content and types `text` over it (real input events).
// An empty `text` deletes the selection with Backspace.
export async function typeOver(page, selector, text, { timeout = 15000 } = {}) {
  await page.waitFor((sel) => {
    const el = document.querySelector(sel);
    if (!el || el.disabled) return false;
    el.focus();
    el.select();
    return document.activeElement === el;
  }, { timeout, message: `input "${selector}" not focusable` }, selector);
  if (text === '') {
    const empty = await page.evaluate((sel) => document.querySelector(sel).value === '', selector);
    if (!empty) await pressBackspace(page);
  } else {
    await page.send('Input.insertText', { text });
  }
}

// ------------------------------------------------------------------ in-page checks (self-contained functions)

// Horizontal overflow at the current viewport. With mobile emulation a too-wide page widens the layout
// viewport, so the device width is the reference (same rule as tests/e2e/quality.test.js).
export function layoutProblems() {
  const problems = [];
  const vw = Math.min(window.innerWidth, screen.width, window.visualViewport?.width || Infinity);
  if (window.innerWidth > vw) problems.push(`layout viewport widened to ${window.innerWidth}px (content wider than ${vw}px)`);
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  if (sw > vw) problems.push(`horizontal scroll: scrollWidth ${sw} > viewport ${vw}`);
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('svg') && el.tagName.toLowerCase() !== 'svg') continue; // chart internals scale with the svg
    const r = el.getBoundingClientRect();
    if (r.width && r.right > vw + 0.5 && getComputedStyle(el).overflowX === 'visible') {
      const cls = el.className?.baseVal ?? el.className;
      problems.push(`element overflows the viewport: <${el.tagName.toLowerCase()} class="${cls}"> right=${Math.round(r.right)}`);
      break;
    }
  }
  const dialog = document.querySelector('dialog[open]');
  if (dialog) {
    const r = dialog.getBoundingClientRect();
    if (r.left < -0.5 || r.right > vw + 0.5) problems.push(`dialog outside the viewport: ${Math.round(r.left)}..${Math.round(r.right)}`);
    if (dialog.scrollWidth > dialog.clientWidth + 1) problems.push(`dialog scrolls sideways: ${dialog.scrollWidth} > ${dialog.clientWidth}`);
  }
  return problems;
}

// Elements that only API text could have created if it went through innerHTML.
export function domSafety() {
  const count = (sel) => document.querySelectorAll(sel).length;
  let inlineHandlers = 0;
  for (const el of document.querySelectorAll('*')) {
    for (const a of el.attributes) if (/^on/i.test(a.name)) inlineHandlers += 1;
  }
  return {
    img: count('img'),
    script: count('script'),
    iframe: count('iframe, frame, object, embed'),
    style: count('body style, body link'),
    foreign: count('svg foreignObject, svg image, svg script, svg a'),
    jsLinks: [...document.querySelectorAll('a[href]')].filter((a) => /^\s*javascript:/i.test(a.getAttribute('href'))).length,
    inlineHandlers,
    xss: window.__xss === undefined ? 0 : 1,
  };
}

// Header of a signed-in screen: brand, "Back to start" (deep screens), the Sign out form.
export function headerState() {
  const header = document.querySelector('header.header');
  if (!header) return null;
  const back = [...header.querySelectorAll('a')].find((a) => a.textContent.trim() === 'Back to start');
  const form = header.querySelector('form.signout');
  const button = form?.querySelector('button[type=submit]');
  return {
    brand: header.querySelector('.brand')?.textContent ?? null,
    back: back ? back.getAttribute('href') : null,
    signOut: form ? { action: form.getAttribute('action'), method: form.getAttribute('method'), button: button?.textContent ?? null,
      method_: form.querySelector('input[name="_method"]')?.value ?? null } : null,
  };
}
