// Minimal browser globals for unit-testing the frontend modules in Node.
// document.cookie behaves like a (single-path) cookie jar: the setter parses attributes,
// Max-Age<=0 deletes, the getter returns "a=1; b=2". Every raw write is recorded.

export function installCookieJar({ protocol = 'http:' } = {}) {
  const jar = new Map();
  const writes = [];
  const doc = globalThis.document ?? {};
  Object.defineProperty(doc, 'cookie', {
    configurable: true,
    get() { return [...jar].map(([k, v]) => `${k}=${v.value}`).join('; '); },
    set(raw) {
      writes.push(raw);
      const [pair, ...attrParts] = raw.split(';');
      const eq = pair.indexOf('=');
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      const attrs = {};
      for (const a of attrParts) {
        const [k, ...v] = a.trim().split('=');
        attrs[k.toLowerCase()] = v.length ? v.join('=') : true;
      }
      if (attrs['max-age'] !== undefined && Number(attrs['max-age']) <= 0) jar.delete(name);
      else jar.set(name, { value, attrs });
    },
  });
  globalThis.document = doc;
  globalThis.location = { protocol };
  return { jar, writes, setProtocol: (p) => { globalThis.location.protocol = p; } };
}
