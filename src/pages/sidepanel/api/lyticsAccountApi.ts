import {
  asNumber,
  asString,
  isRecord,
  isUnknownToken,
  JsonRecord,
  LyticsApiError,
  readJson,
  readV1Message,
  RequestOptions,
  tokenHeaders,
} from '@root/src/pages/sidepanel/api/lyticsApi';
import { LYTICS_API_URL } from '@root/src/shared/lyticsUrls';

/** The Lytics account an API token acts on. */
export interface TokenAccount {
  /** The account ID tags use (`cid`). */
  id: string;
  /** The numeric account ID, which some older tags use as their `cid`. */
  aid?: number;
  /** Only known when the token can read its account. */
  name?: string;
}

/** Who a token is: the account it acts on, and when it expires. */
export interface TokenIdentity {
  account: TokenAccount;
  /** When the token expires (RFC 3339). Only known from whoami, and absent for a token that never expires. */
  expires?: string;
}

/** Why a token can't be used for the page's account. */
export type TokenProblem = 'rejected' | 'no-permission' | 'other-account' | 'unverifiable' | 'failed';

/** The token works, but for an account other than the one on the page. */
export class TokenAccountMismatchError extends Error {
  readonly tokenAccountName?: string;

  constructor(tokenAccountName?: string) {
    super('This token belongs to another account');
    this.name = 'TokenAccountMismatchError';
    this.tokenAccountName = tokenAccountName;
  }
}

/** The token works, but nothing it can read says which account it acts on. */
export class TokenAccountUnverifiableError extends Error {
  constructor() {
    super('Lytics did not say which account this token acts on');
    this.name = 'TokenAccountUnverifiableError';
  }
}

/** Lytics didn't accept the token: whoami checks no role, so any 401 or 403 from it means this. */
export class TokenNotAcceptedError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'TokenNotAcceptedError';
    this.status = status;
  }
}

const getJson = async (path: string, token: string, signal?: AbortSignal): Promise<unknown> => {
  const response = await fetch(`${LYTICS_API_URL}${path}`, {
    headers: tokenHeaders(token),
    credentials: 'omit',
    signal,
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new LyticsApiError(response.status, readV1Message(body) ?? response.statusText);
  }
  return body;
};

const listData = (body: unknown): JsonRecord[] => {
  const data = isRecord(body) ? body.data : undefined;
  return (Array.isArray(data) ? data : [data]).filter(isRecord);
};

/**
 * From the account list: the token's own account, or for a parent account's token, which Lytics answers with
 * the parent and its child accounts, the parent (the one that is its own parent). Calls made with the token
 * always act on that account.
 */
const accountFromList = (accounts: JsonRecord[]): TokenAccount | undefined => {
  const own =
    accounts.length === 1 ? accounts[0] : accounts.find(account => account.id && account.id === account.parent_id);
  const id = own && asString(own.id);
  return id ? { id, aid: asNumber(own.aid), name: asString(own.name) } : undefined;
};

/** From the account's supertopic configs, which name the account they belong to. */
const accountFromContentConfigs = (configs: JsonRecord[]): TokenAccount | undefined => {
  const config = configs.find(entry => asString(entry.account_id));
  const id = config && asString(config.account_id);
  return id ? { id, aid: asNumber(config.aid) } : undefined;
};

/** From GET /v2/whoami: `{ data: { account: { id, aid, name }, credential: { expires } } }`. */
const identityFromWhoami = (body: unknown): TokenIdentity | undefined => {
  const data = isRecord(body) && isRecord(body.data) ? body.data : undefined;
  const account = data && isRecord(data.account) ? data.account : undefined;
  const id = account && asString(account.id);
  if (!data || !account || !id) return undefined;
  const credential = isRecord(data.credential) ? data.credential : undefined;
  return {
    account: { id, aid: asNumber(account.aid), name: asString(account.name) },
    expires: credential && asString(credential.expires),
  };
};

/**
 * The account a token acts on, from what the token can read.
 *
 * Reading the account needs a role with account access, which among roles a token can have only Admin has.
 * For other tokens (Lytics answers 403), the account's supertopic configs say which account they belong to;
 * a Content Manager token can read those. A token that can read neither, or whose account has no supertopic
 * config, can't be checked.
 */
const fetchAccountFromReadableData = async (token: string, signal?: AbortSignal): Promise<TokenAccount> => {
  try {
    const account = accountFromList(listData(await getJson('/api/account', token, signal)));
    if (account) return account;
  } catch (error) {
    if (!(error instanceof LyticsApiError && error.status === 403) || isUnknownToken(error)) throw error;
  }

  const account = accountFromContentConfigs(listData(await getJson('/api/content/config', token, signal)));
  if (!account) throw new TokenAccountUnverifiableError();
  return account;
};

/**
 * Who a token is. GET /v2/whoami answers for any valid token, whatever its roles, with the account's name and
 * the token's expiry. It checks no role, so a 401 or 403 from it means Lytics didn't accept the token, whatever
 * the message says. Before Lytics has it, the route doesn't exist and Lytics answers 404 without looking at the
 * token. Then, or if it answers in a shape this doesn't know, the check falls back to what the token can read.
 */
export const fetchTokenIdentity = async (token: string, { signal }: RequestOptions = {}): Promise<TokenIdentity> => {
  try {
    const identity = identityFromWhoami(await getJson('/v2/whoami', token, signal));
    if (identity) return identity;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof LyticsApiError && (error.status === 401 || error.status === 403)) {
      throw new TokenNotAcceptedError(error.status, error.message);
    }
  }
  return { account: await fetchAccountFromReadableData(token, signal) };
};

/** Whether a token's account is the one the tag names. Tags name it by ID, or older ones by numeric ID. */
export const isSameAccount = (account: TokenAccount, accountId: string): boolean =>
  account.id === accountId || (account.aid !== undefined && String(account.aid) === accountId);

/** Checks that a token works and acts on the page's account, before the extension keeps it. */
export const verifyTokenForAccount = async (
  token: string,
  accountId: string,
  options: RequestOptions = {},
): Promise<TokenIdentity> => {
  const identity = await fetchTokenIdentity(token, options);
  if (!isSameAccount(identity.account, accountId)) {
    throw new TokenAccountMismatchError(identity.account.name);
  }
  return identity;
};

export const getTokenProblem = (error: unknown): TokenProblem => {
  if (error instanceof TokenAccountMismatchError) return 'other-account';
  if (error instanceof TokenAccountUnverifiableError) return 'unverifiable';
  if (error instanceof TokenNotAcceptedError) return 'rejected';
  if (error instanceof LyticsApiError) {
    // From the fallback endpoints: 401 for a token Lytics doesn't accept, 403 for one without the permission,
    // except the 403 "No token" Lytics answers for a token it has no record of
    if (error.status === 401 || isUnknownToken(error)) return 'rejected';
    if (error.status === 403) return 'no-permission';
  }
  return 'failed';
};
