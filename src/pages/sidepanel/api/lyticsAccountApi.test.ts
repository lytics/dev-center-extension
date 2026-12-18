import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';

import { LyticsApiError } from './lyticsApi';
import {
  fetchTokenAccount,
  getTokenProblem,
  TokenAccountMismatchError,
  verifyTokenForAccount,
} from './lyticsAccountApi';

const TOKEN = 'token-abc';

const accounts = (...data: unknown[]) => jsonResponse(200, { status: 200, message: 'success', data });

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

  it("fails when it can't tell which account the token acts on", async () => {
    mockFetch(accounts());

    await expect(fetchTokenAccount(TOKEN)).rejects.toBeInstanceOf(LyticsApiError);
  });

  it('passes on what Lytics says about a token it refuses', async () => {
    mockFetch(jsonResponse(401, { status: 401, message: 'Could not validate token' }));

    await expect(fetchTokenAccount(TOKEN)).rejects.toMatchObject({ status: 401, message: 'Could not validate token' });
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
    [new LyticsApiError(500, 'oops'), 'failed'],
    [new TypeError('Failed to fetch'), 'failed'],
  ])('maps %s to %s', (error, problem) => {
    expect(getTokenProblem(error)).toBe(problem);
  });
});
