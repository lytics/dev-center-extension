import { BaseStorage, createStorage, StorageType } from '@src/shared/storages/base';

/** A Lytics API token the user connected for one account. */
export interface LyticsTokenConnection {
  token: string;
  /** The account's name, if the token could read it when it was checked. */
  accountName?: string;
  /** When the token expires (RFC 3339), if Lytics said. */
  expires?: string;
  connectedAt: number;
}

/** Connected tokens, by the Lytics account ID tags use (`cid`). */
export type LyticsTokenConnections = Record<string, LyticsTokenConnection>;

export interface LyticsTokenStorage extends BaseStorage<LyticsTokenConnections> {
  connect: (accountId: string, connection: LyticsTokenConnection) => Promise<void>;
  disconnect: (accountId: string) => Promise<void>;
}

const LYTICS_TOKENS_STORAGE_KEY = 'lyticsApiTokens';

/**
 * Session storage, so Chrome forgets the tokens when it closes. No storage in the extension opens session
 * storage to content scripts, so the tokens stay out of the scripts that run in every page.
 */
const storage = createStorage<LyticsTokenConnections>(
  LYTICS_TOKENS_STORAGE_KEY,
  {},
  { storageType: StorageType.Session, liveUpdate: true },
);

/** Lytics API tokens the user connected, at most one per account. */
export const lyticsTokenStore: LyticsTokenStorage = {
  ...storage,
  connect: (accountId, connection) => storage.set(current => ({ ...(current ?? {}), [accountId]: connection })),
  disconnect: accountId =>
    storage.set(current => Object.fromEntries(Object.entries(current ?? {}).filter(([id]) => id !== accountId))),
};

export default lyticsTokenStore;
