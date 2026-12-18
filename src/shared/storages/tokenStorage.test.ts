import { describe, expect, it, vi } from 'vitest';

import { lyticsTokenStore } from './tokenStorage';

const connection = (token: string) => ({ token, accountName: `Account for ${token}`, connectedAt: 1 });

describe('lyticsTokenStore', () => {
  it('keeps tokens by account in session storage, never local storage', async () => {
    await lyticsTokenStore.get();

    await lyticsTokenStore.connect('acct-1', connection('one'));
    await lyticsTokenStore.connect('acct-2', connection('two'));
    await lyticsTokenStore.disconnect('acct-1');

    expect(vi.mocked(chrome.storage.session.set)).toHaveBeenLastCalledWith({
      lyticsApiTokens: { 'acct-2': connection('two') },
    });
    expect(lyticsTokenStore.getSnapshot()).toEqual({ 'acct-2': connection('two') });
    const localWrites = vi.mocked(chrome.storage.local.set).mock.calls.map(([items]) => Object.keys(items as object));
    expect(localWrites.flat()).not.toContain('lyticsApiTokens');
  });

  it('replaces the token for an account that already has one', async () => {
    await lyticsTokenStore.connect('acct-3', connection('old'));
    await lyticsTokenStore.connect('acct-3', connection('new'));

    expect(lyticsTokenStore.getSnapshot()?.['acct-3']).toEqual(connection('new'));
  });
});
