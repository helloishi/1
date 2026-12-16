// Whether the user is signed in, signed out or has an expired session (spec §3). The API client reports auth
// failures here; nothing else decides it. London never clears the cookie on a 401 (O-6): only Sign out does.
// Refs: c:11-25, ai-connect/api.js:47-64. The public build (config PUBLIC_MODE) has no account: it is `signedIn` from
// the start, meaning "requests are sent", never reads the cookie, and never ends.

import { PUBLIC_MODE } from '../config';
import { createEmitter } from '../lib/emitter';
import { createStore } from '../lib/store';
import { clearToken, readToken } from './token';

/**
 * - `signedIn`: an air_jwt cookie was found; requests are sent. Always, in the public build.
 * - `signedOut`: no cookie at start; no request is ever sent.
 * - `expired`: the API refused the token (401, 403, a redirect) or the cookie vanished mid-session.
 */
export type SessionState = 'signedIn' | 'signedOut' | 'expired';

const session = createStore<SessionState>(
  PUBLIC_MODE || readToken() !== null ? 'signedIn' : 'signedOut',
);
const sessionEnd = createEmitter();

export const getSession = session.get;
export const subscribeSession = session.subscribe;

/** Runs when the session ends, by expiry or Sign out; the app discards its API data here (spec §5.6). */
export const onSessionEnd = sessionEnd.subscribe;

/** Called by the API client on any auth failure while signed in. The public build has no session to end. */
export function markSessionExpired(): void {
  if (PUBLIC_MODE || session.get() !== 'signedIn') return;
  session.set('expired');
  sessionEnd.emit();
}

/**
 * The Sign out form's submit handler: clears air_jwt first, then lets the form post natively (c:21-25, O-6).
 * The visible state stays as it is: re-rendering would remove the form mid-submit and cancel the post.
 */
export function signOut(): void {
  clearToken();
  sessionEnd.emit();
}
