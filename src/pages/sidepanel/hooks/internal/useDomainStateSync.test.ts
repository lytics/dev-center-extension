import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { act, renderHook, waitFor } from '@testing-library/react';

import domainStateStore, { DomainState } from '@src/shared/storages/tabStateStorage';

import { useDomainStateSync } from './useDomainStateSync';

vi.mock('@src/shared/storages/tabStateStorage', () => ({
  default: { getDomainState: vi.fn(), subscribe: vi.fn() },
}));

const stateFor = (domain: string): DomainState => ({
  domain,
  isPinned: false,
  tagActivity: [],
  tagConfig: { cid: [`${domain}-account`] },
  profile: null,
  lastUpdated: 0,
  activeTabIds: ['1'],
});

/** A storage read the test finishes by hand, to stand in for a slow one. */
const deferredRead = () => {
  let resolve: (state: DomainState | null) => void = () => undefined;
  const promise = new Promise<DomainState | null>(r => {
    resolve = r;
  });
  return { promise, resolve };
};

describe('useDomainStateSync', () => {
  let storageListener: (() => void) | undefined;

  beforeEach(() => {
    storageListener = undefined;
    vi.mocked(domainStateStore.subscribe).mockImplementation(listener => {
      storageListener = listener;
      return () => {
        if (storageListener === listener) storageListener = undefined;
      };
    });
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  it("loads the domain's state", async () => {
    vi.mocked(domainStateStore.getDomainState).mockResolvedValue(stateFor('a.example.com'));

    const { result } = renderHook(() => useDomainStateSync('a.example.com'));

    expect(result.current).toEqual({ state: null, isLoading: true });
    await waitFor(() => expect(result.current.state?.domain).toBe('a.example.com'));
    expect(result.current.isLoading).toBe(false);
  });

  it('is not loading, and has no state, without a domain', () => {
    const { result } = renderHook(() => useDomainStateSync(''));

    expect(result.current).toEqual({ state: null, isLoading: false });
    expect(domainStateStore.getDomainState).not.toHaveBeenCalled();
  });

  it("never returns the previous site's state while the new one's is still being read", async () => {
    const slowRead = deferredRead();
    vi.mocked(domainStateStore.getDomainState).mockImplementation(domain =>
      domain === 'a.example.com' ? Promise.resolve(stateFor(domain)) : slowRead.promise,
    );

    const { result, rerender } = renderHook(({ domain }) => useDomainStateSync(domain), {
      initialProps: { domain: 'a.example.com' },
    });
    await waitFor(() => expect(result.current.state?.domain).toBe('a.example.com'));

    rerender({ domain: 'b.example.com' });

    expect(result.current).toEqual({ state: null, isLoading: true });

    await act(async () => slowRead.resolve(stateFor('b.example.com')));
    expect(result.current.state?.domain).toBe('b.example.com');
    expect(result.current.isLoading).toBe(false);
  });

  it('ignores a read for the previous site that finishes after the new one', async () => {
    const lateRead = deferredRead();
    vi.mocked(domainStateStore.getDomainState).mockImplementation(domain =>
      domain === 'a.example.com' ? lateRead.promise : Promise.resolve(stateFor(domain)),
    );

    const { result, rerender } = renderHook(({ domain }) => useDomainStateSync(domain), {
      initialProps: { domain: 'a.example.com' },
    });

    rerender({ domain: 'b.example.com' });
    await waitFor(() => expect(result.current.state?.domain).toBe('b.example.com'));

    await act(async () => lateRead.resolve(stateFor('a.example.com')));
    expect(result.current.state?.domain).toBe('b.example.com');
  });

  it('reads again when storage changes, without going back to loading', async () => {
    vi.mocked(domainStateStore.getDomainState).mockResolvedValue(stateFor('a.example.com'));
    const { result } = renderHook(() => useDomainStateSync('a.example.com'));
    await waitFor(() => expect(result.current.state).not.toBeNull());

    const updated = { ...stateFor('a.example.com'), profile: { data: { _uid: 'uid-1' } } };
    vi.mocked(domainStateStore.getDomainState).mockResolvedValue(updated);
    await act(async () => {
      storageListener?.();
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.state?.profile).toEqual(updated.profile);
  });
});
