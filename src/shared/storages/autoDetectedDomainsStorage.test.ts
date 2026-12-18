import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AutoDetectedDomainsState, autoDetectedDomainsStore } from './autoDetectedDomainsStorage';

vi.mock('@root/src/shared/components/EmitLog', () => ({ EmitLog: vi.fn() }));

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const NOW = new Date('2026-06-01T12:00:00Z').getTime();

describe('autoDetectedDomainsStore.recordDomain', () => {
  let stored: string;

  const useState = (state: AutoDetectedDomainsState) => {
    stored = JSON.stringify(state);
  };
  const readState = (): AutoDetectedDomainsState => JSON.parse(stored);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    vi.spyOn(autoDetectedDomainsStore, 'get').mockImplementation(() => Promise.resolve(stored));
    vi.spyOn(autoDetectedDomainsStore, 'set').mockImplementation(value => {
      stored = value as string;
      return Promise.resolve();
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('records a new domain', async () => {
    useState({ domains: {}, lastCleanup: NOW - HOUR });

    await autoDetectedDomainsStore.recordDomain('shop.example.com', 0.95);

    expect(readState().domains['shop.example.com']).toMatchObject({
      domain: 'shop.example.com',
      firstSeen: NOW,
      lastSeen: NOW,
      confidence: 0.95,
      requestCount: 1,
    });
  });

  it('keeps when a known domain was first seen and counts detections', async () => {
    useState({
      domains: {
        'shop.example.com': {
          domain: 'shop.example.com',
          firstSeen: NOW - 3 * DAY,
          lastSeen: NOW - DAY,
          tagRequests: [],
          confidence: 0.8,
          autoEnabled: true,
          requestCount: 4,
        },
      },
      lastCleanup: NOW - HOUR,
    });

    await autoDetectedDomainsStore.recordDomain('shop.example.com', 0.95);

    expect(readState().domains['shop.example.com']).toMatchObject({
      firstSeen: NOW - 3 * DAY,
      lastSeen: NOW,
      requestCount: 5,
    });
  });

  it('does not reset the last cleanup time, so cleanup can come due', async () => {
    useState({ domains: {}, lastCleanup: NOW - HOUR });

    await autoDetectedDomainsStore.recordDomain('shop.example.com', 0.95);

    expect(readState().lastCleanup).toBe(NOW - HOUR);
  });

  it('removes domains older than 30 days once cleanup is due', async () => {
    useState({
      domains: {
        'old.example.com': {
          domain: 'old.example.com',
          firstSeen: NOW - 40 * DAY,
          lastSeen: NOW - 31 * DAY,
          tagRequests: [],
          confidence: 0.8,
          autoEnabled: true,
          requestCount: 1,
        },
      },
      lastCleanup: NOW - 25 * HOUR,
    });

    await autoDetectedDomainsStore.recordDomain('shop.example.com', 0.95);

    const state = readState();
    expect(Object.keys(state.domains)).toEqual(['shop.example.com']);
    expect(state.lastCleanup).toBe(NOW);
  });

  it('leaves old domains alone until cleanup is due', async () => {
    useState({
      domains: {
        'old.example.com': {
          domain: 'old.example.com',
          firstSeen: NOW - 40 * DAY,
          lastSeen: NOW - 31 * DAY,
          tagRequests: [],
          confidence: 0.8,
          autoEnabled: true,
          requestCount: 1,
        },
      },
      lastCleanup: NOW - HOUR,
    });

    await autoDetectedDomainsStore.recordDomain('shop.example.com', 0.95);

    expect(Object.keys(readState().domains).sort()).toEqual(['old.example.com', 'shop.example.com']);
  });
});
