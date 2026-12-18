import {
  asNumber,
  asString,
  isRecord,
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
  name: string;
}

/** Why a token can't be used for the page's account. */
export type TokenProblem = 'rejected' | 'no-permission' | 'other-account' | 'failed';

/** The token works, but for an account other than the one on the page. */
export class TokenAccountMismatchError extends Error {
  readonly tokenAccountName: string;

  constructor(tokenAccountName: string) {
    super('This token belongs to another account');
    this.name = 'TokenAccountMismatchError';
    this.tokenAccountName = tokenAccountName;
  }
}

const parseAccount = (raw: JsonRecord): TokenAccount | undefined => {
  const id = asString(raw.id);
  if (!id) return undefined;
  return { id, aid: asNumber(raw.aid), name: asString(raw.name) ?? id };
};

/**
 * The account a token acts on. Lytics lists the token's own account, or for a parent account's token, the
 * parent and its child accounts. Calls made with the token always act on its own account, the one that is its
 * own parent, so that is the one that counts.
 */
export const fetchTokenAccount = async (token: string, { signal }: RequestOptions = {}): Promise<TokenAccount> => {
  const response = await fetch(`${LYTICS_API_URL}/api/account`, {
    headers: tokenHeaders(token),
    credentials: 'omit',
    signal,
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new LyticsApiError(response.status, readV1Message(body) ?? response.statusText);
  }

  const data = isRecord(body) ? body.data : undefined;
  const listed = (Array.isArray(data) ? data : [data]).filter(isRecord);
  const own = listed.length === 1 ? listed[0] : listed.find(account => account.id && account.id === account.parent_id);
  const account = own && parseAccount(own);
  if (!account) {
    throw new LyticsApiError(response.status, 'Unexpected response from Lytics');
  }
  return account;
};

/** Whether a token's account is the one the tag names. Tags name it by ID, or older ones by numeric ID. */
export const isSameAccount = (account: TokenAccount, accountId: string): boolean =>
  account.id === accountId || (account.aid !== undefined && String(account.aid) === accountId);

/** Checks that a token works and acts on the page's account, before the extension keeps it. */
export const verifyTokenForAccount = async (
  token: string,
  accountId: string,
  options: RequestOptions = {},
): Promise<TokenAccount> => {
  const account = await fetchTokenAccount(token, options);
  if (!isSameAccount(account, accountId)) {
    throw new TokenAccountMismatchError(account.name);
  }
  return account;
};

export const getTokenProblem = (error: unknown): TokenProblem => {
  if (error instanceof TokenAccountMismatchError) return 'other-account';
  if (error instanceof LyticsApiError) {
    // Lytics answers 401 for a token it doesn't accept, and 403 for one without the permission
    if (error.status === 401) return 'rejected';
    if (error.status === 403) return 'no-permission';
  }
  return 'failed';
};
