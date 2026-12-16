// The air_jwt cookie: the only thing in the browser's storage (c:7, t:943). AI check's /admin/authorized page
// writes it (ai-connect/auth.js:3-21); London reads it and clears it only when the user presses Sign out (O-6).
// Its path stays /admin: London at /admin/london/ can read it there (spec §0, do not "align" with t:1392).

const COOKIE = 'air_jwt';

/** Exactly AI check's attributes (ai-connect/auth.js:4-9), so clearing hits the same cookie. */
const CLEAR_ATTRIBUTES = '; Path=/admin; Secure; SameSite=Lax; Max-Age=0';

/** The JWT, or null when there is none (ai-connect/auth.js:11-17). */
export function readToken(): string | null {
  for (const part of document.cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE) return rest.join('=') || null;
  }
  return null;
}

/** The one cookie write: on Sign out, before the form submits natively (ai-connect/auth.js:23-25, app.js:128-139). */
export function clearToken(): void {
  document.cookie = `${COOKIE}=${CLEAR_ATTRIBUTES}`;
}
