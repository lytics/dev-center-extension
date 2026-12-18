import {
  asNumber,
  asString,
  isRecord,
  isUnknownToken,
  LyticsApiError,
  readJson,
  readV1Message,
  RequestOptions,
  tokenHeaders,
} from '@root/src/pages/sidepanel/api/lyticsApi';
import { LYTICS_API_URL } from '@root/src/shared/lyticsUrls';
import { ContentDocument, ContentRecommendation } from '@root/src/shared/models/contentModel';

export { LyticsApiError };

/** How many recommendations to ask for. */
export const RECOMMENDATION_LIMIT = 10;

export type ContentDocumentResult = { status: 'found'; document: ContentDocument } | { status: 'not-found' };

/** Why recommendations couldn't be shown, from the API's answer. */
export type RecommendationProblem =
  | 'not-enabled'
  | 'unauthorized'
  | 'model-not-ready'
  | 'rate-limited'
  | 'unknown-account'
  | 'failed';

/** Why a page's document couldn't be shown, from the API's answer. */
export type DocumentProblem = 'unsupported-url' | 'unknown-account' | 'failed';

/** Why Lytics didn't analyze a page, from the API's answer. */
export type AnalyzeProblem = 'unsupported-url' | 'not-enabled' | 'rejected' | 'no-permission' | 'refused' | 'failed';

const asBoolean = (value: unknown): boolean => value === true || value === 'true';

const asNumberMap = (value: unknown): Record<string, number> => {
  if (!isRecord(value)) return {};
  const result: Record<string, number> = {};
  for (const [key, entry] of Object.entries(value)) {
    const parsed = asNumber(entry);
    if (parsed !== undefined) result[key] = parsed;
  }
  return result;
};

const withPositiveWeights = (weights: Record<string, number>): Record<string, number> =>
  Object.fromEntries(Object.entries(weights).filter(([, weight]) => weight > 0));

const asStringList = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string' && entry !== '') : [];

/**
 * The page address Lytics looks documents up by: scheme, host and path. Lytics ignores the query string
 * and fragment, and they can hold personal data, so they are not sent.
 *
 * Undefined for pages Lytics can't look up, so they never reach the API: non-web pages, hosts without a
 * dot (localhost, intranet names, IPv6 addresses) and any port other than the scheme's default, which
 * Lytics turns away with "Could not parse URL".
 */
export const toDocumentLookupUrl = (pageUrl: string): string | undefined => {
  try {
    const { protocol, hostname, port, pathname } = new URL(pageUrl);
    if (protocol !== 'http:' && protocol !== 'https:') return undefined;
    // URL drops a default port (80 for http, 443 for https), so any port left here is one Lytics rejects.
    if (port !== '' || !hostname.includes('.') || hostname.includes(':')) return undefined;
    return `${protocol}//${hostname}${pathname}`;
  } catch {
    return undefined;
  }
};

export const parseContentDocument = (raw: unknown): ContentDocument | undefined => {
  if (!isRecord(raw)) return undefined;
  const url = asString(raw.url);
  if (!url) return undefined;

  return {
    url,
    https: asBoolean(raw.https),
    title: asString(raw.description),
    summary: asString(raw.long_description),
    primaryImage: asString(raw.primary_image),
    type: asString(raw.type),
    language: asString(raw.language),
    created: asString(raw.created),
    fetched: asString(raw.fetched),
    updated: asString(raw.updated),
    httpStatus: asNumber(raw.httpstatus),
    httpFailures: asNumber(raw.httpfailures) ?? 0,
    enriched: asNumberMap(raw.enriched),
    topics: withPositiveWeights(asNumberMap(raw.global)),
    collections: asStringList(raw._segments),
  };
};

export const parseContentRecommendation = (raw: unknown): ContentRecommendation | undefined => {
  if (!isRecord(raw)) return undefined;
  const url = asString(raw.url);
  if (!url) return undefined;

  return {
    id: asString(raw.id),
    url,
    https: asBoolean(raw.https),
    // In recommendations, `title` is the page title and `description` is the summary
    title: asString(raw.title),
    summary: asString(raw.description) ?? asString(raw.long_description),
    primaryImage: asString(raw.primary_image),
    confidence: asNumber(raw.confidence) ?? 0,
    visited: asBoolean(raw.visited),
    topics: withPositiveWeights(asNumberMap(raw.topic_relevances ?? raw.global)),
  };
};

/** v2 endpoints answer errors as `{ errors: [{ code, message }] }`. */
const readV2Error = (body: unknown): { code?: string; message?: string } => {
  const first = isRecord(body) && Array.isArray(body.errors) ? body.errors[0] : undefined;
  return isRecord(first) ? { code: asString(first.code), message: asString(first.message) } : {};
};

/**
 * Looks up the document Lytics keeps for a page. This endpoint needs no API token, and Lytics answers it for
 * any account; the extension calls it from the side panel, where its host access covers CORS.
 */
