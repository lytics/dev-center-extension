/** A Lytics API answer other than success, with the status and the API's own error code or message. */
export class LyticsApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = 'LyticsApiError';
    this.status = status;
    this.code = code;
  }
}

export interface RequestOptions {
  signal?: AbortSignal;
}

export type JsonRecord = Record<string, unknown>;

export const isRecord = (value: unknown): value is JsonRecord =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const asString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value : undefined;

// The API sends some numbers as strings (httpstatus, httpfailures)
export const asNumber = (value: unknown): number | undefined => {
  if (typeof value === 'number') return Number.isFinite(value) ? value : undefined;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
};

export const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    return undefined;
  }
};

/**
 * Lytics answers 403 "No token", on every route, for a token it has no record of: one that was deleted, or
 * mistyped. Unlike other 403s, that isn't a missing permission: Lytics didn't accept the token.
 */
export const isUnknownToken = (error: unknown): boolean =>
  error instanceof LyticsApiError && error.status === 403 && /\bno token\b/i.test(error.message);

/** v1 endpoints answer errors as `{ status, message }`. */
export const readV1Message = (body: unknown): string | undefined =>
  isRecord(body) ? asString(body.message) : undefined;

/**
 * Headers for a call made with an API token. Lytics reads the token from the Authorization header as is.
 * It also takes one in the query string, but the extension never puts a token in a URL.
 */
export const tokenHeaders = (token: string): Record<string, string> => ({ Authorization: token });
