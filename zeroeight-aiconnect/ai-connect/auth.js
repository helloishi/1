// JWT in a cookie is the only thing the frontend ever stores.

const COOKIE = 'air_jwt';
const PATH = '/admin';
const DEFAULT_MAX_AGE = 24 * 60 * 60;

function attrs(maxAge) {
  return `; Path=${PATH}; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

export function readToken() {
  for (const part of document.cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE) return rest.join('=') || null;
  }
  return null;
}

export function writeToken(token, maxAge) {
  document.cookie = `${COOKIE}=${token}${attrs(maxAge)}`;
}

export function clearToken() {
  document.cookie = `${COOKIE}=${attrs(0)}`;
}

export function looksLikeJwt(token) {
  if (typeof token !== 'string') return false;
  const parts = token.split('.');
  // Three non-empty parts (spec). Base64url characters only (RFC 7519): anything else, like ';',
  // would write extra cookie attributes, and the contract allows storing nothing but the JWT.
  return parts.length === 3 && parts.every((p) => p.length > 0) && /^[\w\-.]+$/.test(token);
}

// Reads exp without verifying the signature: the server is the authority, this only avoids a dead cookie.
export function readExp(token) {
  try {
    const b64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '=')));
    return typeof payload?.exp === 'number' ? payload.exp : null;
  } catch {
    return null;
  }
}

// Returns true when the token from the URL was accepted and stored.
export function acceptToken(token) {
  if (!looksLikeJwt(token)) return false;
  const now = Math.floor(Date.now() / 1000);
  const exp = readExp(token);
  if (exp !== null && exp <= now) return false;
  writeToken(token, exp !== null ? exp - now : DEFAULT_MAX_AGE);
  return true;
}
