// The one error type of the API layer. Modules never throw strings; UI states come from query status and these
// kinds. Spec §5.1, §9.3; modelled on ai-connect/api.js:5-13.

/**
 * - `auth`: no token, a 401/403, or a redirect (Devise sends a refused token to /users/sign_in). Never retried.
 * - `network`: the request never got an answer (status 0). Retried once.
 * - `http`: any other non-2xx, or a 2xx body that is not the expected JSON. Retried once only for 5xx.
 */
export type ApiErrorKind = 'auth' | 'network' | 'http';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  /** HTTP status; 0 for a network failure. */
  readonly status: number;
  /** The parsed JSON body, or null. */
  readonly body: unknown;
  /** The request path, e.g. '/points' or '/geo/manifest.json'. */
  readonly path: string;

  constructor(kind: ApiErrorKind, status: number, path: string, body: unknown = null) {
    super(`${kind} ${String(status)} ${path}`);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
    this.path = path;
    this.body = body;
  }
}

function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function isAuthError(error: unknown): boolean {
  return isApiError(error) && error.kind === 'auth';
}

/** A 404: for /analytics_data/{id}.json this means "no analysis yet", a state, not a failure (spec §5.7.1). */
export function isNotFound(error: unknown): boolean {
  return isApiError(error) && error.kind === 'http' && error.status === 404;
}

/** Network failures and 5xx are worth one more try; auth and other 4xx are not (spec §5.6). */
export function isRetryable(error: unknown): boolean {
  if (!isApiError(error)) return false;
  return error.kind === 'network' || (error.kind === 'http' && error.status >= 500);
}
