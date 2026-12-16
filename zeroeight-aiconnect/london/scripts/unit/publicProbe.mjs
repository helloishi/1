// Not a test file: scripts/unit/publicMode.test.mjs runs it in a child Node (with register.mjs, and LONDON_PUBLIC=1 or
// not), because src/config.ts is read once per process. It stands in a recording `document.cookie` and `fetch`, sends
// three API calls through the real client (200, 401, an opaque redirect) and prints what happened as one JSON line.
const cookie = { reads: 0, writes: 0 };
Object.defineProperty(globalThis, 'document', {
  value: {
    get cookie() {
      cookie.reads += 1;
      return 'air_jwt=probe-token';
    },
    set cookie(_value) {
      cookie.writes += 1;
    },
  },
});

const ANSWERS = {
  '/points': { status: 200, body: '[{"id":1}]' },
  '/questions': { status: 401, body: '{"error":"Please sign in again"}' },
  '/llms': { opaqueRedirect: true },
};
const calls = [];
globalThis.fetch = async (url, init) => {
  calls.push({ url, headers: init.headers, credentials: init.credentials, cache: init.cache, redirect: init.redirect });
  const answer = ANSWERS[new URL(url, 'http://page.test').pathname.replace(/^.*\/api\/v2/, '')];
  if (answer.opaqueRedirect) return { type: 'opaqueredirect', status: 0, ok: false, text: async () => '' };
  return new Response(answer.body, { status: answer.status, headers: { 'Content-Type': 'application/json' } });
};

const config = await import('../../src/config.ts');
const session = await import('../../src/auth/session.ts');
const { apiGet } = await import('../../src/api/client.ts');

const readsAtStart = cookie.reads;
const results = {};
for (const path of ['/points', '/questions', '/llms']) {
  try {
    results[path] = { ok: await apiGet(path) };
  } catch (error) {
    results[path] = { kind: error.kind, status: error.status };
  }
  results[path].session = session.getSession();
}
session.markSessionExpired();

console.log(JSON.stringify({
  config: {
    PUBLIC_MODE: config.PUBLIC_MODE,
    API_BASE: config.API_BASE,
    BASE: config.BASE,
    SERVICE_PANEL_ENABLED: config.SERVICE_PANEL_ENABLED,
  },
  readsAtStart,
  cookie,
  calls,
  results,
  sessionAtEnd: session.getSession(),
}));
