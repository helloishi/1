import { readToken, clearToken } from './auth.js';

const BASE = '/api/v2';

export class ApiError extends Error {
  constructor(status, body, path = '') {
    super(`API ${status}`);
    this.status = status; // 0 = network error
    this.body = body;
    this.path = path; // request path under /api/v2, e.g. "/places/12"
  }
  get isAuth() { return this.status === 401 || this.status === 403; }
}

let onAuthLost = () => {};
export function setAuthLostHandler(fn) { onAuthLost = fn; }

// `signal` (optional): an AbortSignal; an aborted request ends as a network error (status 0), as a lost connection
// does. Only the follow-up chat's "Stop waiting" uses it (the design spec accepted on 13 Nov 2026: the request is
// aborted, then the page checks GET /responses for a reply the backend may still store, backend 92/93).
// `keepalive` (optional, build 55-55 review): the request may outlive the page — only a mark held for Undo that is sent
// as the tab closes or hides (pagehide / visibilitychange), through the same PATCH /fact_checkings/:id.
export async function api(method, path, body, { signal, keepalive = false } = {}) {
  const token = readToken();
  if (!token) {
    onAuthLost(false);
    throw new ApiError(401, null, path);
  }

  const headers = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'omit',
      cache: 'no-store',
      // Never follow a redirect: it could lead outside /api/v2 (e.g. Devise → /users/sign_in).
      redirect: 'manual',
      signal,
      keepalive: !!keepalive,
    });
  } catch {
    throw new ApiError(0, null, path);
  }

  // A redirect instead of JSON means the server didn't accept the token.
  if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400)) {
    clearToken();
    onAuthLost(true);
    throw new ApiError(401, null, path);
  }

  let data = null;
  const text = await res.text().catch(() => '');
  if (text) {
    try { data = JSON.parse(text); } catch { data = null; }
  }

  if (res.status === 401 || res.status === 403) {
    clearToken();
    onAuthLost(true);
    throw new ApiError(res.status, data, path);
  }
  if (!res.ok) throw new ApiError(res.status, data, path);
  return { status: res.status, data };
}

// First message of a 422 body. Two shapes are in use: the Rails hash {"errors": {"title": ["can't be blank"]}}
// and the staging backend's list of full messages {"errors": ["Title can't be blank"]}.
export function fieldError(err, field) {
  const errors = err?.body?.errors;
  if (Array.isArray(errors)) return first(errors);
  if (errors && typeof errors === 'object') return first(errors[field]);
  return null;
}

const first = (v) => {
  const m = Array.isArray(v) ? v.find((x) => typeof x === 'string' && x.trim()) : typeof v === 'string' && v.trim() ? v : null;
  return m ?? null;
};
// Rails' humanize of an attribute, as its full messages put it in front: "place_id" -> "Place".
const human = (key) => {
  const s = String(key).replace(/_id$/, '').replace(/_/g, ' ').trim();
  return s ? s[0].toUpperCase() + s.slice(1) : '';
};

// Review C-2 / F-422 (29 Oct 2026): the first readable message of a 422 body, whatever its key, as a full message:
// a list's first message as it is; the hash's first key that holds one, "base" as it is and any other key with its
// name in front ("Place must exist", as Rails' full_messages); else a bare {"error": "…"} string. null when the
// body has nothing readable (only then does a screen fall back to its own general words).
export function anyError(err) {
  const body = err?.body;
  const errors = body?.errors;
  if (Array.isArray(errors) || typeof errors === 'string') {
    const m = first(errors);
    if (m) return m.trim();
  } else if (errors && typeof errors === 'object') {
    for (const [key, v] of Object.entries(errors)) {
      const m = first(v);
      if (!m) continue;
      return key === 'base' || !human(key) ? m.trim() : `${human(key)} ${m.trim()}`;
    }
  }
  return first(body?.error)?.trim() ?? null;
}
