import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';

import { LyticsApiError } from './lyticsApi';
import {
  fetchTokenAccount,
  getTokenProblem,
  TokenAccountMismatchError,
  TokenAccountUnverifiableError,
  verifyTokenForAccount,
} from './lyticsAccountApi';

const TOKEN = 'token-abc';

const accounts = (...data: unknown[]) => jsonResponse(200, { status: 200, message: 'success', data });
const contentConfigs = (...data: unknown[]) => jsonResponse(200, { status: 200, message: 'success', data });
const forbidden = jsonResponse(403, { status: 403, message: 'Forbidden' });

describe('fetchTokenAccount', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the token's account, sending the token only in the Authorization header", async () => {
    const fetchSpy = mockFetch(accounts({ id: 'acct-1', aid: 12, name: 'Acme', parent_id: 'acct-1' }));

    await expect(fetchTokenAccount(TOKEN)).resolves.toEqual({ id: 'acct-1', aid: 12, name: 'Acme' });

    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe('https://api.lytics.io/api/account');
    expect(String(url)).not.toContain(TOKEN);
    expect(init).toEqual(expect.objectContaining({ headers: { Authorization: TOKEN }, credentials: 'omit' }));
  });

  it("picks a parent account's own account out of its child accounts", async () => {
    mockFetch(
      accounts(
        { id: 'child-1', aid: 2, name: 'Child one', parent_id: 'parent' },
        { id: 'parent', aid: 1, name: 'Parent', parent_id: 'parent' },
        { id: 'child-2', aid: 3, name: 'Child two', parent_id: 'parent' },
      ),
    );

    await expect(fetchTokenAccount(TOKEN)).resolves.toEqual({ id: 'parent', aid: 1, name: 'Parent' });
  });

  it("falls back to the account's supertopic configs when the token can't read its account", async () => {
    const fetchSpy = mockFetch(
      forbidden,
      contentConfigs({ id: 'cfg-1', aid: 12, account_id: 'acct-1' }, { id: 'cfg-2', aid: 12, account_id: 'acct-1' }),
    );

    await expect(fetchTokenAccount(TOKEN)).resolves.toEqual({ id: 'acct-1', aid: 12 });

    const [url, init] = fetchSpy.mock.calls[1];
    expect(url).toBe('https://api.lytics.io/api/content/config');
    expect(init).toEqual(expect.objectContaining({ headers: { Authorization: TOKEN }, credentials: 'omit' }));
  });

  it("can't check a token whose account has no supertopic config naming it", async () => {
    mockFetch(forbidden, contentConfigs());
    await expect(fetchTokenAccount(TOKEN)).rejects.toBeInstanceOf(TokenAccountUnverifiableError);

    vi.restoreAllMocks();
    // A config without its account ID can't be matched to the tag, so it doesn't count
    mockFetch(forbidden, contentConfigs({ id: 'cfg-1', aid: 12 }));
    await expect(fetchTokenAccount(TOKEN)).rejects.toBeInstanceOf(TokenAccountUnverifiableError);

    vi.restoreAllMocks();
    mockFetch(accounts(), contentConfigs());
    await expect(fetchTokenAccount(TOKEN)).rejects.toBeInstanceOf(TokenAccountUnverifiableError);
  });

  it('says a token without either permission has no permission', async () => {
    mockFetch(forbidden, forbidden);

    const error = await fetchTokenAccount(TOKEN).catch((e: unknown) => e);
    expect(getTokenProblem(error)).toBe('no-permission');
  });

  it('passes on what Lytics says about a token it refuses, without asking again', async () => {
    const fetchSpy = mockFetch(jsonResponse(401, { status: 401, message: 'Could not validate token' }));

    await expect(fetchTokenAccount(TOKEN)).rejects.toMatchObject({ status: 401, message: 'Could not validate token' });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});

describe('verifyTokenForAccount', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("accepts a token for the tag's account, named by ID or by numeric ID", async () => {
    mockFetch(accounts({ id: 'acct-1', aid: 12, name: 'Acme' }), accounts({ id: 'acct-1', aid: 12, name: 'Acme' }));

    await expect(verifyTokenForAccount(TOKEN, 'acct-1')).resolves.toMatchObject({ name: 'Acme' });
    await expect(verifyTokenForAccount(TOKEN, '12')).resolves.toMatchObject({ name: 'Acme' });
  });

  it('turns down a Content Manager token for another account', async () => {
    mockFetch(forbidden, contentConfigs({ id: 'cfg-1', aid: 99, account_id: 'other' }));

    const error = await verifyTokenForAccount(TOKEN, 'acct-1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TokenAccountMismatchError);
    expect((error as TokenAccountMismatchError).tokenAccountName).toBeUndefined();
  });

  it('turns down a token for another account, and says which', async () => {
    mockFetch(accounts({ id: 'other', aid: 99, name: 'Other Co' }));

    const error = await verifyTokenForAccount(TOKEN, 'acct-1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TokenAccountMismatchError);
    expect((error as TokenAccountMismatchError).tokenAccountName).toBe('Other Co');
  });
});

describe('getTokenProblem', () => {
  it.each([
    [new LyticsApiError(401, 'Could not validate token'), 'rejected'],
    [new LyticsApiError(403, 'Forbidden'), 'no-permission'],
    [new TokenAccountMismatchError('Other Co'), 'other-account'],
    [new TokenAccountUnverifiableError(), 'unverifiable'],
    [new LyticsApiError(500, 'oops'), 'failed'],
    [new TypeError('Failed to fetch'), 'failed'],
  ])('maps %s to %s', (error, problem) => {
    expect(getTokenProblem(error)).toBe(problem);
  });
});