export const fetchContentDocument = async (
  accountId: string,
  pageUrl: string,
  { signal }: RequestOptions = {},
): Promise<ContentDocumentResult> => {
  const lookupUrl = toDocumentLookupUrl(pageUrl);
  if (!lookupUrl) {
    throw new LyticsApiError(400, 'Could not parse URL', 'BADREQ-001');
  }

  const response = await fetch(
    `${LYTICS_API_URL}/v2/content/entity/${encodeURIComponent(accountId)}?url=${encodeURIComponent(lookupUrl)}`,
    { signal, credentials: 'omit' },
  );
  const body = await readJson(response);

  if (response.ok) {
    const entity = isRecord(body) && isRecord(body.data) ? body.data.entity : undefined;
    const document = parseContentDocument(entity);
    if (!document) {
      throw new LyticsApiError(response.status, 'Unexpected response from Lytics');
    }
    return { status: 'found', document };
  }

  const { code, message } = readV2Error(body);
  if (response.status === 404 && code?.startsWith('ENTITY-NOTFOUND')) {
    return { status: 'not-found' };
  }
  throw new LyticsApiError(response.status, message ?? response.statusText, code);
};

/**
 * The content Lytics would recommend to a visitor. The account must allow public recommendations; an account
 * that only takes requests from its own domains turns the extension away.
 */
export const fetchContentRecommendations = async (
  accountId: string,
  uid: string,
  { signal }: RequestOptions = {},
): Promise<ContentRecommendation[]> => {
  const response = await fetch(
    `${LYTICS_API_URL}/api/content/recommend/${encodeURIComponent(accountId)}/user/_uid/${encodeURIComponent(uid)}` +
      `?limit=${RECOMMENDATION_LIMIT}`,
    { signal, credentials: 'omit' },
  );
  const body = await readJson(response);

  if (!response.ok) {
    throw new LyticsApiError(response.status, readV1Message(body) ?? response.statusText);
  }

  const items = isRecord(body) && Array.isArray(body.data) ? body.data : [];
  return items.map(parseContentRecommendation).filter((item): item is ContentRecommendation => item !== undefined);
};

/**
 * Has Lytics fetch and analyze a page now and save it as a document, like "Analyze URL" in the Content Index.
 * Lytics acts on the token's own account. The token needs permission to update content documents, which the
 * Content Manager role has. Lytics saves the document in the background, so it can take a moment to show up.
 */
export const analyzeContentPage = async (
  token: string,
  pageUrl: string,
  { signal }: RequestOptions = {},
): Promise<void> => {
  const lookupUrl = toDocumentLookupUrl(pageUrl);
  if (!lookupUrl) {
    throw new LyticsApiError(400, 'Could not parse URL', 'BADREQ-001');
  }

  // No body: the endpoint reads a body as text to analyze, and it won't take text and a URL together.
  const response = await fetch(`${LYTICS_API_URL}/api/content/doc/classify?url=${encodeURIComponent(lookupUrl)}`, {
    method: 'POST',
    headers: tokenHeaders(token),
    credentials: 'omit',
    signal,
  });

  if (!response.ok) {
    const body = await readJson(response);
    throw new LyticsApiError(response.status, readV1Message(body) ?? response.statusText);
  }
};

export const getAnalyzeProblem = (error: unknown): AnalyzeProblem => {
  if (!(error instanceof LyticsApiError)) return 'failed';
  if (error.code === 'BADREQ-001') return 'unsupported-url';
  if (error.status === 401) return /not enabled/i.test(error.message) ? 'not-enabled' : 'rejected';
  if (isUnknownToken(error)) return 'rejected';
  if (error.status === 403) return 'no-permission';
  // Lytics explains these in words: an account setting (allowlists, blocklists, dates) that rules the page out
  if (error.status === 400) return 'refused';
  return 'failed';
};

export const getDocumentProblem = (error: unknown): DocumentProblem => {
  if (!(error instanceof LyticsApiError)) return 'failed';
  if (error.status === 400 && error.code === 'BADREQ-001') return 'unsupported-url';
  if (error.status === 404 && error.code?.startsWith('ACCOUNT-NOTFOUND')) return 'unknown-account';
  return 'failed';
};

export const getRecommendationProblem = (error: unknown): RecommendationProblem => {
  if (!(error instanceof LyticsApiError)) return 'failed';
  if (error.status === 401) return /not enabled/i.test(error.message) ? 'not-enabled' : 'unauthorized';
  if (error.status === 404 && /model not found/i.test(error.message)) return 'model-not-ready';
  if (error.status === 429) return 'rate-limited';
  if (error.status === 400 && /no such account/i.test(error.message)) return 'unknown-account';
  return 'failed';
};

/** Retry network hiccups and server errors, but not answers that won't change (4xx). */
export const shouldRetryLyticsRequest = (failureCount: number, error: unknown): boolean =>
  failureCount < 2 && !(error instanceof LyticsApiError && error.status >= 400 && error.status < 500);
