// dom.js runs against a minimal fake document: enough to prove children become text nodes
// and are never parsed as HTML.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

class FakeNode {
  constructor() { this.childNodes = []; this.parentNode = null; }
  append(...nodes) {
    for (const n of nodes) {
      const node = n instanceof FakeNode ? n : new FakeText(String(n));
      node.parentNode = this;
      this.childNodes.push(node);
    }
  }
  replaceChildren(...nodes) { this.childNodes = []; this.append(...nodes); }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
}
class FakeText extends FakeNode {
  constructor(data) { super(); this.nodeType = 3; this.data = data; }
  get textContent() { return this.data; }
}
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
class FakeElement extends FakeNode {
  constructor(tag) {
    super();
    this.nodeType = 1;
    this.tagName = tag.toUpperCase();
    this.attributes = {};
    this.listeners = {};
    this.className = '';
    this.disabled = false;
    this.checked = false;
  }
  setAttribute(k, v) { this.attributes[k] = String(v); }
  getAttribute(k) { return this.attributes[k] ?? null; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  get children() { return this.childNodes.filter((c) => c instanceof FakeElement); }
  // Serializer mirrors the browser: text is escaped, so injection would only show up as real elements.
  get innerHTML() {
    return this.childNodes.map((c) => (c instanceof FakeElement ? c.outerHTML : escapeHtml(c.data))).join('');
  }
  get outerHTML() {
    const tag = this.tagName.toLowerCase();
    const attrs = Object.entries(this.attributes).map(([k, v]) => ` ${k}="${escapeHtml(v)}"`).join('');
    const cls = this.className ? ` class="${escapeHtml(this.className)}"` : '';
    return `<${tag}${cls}${attrs}>${this.innerHTML}</${tag}>`;
  }
}

globalThis.Node = FakeNode;
globalThis.document = {
  createElement: (tag) => new FakeElement(tag),
  createElementNS: (ns, tag) => Object.assign(new FakeElement(tag), { namespaceURI: ns }),
  createTextNode: (data) => new FakeText(data),
};

const { h, svg, replace, skeleton } = await import('../../ai-connect/dom.js');

const PAYLOADS = [
  '<img src=x onerror="alert(1)">',
  '<script>alert(1)</script>',
  '"><svg onload=alert(1)>',
  '&lt;b&gt;already escaped&lt;/b&gt;',
];

describe('dom.h / replace: text-only insertion', () => {
  for (const p of PAYLOADS) {
    test(`child string stays a text node: ${p}`, () => {
      const el = h('p', null, p);
      assert.equal(el.children.length, 0, 'no element children created');
      assert.equal(el.childNodes.length, 1);
      assert.equal(el.childNodes[0].nodeType, 3);
      assert.equal(el.textContent, p);
      assert.ok(!el.innerHTML.includes('<'), `serialized HTML has no raw tag: ${el.innerHTML}`);
    });
  }

  test('nested arrays, numbers and nullish children', () => {
    const el = h('ul', null, [h('li', null, 'a'), [null, false, undefined, 0, ['<i>b</i>']]]);
    assert.equal(el.children.length, 1);
    assert.equal(el.childNodes.length, 3);
    assert.equal(el.textContent, 'a0<i>b</i>');
  });

  test('replace() clears and inserts text-only', () => {
    const el = h('div', null, h('span', null, 'old'));
    replace(el, '<b>new</b>', h('em', null, 'x'));
    assert.equal(el.childNodes.length, 2);
    assert.equal(el.childNodes[0].nodeType, 3);
    assert.equal(el.childNodes[0].data, '<b>new</b>');
    assert.equal(el.children[0].tagName, 'EM');
  });

  test('props: class, listeners, boolean attrs, skipped falsy', () => {
    const fn = () => {};
    const el = h('button', { class: 'button', onclick: fn, 'data-nav': true, hidden: false, title: null, 'aria-label': '<x>' });
    assert.equal(el.className, 'button');
    assert.deepEqual(el.listeners.click, [fn]);
    assert.equal(el.getAttribute('data-nav'), '');
    assert.equal(el.getAttribute('hidden'), null);
    assert.equal(el.getAttribute('title'), null);
    assert.equal(el.getAttribute('aria-label'), '<x>', 'attribute values are set verbatim (escaped by the browser)');
  });

  test('non-string property values set the DOM property (disabled: true)', () => {
    const el = h('button', { disabled: true });
    assert.equal(el.disabled, true);
  });

  test('skeleton renders N rows with aria-busy', () => {
    const el = skeleton(3, 'skeleton-card');
    assert.equal(el.children.length, 3);
    assert.equal(el.getAttribute('aria-busy'), 'true');
    assert.match(el.className, /skeleton-card/);
  });
});

describe('dom.svg: chart elements', () => {
  test('creates SVG-namespaced elements with string attributes and listeners', () => {
    let clicked = 0;
    const el = svg('circle', { cx: 10, cy: 20.5, r: 6, class: 'dot', onclick: () => { clicked += 1; } });
    assert.equal(el.namespaceURI, 'http://www.w3.org/2000/svg');
    assert.equal(el.getAttribute('cx'), '10');
    assert.equal(el.getAttribute('cy'), '20.5');
    assert.equal(el.getAttribute('class'), 'dot');
    el.listeners.click[0]();
    assert.equal(clicked, 1);
  });

  for (const p of PAYLOADS) {
    test(`svg text child stays a text node: ${p}`, () => {
      const el = svg('text', { x: 0, y: 0 }, p);
      assert.equal(el.children.length, 0);
      assert.equal(el.textContent, p);
      assert.ok(!el.innerHTML.includes('<'));
    });
  }
});
