// The only module that sends requests (lint-enforced). API calls are GET only, with the Bearer JWT, no cookies, no
// HTTP cache, never following a redirect, at most MAX_PARALLEL_REQUESTS at once. It copies AI check's proven client
// (ai-connect/api.js:20-66). Spec §5.1; c:4-25, t:942. The public build (config PUBLIC_MODE) sends the same requests to
// another origin's API with no token: it never reads the cookie, and a 401, 403 or redirect is an ordinary http error.

import { markSessionExpired } from '../auth/session';
import { readToken } from '../auth/token';
import { API_BASE, BASE, MAX_PARALLEL_REQUESTS, PUBLIC_MODE } from '../config';
import { createTaskQueue } from '../lib/concurrency';
import { ApiError } from './errors';

export interface RequestOptions {
  /** TanStack Query's signal: an aborted request is cancelled, and dropped if it is still queued. */
  signal?: AbortSignal;
}

/** One queue for every API call, so a landmark's 1 + Q + N requests go out four at a time (spec §5.4). */
const apiQueue = createTaskQueue(MAX_PARALLEL_REQUESTS);

/**
 * GET `/api/v2{path}` and resolve to the parsed JSON. Without a token nothing is sent: the session is marked
 * expired and an auth error is thrown (spec §5.1). The public build sends it without one.
 */
export async function apiGet(path: string, { signal }: RequestOptions = {}): Promise<unknown> {
  assertSafePath(path);
  if (PUBLIC_MODE) return apiQueue.run(() => requestApi(path, null, signal), signal);
  const token = readToken();
  if (token === null) throw expireSession(path, 401);
  return apiQueue.run(() => requestApi(path, token, signal), signal);
}

/**
 * GET one of our own JSON files under the base path, e.g. 'geo/manifest.json'. No token and no queue: it is a
 * static file next to the page, revalidated by ETag (spec §6.2, §9.5).
 */
export async function getStaticJson(
  file: string,
  { signal }: RequestOptions = {},
): Promise<unknown> {
  const path = `/${file}`;
  assertSafePath(path);
  const response = await send(path, BASE + file, {
    credentials: 'omit',
    redirect: 'error',
    signal,
  });
  return readJsonBody(path, response, signal);
}

// ---------------------------------------------------------------- the API request

/** `token` null: the public build's request, with no Authorization (a CORS-safelisted GET, so no preflight). */
async function requestApi(
  path: string,
  token: string | null,
  signal: AbortSignal | undefined,
): Promise<unknown> {
  const response = await send(path, API_BASE + path, {
    method: 'GET',
    headers:
      token === null
        ? { Accept: 'application/json' }
        : { Authorization: `Bearer ${token}`, Accept: 'application/json' }, // c:14-16
    credentials: 'omit',
    cache: 'no-store',
    // Never follow a redirect: it could lead outside /api/v2 (Devise → /users/sign_in).
    redirect: 'manual',
    signal,
  });

  // A redirect instead of JSON means the server did not accept the token. Public: the server refused the request,
  // an http error like any other (an opaque redirect reports status 0; it is not a network failure, so 302).
  if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)) {
    if (PUBLIC_MODE) {
      throw new ApiError('http', response.status === 0 ? 302 : response.status, path);
    }
    throw expireSession(path, response.status);
  }
  if (!PUBLIC_MODE && (response.status === 401 || response.status === 403)) {
    throw expireSession(path, response.status);
  }
  return readJsonBody(path, response, signal);
}

/** Switches the app to "session expired" and returns the auth error to throw; the cookie is left alone (O-6). */
function expireSession(path: string, status: number): ApiError {
  markSessionExpired();
  // An opaque redirect hides its status and reports 0, which would read as a network failure: report it as 401.
  return new ApiError('auth', status === 0 ? 401 : status, path);
}

// ---------------------------------------------------------------- shared steps

/** fetch, with a network failure turned into ApiError and an abort passed on as an abort (cancellation). */
async function send(path: string, url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError('network', 0, path);
  }
}

/** The body as JSON. Non-2xx → http error with the parsed body; a 2xx body that is not JSON → http error. */
async function readJsonBody(
  path: string,
  response: Response,
  signal?: AbortSignal,
): Promise<unknown> {
  let text: string;
  try {
    text = await response.text();
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError('network', 0, path);
  }

  const parsed = parseJson(text);
  if (!response.ok) {
    throw new ApiError('http', response.status, path, parsed.ok ? parsed.value : null);
  }
  if (!parsed.ok) throw new ApiError('http', response.status, path);
  return parsed.value;
}

function parseJson(text: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false };
  }
}

/** Only a path under our own base: starts with '/', with no scheme and no '..' (spec §5.1). */
function assertSafePath(path: string): void {
  if (!path.startsWith('/') || path.includes('://') || path.includes('..')) {
    throw new TypeError(`Unsafe request path: ${path}`);
  }
}
