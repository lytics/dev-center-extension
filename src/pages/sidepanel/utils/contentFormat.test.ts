import { describe, expect, it } from 'vitest';

import {
  fillTemplate,
  formatDocumentDate,
  formatScore,
  formatUnixDate,
  getLatestEnrichment,
  getTopTopics,
  toPageHref,
  toReadableUrl,
} from './contentFormat';

describe('contentFormat', () => {
  it('fills placeholders and leaves unknown ones alone', () => {
    expect(fillTemplate('In {count} collections {other}', { count: 2 })).toBe('In 2 collections {other}');
  });

  it('formats dates, and has nothing for missing or invalid ones', () => {
    expect(formatDocumentDate('2026-11-02T10:15:00Z')).toBe('Nov 2, 2026');
    expect(formatDocumentDate('not a date')).toBeUndefined();
    expect(formatDocumentDate(undefined)).toBeUndefined();
    expect(formatUnixDate(1764576000)).toMatch(/^Dec 1, 2025$|^Nov 30, 2025$/); // depends on the time zone
    expect(formatUnixDate(0)).toBeUndefined();
  });

  it('finds the newest enrichment', () => {
    expect(getLatestEnrichment({ meta: 10, llm: 30, google_nlp: 0 })).toBe(30);
    expect(getLatestEnrichment({})).toBe(0);
  });

  it('builds page links and readable addresses', () => {
    expect(toPageHref('example.com/a', true)).toBe('https://example.com/a');
    expect(toPageHref('example.com/a', false)).toBe('http://example.com/a');
    expect(toReadableUrl('example.com/a/')).toBe('example.com/a');
  });

  it('sorts topics by weight and limits them', () => {
    expect(getTopTopics({ B: 0.5, A: 0.5, C: 0.9 }, 2)).toEqual([
      { label: 'C', value: 0.9 },
      { label: 'A', value: 0.5 },
    ]);
  });

  it('shows scores with two decimals', () => {
    expect(formatScore(0.354)).toBe('0.35');
  });
});
