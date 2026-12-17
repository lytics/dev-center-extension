import { describe, expect, it } from 'vitest';

import { ContentDocument } from '@root/src/shared/models/contentModel';

import { getHealthChecks, getReadState, summarizeHealth } from './contentHealth';

const healthyDocument: ContentDocument = {
  url: 'example.com/guide',
  https: true,
  title: 'Guide',
  summary: 'x'.repeat(160),
  primaryImage: 'https://example.com/guide.png',
  httpStatus: 200,
  httpFailures: 0,
  enriched: { meta: 1764576000, llm: 1764577000, google_nlp: 0 },
  topics: { Alpha: 0.9, Beta: 0.5, Gamma: 0.2 },
  collections: ['guides'],
};

const statusOf = (document: ContentDocument) =>
  Object.fromEntries(getHealthChecks(document).map(check => [check.id, check.status]));

describe('getReadState', () => {
  it('is read once Lytics has enriched the page', () => {
    expect(getReadState(healthyDocument)).toBe('read');
  });

  it('is waiting before any enrichment has run', () => {
    expect(getReadState({ ...healthyDocument, enriched: { meta: 0 } })).toBe('waiting');
  });

  it('is unreadable when the page is gone or failed to load 4 times', () => {
    expect(getReadState({ ...healthyDocument, httpStatus: 410 })).toBe('unreadable');
    expect(getReadState({ ...healthyDocument, httpFailures: 4 })).toBe('unreadable');
  });
});

describe('getHealthChecks', () => {
  it('passes every check for a complete document', () => {
    expect(statusOf(healthyDocument)).toEqual({
      fetched: 'pass',
      enriched: 'pass',
      image: 'pass',
      topics: 'pass',
      collections: 'pass',
      description: 'pass',
    });
    expect(getHealthChecks(healthyDocument).find(check => check.id === 'enriched')?.detail).toBe('By meta, llm');
  });

  it('flags what the Lytics app flags', () => {
    const checks = getHealthChecks({
      ...healthyDocument,
      httpStatus: 404,
      enriched: {},
      primaryImage: undefined,
      topics: { Alpha: 0.9 },
      collections: [],
      summary: 'Short.',
    });

    expect(Object.fromEntries(checks.map(check => [check.id, [check.status, check.label, check.detail]]))).toEqual({
      fetched: ['fail', 'Fetch failed', 'Last answered 404'],
      enriched: ['warn', 'Not enriched yet', undefined],
      image: ['warn', 'No image', undefined],
      topics: ['warn', '1 topic', 'Recommendations work best with 3 or more'],
      collections: ['warn', 'Not in any collection', undefined],
      description: ['warn', 'Description is short (6 characters)', 'Aim for 140 or more characters'],
    });
  });

  it("says when Lytics couldn't connect, and when it hasn't fetched yet", () => {
    const fetched = (httpStatus?: number) =>
      getHealthChecks({ ...healthyDocument, httpStatus }).find(check => check.id === 'fetched');

    expect(fetched(-1)).toMatchObject({ status: 'fail', detail: "Couldn't connect" });
    expect(fetched(undefined)).toMatchObject({ status: 'warn', label: 'Not fetched yet' });
  });
});

describe('summarizeHealth', () => {
  it('is ready to recommend when every check passes', () => {
    expect(summarizeHealth(getHealthChecks(healthyDocument), 'read')).toEqual({
      headline: 'Ready to recommend.',
      detail: 'All 6 content checks pass.',
    });
  });

  it('names a single problem', () => {
    const checks = getHealthChecks({ ...healthyDocument, primaryImage: undefined });
    expect(summarizeHealth(checks, 'read')).toEqual({ headline: 'No image.', detail: '5 other checks pass.' });
  });

  it('counts several problems', () => {
    const checks = getHealthChecks({ ...healthyDocument, primaryImage: undefined, collections: [] });
    expect(summarizeHealth(checks, 'read')).toEqual({ headline: '2 things to fix.', detail: '4 of 6 checks pass.' });
  });

  it('explains pages Lytics has not read, or gave up on', () => {
    const checks = getHealthChecks(healthyDocument);
    expect(summarizeHealth(checks, 'waiting').headline).toBe('Not checked yet.');
    expect(summarizeHealth(checks, 'unreadable').headline).toBe("Lytics can't read this page.");
  });
});
