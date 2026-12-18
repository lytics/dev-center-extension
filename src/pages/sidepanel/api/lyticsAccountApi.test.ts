import { afterEach, describe, expect, it, vi } from 'vitest';

import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';

import { LyticsApiError } from './lyticsApi';
import {
  fetchTokenIdentity,
  getTokenProblem,
  TokenAccountMismatchError,
  TokenAccountUnverifiableError,
  TokenNotAcceptedError,
  verifyTokenForAccount,
} from './lyticsAccountApi';

const TOKEN = 'token-abc';

const success = (data: unknown) => jsonResponse(200, { status: 200, message: 'success', data });
const whoami = (account: unknown, credential: unknown = { type: 'api_token', scopes: ['content_manager'] }) =>
  success({ account, credential });
const accounts = (...data: unknown[]) => success(data);
const contentConfigs = (...data: unknown[]) => success(data);
const notFound = jsonResponse(404, { status: 404, message: 'Not Found' });
const forbidden = jsonResponse(403, { status: 403, message: 'Forbidden' });
const unauthorized = jsonResponse(401, { status: 401, message: 'Could not validate token' });
const noToken = jsonResponse(403, { status: 403, message: 'Not authorized: No token' });

const requestedPaths = (fetchSpy: ReturnType<typeof mockFetch>) =>
  fetchSpy.mock.calls.map(([url]) => String(url).replace('https://api.lytics.io', ''));

describe('fetchTokenIdentity', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('with whoami', () => {
    it("reads the token's account and expiry in one call, with the token only in the Authorization header", async () => {
      const fetchSpy = mockFetch(
        whoami({ aid: 12, id: 'acct-1', name: 'Acme' }, { type: 'api_token', expires: '2027-01-31T00:00:00Z' }),
      );

      await expect(fetchTokenIdentity(TOKEN)).resolves.toEqual({
        account: { id: 'acct-1', aid: 12, name: 'Acme' },
        expires: '2027-01-31T00:00:00Z',
      });

      expect(requestedPaths(fetchSpy)).toEqual(['/v2/whoami']);
      const [url, init] = fetchSpy.mock.calls[0];
      expect(String(url)).not.toContain(TOKEN);
      expect(init).toEqual(expect.objectContaining({ headers: { Authorization: TOKEN }, credentials: 'omit' }));
    });

    it("has no expiry for a token that doesn't expire", async () => {
      mockFetch(whoami({ aid: 12, id: 'acct-1', name: 'Acme' }));

      await expect(fetchTokenIdentity(TOKEN)).resolves.toEqual({ account: { id: 'acct-1', aid: 12, name: 'Acme' } });
    });

    it("falls back when Lytics doesn't have whoami, or answers in a shape this doesn't know", async () => {
      const fetchSpy = mockFetch(notFound, accounts({ id: 'acct-1', aid: 12, name: 'Acme', parent_id: 'acct-1' }));
      await expect(fetchTokenIdentity(TOKEN)).resolves.toEqual({ account: { id: 'acct-1', aid: 12, name: 'Acme' } });
      expect(requestedPaths(fetchSpy)).toEqual(['/v2/whoami', '/api/account']);

      vi.restoreAllMocks();
      mockFetch(success({ who: 'renamed' }), accounts({ id: 'acct-1', aid: 12, name: 'Acme' }));
      await expect(fetchTokenIdentity(TOKEN)).resolves.toEqual({ account: { id: 'acct-1', aid: 12, name: 'Acme' } });
    });

    it('stops if the check was cancelled', async () => {
      const controller = new AbortController();
      controller.abort();
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new DOMException('Aborted', 'AbortError'));

      await expect(fetchTokenIdentity(TOKEN, { signal: controller.signal })).rejects.toThrow('Aborted');
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('without whoami', () => {
    it("picks a parent account's own account out of its child accounts", async () => {
      mockFetch(
        notFound,
        accounts(
          { id: 'child-1', aid: 2, name: 'Child one', parent_id: 'parent' },
          { id: 'parent', aid: 1, name: 'Parent', parent_id: 'parent' },
          { id: 'child-2', aid: 3, name: 'Child two', parent_id: 'parent' },
        ),
      );

      await expect(fetchTokenIdentity(TOKEN)).resolves.toEqual({ account: { id: 'parent', aid: 1, name: 'Parent' } });
    });

    it("reads the account's supertopic configs when the token can't read its account", async () => {
      const fetchSpy = mockFetch(
        notFound,
        forbidden,
        contentConfigs({ id: 'cfg-1', aid: 12, account_id: 'acct-1' }, { id: 'cfg-2', aid: 12, account_id: 'acct-1' }),
      );

      await expect(fetchTokenIdentity(TOKEN)).resolves.toEqual({ account: { id: 'acct-1', aid: 12 } });
      expect(requestedPaths(fetchSpy)).toEqual(['/v2/whoami', '/api/account', '/api/content/config']);
    });

    it("can't check a token whose account has no supertopic config naming it", async () => {
      mockFetch(notFound, forbidden, contentConfigs());
      await expect(fetchTokenIdentity(TOKEN)).rejects.toBeInstanceOf(TokenAccountUnverifiableError);

      vi.restoreAllMocks();
      // A config without its account ID can't be matched to the tag, so it doesn't count
      mockFetch(notFound, forbidden, contentConfigs({ id: 'cfg-1', aid: 12 }));
      await expect(fetchTokenIdentity(TOKEN)).rejects.toBeInstanceOf(TokenAccountUnverifiableError);

      vi.restoreAllMocks();
      mockFetch(notFound, accounts(), contentConfigs());
      await expect(fetchTokenIdentity(TOKEN)).rejects.toBeInstanceOf(TokenAccountUnverifiableError);
    });

    it('says a token without either permission has no permission', async () => {
      mockFetch(notFound, forbidden, forbidden);

      const error = await fetchTokenIdentity(TOKEN).catch((e: unknown) => e);
      expect(getTokenProblem(error)).toBe('no-permission');
    });
  });

  it.each([
    ['401', unauthorized],
    ['403 for a token Lytics has no record of', noToken],
    // whoami checks no role, so a 403 from it means the same, however Lytics words it
    ['403 worded some other way', jsonResponse(403, { status: 403, message: 'Not authorized: Access denied' })],
  ])("stops at whoami's %s: Lytics didn't accept the token", async (_, response) => {
    const fetchSpy = mockFetch(response);

    const error = await fetchTokenIdentity(TOKEN).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TokenNotAcceptedError);
    expect(getTokenProblem(error)).toBe('rejected');
    expect(requestedPaths(fetchSpy)).toEqual(['/v2/whoami']);
  });

  it("passes on what Lytics says about a token it refuses, where it doesn't have whoami yet", async () => {
    const fetchSpy = mockFetch(notFound, unauthorized);

    await expect(fetchTokenIdentity(TOKEN)).rejects.toMatchObject({ status: 401, message: 'Could not validate token' });
    expect(requestedPaths(fetchSpy)).toEqual(['/v2/whoami', '/api/account']);
  });
});

describe("fetchTokenIdentity with a token Lytics has no record of, where it doesn't have whoami yet", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('says Lytics turned it down, not that it lacks a permission', async () => {
    const fetchSpy = mockFetch(notFound, noToken);

    const error = await fetchTokenIdentity(TOKEN).catch((e: unknown) => e);
    expect(getTokenProblem(error)).toBe('rejected');
    // Lytics answers this on every route, so asking for the content settings wouldn't change the answer
    expect(requestedPaths(fetchSpy)).toEqual(['/v2/whoami', '/api/account']);
  });
});

