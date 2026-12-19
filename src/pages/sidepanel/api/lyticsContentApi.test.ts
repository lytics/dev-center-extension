import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';

import {
  fetchContentDocument,
  fetchContentRecommendations,
  getDocumentProblem,
  getRecommendationProblem,
  LyticsApiError,
  parseContentDocument,
  parseContentRecommendation,
  shouldRetryLyticsRequest,
  toDocumentLookupUrl,
  analyzeContentPage,
  getContentEditProblem,
  removeDocumentTopic,
  setDocumentTopic,
  toTopicLabel,
} from './lyticsContentApi';

const documentEntity = {
  url: 'shop.example.com/products/widget',
  https: true,
  description: 'Blue widget',
  long_description: 'A blue widget for every occasion.',
  primary_image: 'https://cdn.example.com/widget.png',
  type: 'html',
  language: 'en',
  created: '2026-11-02T10:15:00Z',
  fetched: '2026-12-01T08:00:00Z',
  httpstatus: '200',
  httpfailures: '0',
  enriched: { meta: 1764576000, google_nlp: 0 },
  global: { Widgets: 0.82, Blue: '0.4', Ignored: 0 },
  _segments: ['all_products', 'widgets'],
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe('toDocumentLookupUrl', () => {
  it('keeps the scheme, host and path, and drops the query string and fragment', () => {
    expect(toDocumentLookupUrl('https://shop.example.com/cart?email=a%40b.com#top')).toBe(
      'https://shop.example.com/cart',
    );
  });

  it('has nothing for pages that are not on the web', () => {
    expect(toDocumentLookupUrl('chrome://extensions/')).toBeUndefined();
    expect(toDocumentLookupUrl('not a url')).toBeUndefined();
    expect(toDocumentLookupUrl('')).toBeUndefined();
  });

  it('has nothing for hosts and ports Lytics rejects', () => {
    expect(toDocumentLookupUrl('http://localhost:3000/')).toBeUndefined();
    expect(toDocumentLookupUrl('http://localhost/')).toBeUndefined();
    expect(toDocumentLookupUrl('http://intranet/wiki')).toBeUndefined();
    expect(toDocumentLookupUrl('http://[::1]/')).toBeUndefined();
    expect(toDocumentLookupUrl('https://shop.example.com:8443/cart')).toBeUndefined();
    expect(toDocumentLookupUrl('http://shop.example.com:443/cart')).toBeUndefined();
  });

  it('keeps a default port, which the URL drops', () => {
    expect(toDocumentLookupUrl('https://shop.example.com:443/cart')).toBe('https://shop.example.com/cart');
    expect(toDocumentLookupUrl('http://shop.example.com:80/cart')).toBe('http://shop.example.com/cart');
  });

  it('leaves out user info', () => {
    expect(toDocumentLookupUrl('https://user:secret@shop.example.com/cart')).toBe('https://shop.example.com/cart');
  });
});

describe('parseContentDocument', () => {
  it('reads the record, including numbers the API sends as strings', () => {
    expect(parseContentDocument(documentEntity)).toEqual({
      url: 'shop.example.com/products/widget',
      https: true,
      title: 'Blue widget',
      summary: 'A blue widget for every occasion.',
      primaryImage: 'https://cdn.example.com/widget.png',
      type: 'html',
      language: 'en',
      created: '2026-11-02T10:15:00Z',
      fetched: '2026-12-01T08:00:00Z',
      updated: undefined,
      httpStatus: 200,
      httpFailures: 0,
      enriched: { meta: 1764576000, google_nlp: 0 },
      topics: { Widgets: 0.82, Blue: 0.4 },
      collections: ['all_products', 'widgets'],
    });
  });

  it('needs a URL', () => {
    expect(parseContentDocument({ description: 'No URL' })).toBeUndefined();
    expect(parseContentDocument(null)).toBeUndefined();
  });
});

describe('parseContentRecommendation', () => {
  it('uses title for the page title and description for the summary', () => {
    expect(
      parseContentRecommendation({
        id: '-123',
        url: 'example.com/a',
        https: true,
        title: 'Page A',
        description: 'Summary of A',
        confidence: 0.354,
        visited: false,
        topic_relevances: { Alpha: 0.9, Beta: 0.1 },
      }),
    ).toEqual({
      id: '-123',
      url: 'example.com/a',
      https: true,
      title: 'Page A',
      summary: 'Summary of A',
      primaryImage: undefined,
      confidence: 0.354,
      visited: false,
      topics: { Alpha: 0.9, Beta: 0.1 },
    });
  });
});

describe('fetchContentDocument', () => {
  it('asks for the page by its address without the query string, and without cookies', async () => {
    const fetchSpy = mockFetch(jsonResponse(200, { data: { entity: documentEntity }, status: 200 }));

    const result = await fetchContentDocument('acct 1', 'https://shop.example.com/products/widget?ref=mail#reviews');

    expect(result).toEqual({ status: 'found', document: parseContentDocument(documentEntity) });
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(
      'https://api.lytics.io/v2/content/entity/acct%201?url=https%3A%2F%2Fshop.example.com%2Fproducts%2Fwidget',
    );
    expect(init).toMatchObject({ credentials: 'omit' });
  });

  it('reports a page Lytics has no document for', async () => {
    mockFetch(
      jsonResponse(404, { status: 404, errors: [{ code: 'ENTITY-NOTFOUND-012', message: 'Entity not found' }] }),
    );

    await expect(fetchContentDocument('acct', 'https://example.com/')).resolves.toEqual({ status: 'not-found' });
  });

  it('throws the API error for anything else', async () => {
    mockFetch(
      jsonResponse(404, { status: 404, errors: [{ code: 'ACCOUNT-NOTFOUND-021', message: 'Account not found' }] }),
    );

    const error = await fetchContentDocument('acct', 'https://example.com/').catch(err => err);
    expect(error).toBeInstanceOf(LyticsApiError);
    expect(error).toMatchObject({ status: 404, code: 'ACCOUNT-NOTFOUND-021', message: 'Account not found' });
    expect(getDocumentProblem(error)).toBe('unknown-account');
  });

  it('does not call the API for pages that are not on the web', async () => {
    const fetchSpy = mockFetch(jsonResponse(200, {}));

    const error = await fetchContentDocument('acct', 'chrome://newtab/').catch(err => err);

    expect(getDocumentProblem(error)).toBe('unsupported-url');
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('fetchContentRecommendations', () => {
  it("asks for the visitor's recommendations and reads them", async () => {
    const fetchSpy = mockFetch(
      jsonResponse(200, {
        status: 200,
        message: 'success',
        data: [{ url: 'example.com/a', title: 'A', confidence: 0.5 }, { title: 'no url' }],
      }),
    );

    const items = await fetchContentRecommendations('acct', 'uid/1');

    expect(fetchSpy.mock.calls[0][0]).toBe(
      'https://api.lytics.io/api/content/recommend/acct/user/_uid/uid%2F1?limit=10',
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ url: 'example.com/a', title: 'A', confidence: 0.5, visited: false });
  });

  it('throws with the API message', async () => {
    mockFetch(
      jsonResponse(401, { status: 401, message: 'content recommendations not enabled for account', data: null }),
    );

    const error = await fetchContentRecommendations('acct', 'uid').catch(err => err);

    expect(error).toMatchObject({ status: 401, message: 'content recommendations not enabled for account' });
  });
});

describe('getRecommendationProblem', () => {
  it.each([
    [new LyticsApiError(401, 'content recommendations not enabled for account'), 'not-enabled'],
    [new LyticsApiError(401, 'Unauthorized'), 'unauthorized'],
    [new LyticsApiError(404, 'model not found'), 'model-not-ready'],
    [new LyticsApiError(429, 'Rate Limit Exceeded'), 'rate-limited'],
    [new LyticsApiError(400, 'no such account id'), 'unknown-account'],
    [new LyticsApiError(500, 'Error recommending content'), 'failed'],
    [new TypeError('Failed to fetch'), 'failed'],
  ])('%s → %s', (error, problem) => {
    expect(getRecommendationProblem(error)).toBe(problem);
  });
});

describe('shouldRetryLyticsRequest', () => {
  it('retries network and server errors a couple of times, but not answers that will not change', () => {
    expect(shouldRetryLyticsRequest(0, new TypeError('Failed to fetch'))).toBe(true);
    expect(shouldRetryLyticsRequest(1, new LyticsApiError(500, 'oops'))).toBe(true);
    expect(shouldRetryLyticsRequest(2, new LyticsApiError(500, 'oops'))).toBe(false);
    expect(shouldRetryLyticsRequest(0, new LyticsApiError(401, 'Unauthorized'))).toBe(false);
  });
});

describe('analyzeContentPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("posts the page's address with the token in the Authorization header and no body", async () => {
    const fetchSpy = mockFetch(jsonResponse(200, { status: 200, message: 'success', data: {} }));

    await analyzeContentPage('token-abc', 'https://shop.example.com/cart?email=a%40b.com#top');

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.lytics.io/api/content/doc/classify?url=https%3A%2F%2Fshop.example.com%2Fcart');
    expect(String(url)).not.toContain('token-abc');
    expect(init).toEqual(
      expect.objectContaining({ method: 'POST', headers: { Authorization: 'token-abc' }, credentials: 'omit' }),
    );
    expect(init?.body).toBeUndefined();
  });

  it('returns the document Lytics made, which it answers with before saving it', async () => {
    mockFetch(jsonResponse(200, { status: 200, message: 'success', data: documentEntity }));

    await expect(analyzeContentPage('token-abc', 'https://shop.example.com/products/widget')).resolves.toMatchObject({
      url: 'shop.example.com/products/widget',
      title: 'Blue widget',
      summary: 'A blue widget for every occasion.',
    });
  });

  it("returns nothing when Lytics' answer isn't a document", async () => {
    mockFetch(jsonResponse(200, { status: 200, message: 'success', data: {} }));

    await expect(analyzeContentPage('token-abc', 'https://shop.example.com/cart')).resolves.toBeUndefined();
  });

  it("doesn't ask about pages Lytics can't look up", async () => {
    const fetchSpy = mockFetch(jsonResponse(200, {}));

    await expect(analyzeContentPage('token-abc', 'http://localhost:3000/')).rejects.toMatchObject({
      code: 'BADREQ-001',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('passes on why Lytics refused', async () => {
    const message = 'Error enriching url; url path is not in the account setting "Content paths allowlist"';
    mockFetch(jsonResponse(400, { status: 400, message }));

    await expect(analyzeContentPage('token-abc', 'https://shop.example.com/cart')).rejects.toMatchObject({
      status: 400,
      message,
    });
  });
});

describe('toTopicLabel', () => {
  it.each([
    ['trail running', 'Trail Running'],
    ['  trail   running ', 'Trail Running'],
    ['iPhone', 'IPhone'],
    ['study/results', 'Study/Results'],
    ["women's health", "Women's Health"],
    ['NASA', 'NASA'],
    ['3d printing', '3d Printing'],
    ['élan vital', 'Élan Vital'],
    ['   ', ''],
  ])('stores %j as %j, like Lytics', (input, label) => {
    expect(toTopicLabel(input)).toBe(label);
  });
});

describe('setDocumentTopic and removeDocumentTopic', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const PAGE = 'https://shop.example.com/cart?email=a%40b.com#top';
  const TOPIC_URL = 'https://api.lytics.io/api/content/doc/hashedurl/url/topic';
  const PAGE_PARAM = 'url=https%3A%2F%2Fshop.example.com%2Fcart';

  it("sets a topic's relevance on the page's document, with the token only in the Authorization header", async () => {
    const fetchSpy = mockFetch(jsonResponse(200, { status: 200, message: 'success', data: {} }));

    await setDocumentTopic('token-abc', PAGE, 'Study/Results', 1);

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${TOPIC_URL}/Study%2FResults?${PAGE_PARAM}&relevance=1`);
    expect(String(url)).not.toContain('token-abc');
    expect(init).toEqual(
      expect.objectContaining({ method: 'POST', headers: { Authorization: 'token-abc' }, credentials: 'omit' }),
    );
    expect(init?.body).toBeUndefined();
  });

  it('takes a topic off, which Lytics answers with no content', async () => {
    const fetchSpy = mockFetch({ ok: true, status: 204, statusText: '', json: async () => undefined } as Response);

    await expect(removeDocumentTopic('token-abc', PAGE, 'Trail Running')).resolves.toBeUndefined();

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${TOPIC_URL}/Trail%20Running?${PAGE_PARAM}`);
    expect(init).toEqual(expect.objectContaining({ method: 'DELETE', headers: { Authorization: 'token-abc' } }));
  });

  it('passes on why Lytics refused', async () => {
    const message = 'Cannot remove non-existent topics from document';
    mockFetch(jsonResponse(400, { status: 400, message }));

    const error = await removeDocumentTopic('token-abc', PAGE, 'Gadgets').catch((e: unknown) => e);
    expect(error).toMatchObject({ status: 400, message });
    expect(getContentEditProblem(error)).toBe('refused');
  });

  it("doesn't ask about pages Lytics can't look up", async () => {
    const fetchSpy = mockFetch(jsonResponse(200, {}));

    await expect(setDocumentTopic('token-abc', 'http://localhost:3000/', 'Gadgets', 1)).rejects.toMatchObject({
      code: 'BADREQ-001',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('getContentEditProblem', () => {
  it.each([
    [new LyticsApiError(400, 'Could not parse URL', 'BADREQ-001'), 'unsupported-url'],
    [new LyticsApiError(401, 'Content not enabled for account'), 'not-enabled'],
    [new LyticsApiError(401, 'Could not validate token'), 'rejected'],
    [new LyticsApiError(403, 'Forbidden'), 'no-permission'],
    [new LyticsApiError(403, 'Not authorized: No token'), 'rejected'],
    [new LyticsApiError(400, 'Error enriching url; contact Lytics support'), 'refused'],
    [new LyticsApiError(500, 'oops'), 'failed'],
    [new TypeError('Failed to fetch'), 'failed'],
  ])('maps %s to %s', (error, problem) => {
    expect(getContentEditProblem(error)).toBe(problem);
  });
});
