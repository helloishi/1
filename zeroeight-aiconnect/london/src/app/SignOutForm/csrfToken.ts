// The Rails CSRF token for the sign-out form, read the way AI check reads it (ai-connect/app.js:129, :137): only a
// real `csrf-token` meta counts, not an unfilled template placeholder. London's static index.html has none (B-10).

/** Unfilled server-template placeholders start with this, for example `__CSRF_TOKEN__`. */
const PLACEHOLDER_PREFIX = '__';

/** The page's CSRF token, or null when it has no real one. */
export function readCsrfToken(): string | null {
  const token = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content;
  if (token === undefined || token === '' || token.startsWith(PLACEHOLDER_PREFIX)) return null;
  return token;
}