describe('verifyTokenForAccount', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("accepts a token for the tag's account, named by ID or by numeric ID", async () => {
    mockFetch(whoami({ aid: 12, id: 'acct-1', name: 'Acme' }));

    await expect(verifyTokenForAccount(TOKEN, 'acct-1')).resolves.toMatchObject({ account: { name: 'Acme' } });
    await expect(verifyTokenForAccount(TOKEN, '12')).resolves.toMatchObject({ account: { name: 'Acme' } });
  });

  it('turns down a token for another account, and says which', async () => {
    mockFetch(whoami({ aid: 99, id: 'other', name: 'Other Co' }));

    const error = await verifyTokenForAccount(TOKEN, 'acct-1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TokenAccountMismatchError);
    expect((error as TokenAccountMismatchError).tokenAccountName).toBe('Other Co');
  });

  it('turns down a token for another account found through its supertopic configs', async () => {
    mockFetch(notFound, forbidden, contentConfigs({ id: 'cfg-1', aid: 99, account_id: 'other' }));

    const error = await verifyTokenForAccount(TOKEN, 'acct-1').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TokenAccountMismatchError);
    expect((error as TokenAccountMismatchError).tokenAccountName).toBeUndefined();
  });
});

describe('getTokenProblem', () => {
  it.each([
    [new LyticsApiError(401, 'Could not validate token'), 'rejected'],
    [new LyticsApiError(403, 'Forbidden'), 'no-permission'],
    [new LyticsApiError(403, 'Not authorized: No token'), 'rejected'],
    [new TokenAccountMismatchError('Other Co'), 'other-account'],
    [new TokenAccountUnverifiableError(), 'unverifiable'],
    [new LyticsApiError(500, 'oops'), 'failed'],
    [new TypeError('Failed to fetch'), 'failed'],
  ])('maps %s to %s', (error, problem) => {
    expect(getTokenProblem(error)).toBe(problem);
  });
});
