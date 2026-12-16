// Spawns mock/server.js on a free port and gives tests a tiny API client, JWT factory and seeding helpers.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SERVER = path.join(ROOT, 'mock', 'server.js');
export const API = '/api/v2';
const SECRET = 'dev-secret';

export function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

const b64url = (s) => Buffer.from(s).toString('base64url');

// HS256 JWT exactly like the mock's /dev/login issues: {sub, company_id, iat, exp}.
export function makeJwt(companyId, { iat, exp, secret = SECRET, extra = {} } = {}) {
  const now = Math.floor(Date.now() / 1000);
  iat ??= now;
  exp ??= iat + 24 * 3600;
  const head = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ sub: '4', company_id: companyId, iat, exp, ...extra }));
  const sig = crypto.createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

export const expiredJwt = (companyId = 1) => {
  const now = Math.floor(Date.now() / 1000);
  return makeJwt(companyId, { iat: now - 25 * 3600, exp: now - 3600 });
};

export async function startMock(env = {}) {
  const port = await freePort();
  const child = spawn(process.execPath, [SERVER], {
    env: { ...process.env, PORT: String(port), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  const onData = (d) => { log = (log + d).slice(-20000); };
  child.stdout.on('data', onData);
  child.stderr.on('data', onData);

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`mock did not start:\n${log}`)), 10000);
    const check = () => { if (log.includes('ai-connect mock on')) { clearTimeout(timer); resolve(); } };
    child.stdout.on('data', check);
    child.once('exit', (code) => { clearTimeout(timer); reject(new Error(`mock exited (${code}):\n${log}`)); });
  });

  // localhost (not 127.0.0.1): Chrome accepts Secure cookies on http://localhost.
  const base = `http://localhost:${port}`;
  const exited = new Promise((r) => child.once('exit', r));

  async function api(method, p, { token, body, headers = {} } = {}) {
    const h = { Accept: 'application/json', ...headers };
    if (token) h.Authorization = `Bearer ${token}`;
    if (body !== undefined) h['Content-Type'] = 'application/json';
    const res = await fetch(base + API + p, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = text; }
    return { status: res.status, data, headers: res.headers };
  }

  const expect = (r, statuses, what) => {
    if (!statuses.includes(r.status)) throw new Error(`${what} -> ${r.status} ${JSON.stringify(r.data)}`);
    return r.data;
  };

  // POST /offerings; the mock auto-creates 3 questions for it unless the title contains "noq".
  async function seedOffering(token, placeId, title) {
    const r = await api('POST', '/offerings', { token, body: { offering: { title, place_id: placeId } } });
    return expect(r, [201], `seedOffering(${title})`);
  }

  // POST /places (200 when it already exists, 201 when new) + one offering per title.
  async function seedPlace(token, title, offeringTitles = ['Gym']) {
    const r = await api('POST', '/places', { token, body: { place: { title, category_id: 1, notes: '' } } });
    const place = expect(r, [200, 201], `seedPlace(${title})`);
    for (const t of offeringTitles) await seedOffering(token, place.id, t);
    return place;
  }

  // Review C-5: the contract defines no params for GET /offerings or GET /questions (the mock ignores any), so a
  // place's offerings and an offering's questions are picked here, from the company's whole list, as the frontend does.
  async function offeringsOf(token, placeId) {
    return expect(await api('GET', '/offerings', { token }), [200], 'offeringsOf').filter((o) => o.place_id === placeId);
  }
  async function questionsFor(token, offeringId) {
    return expect(await api('GET', '/questions', { token }), [200], 'questionsFor').filter((q) => q.offering_id === offeringId);
  }

  // GET /analytics_data.json?place_id=&question_id=&llm_id= (returns the raw {status,data}).
  function analytics(token, placeId, questionId, llmId) {
    const qs = new URLSearchParams({ place_id: placeId, question_id: questionId, llm_id: llmId });
    return api('GET', `/analytics_data.json?${qs}`, { token });
  }

  async function stop() {
    if (child.exitCode === null && child.signalCode === null) {
      child.kill('SIGTERM');
      const t = setTimeout(() => child.kill('SIGKILL'), 3000);
      await exited;
      clearTimeout(t);
    }
  }

  return { port, base, api, seedPlace, seedOffering, offeringsOf, questionsFor, analytics, stop, log: () => log };
}
