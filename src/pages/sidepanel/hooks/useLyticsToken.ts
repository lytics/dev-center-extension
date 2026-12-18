import { useSyncExternalStore } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { TokenIdentity, verifyTokenForAccount } from '@root/src/pages/sidepanel/api/lyticsAccountApi';
import { analyzeContentPage } from '@root/src/pages/sidepanel/api/lyticsContentApi';
import { contentDocumentQueryKey } from '@root/src/pages/sidepanel/hooks/query-hooks/useContentDocument';
import { lyticsTokenStore, LyticsTokenConnection } from '@root/src/shared/storages/tokenStorage';

interface LyticsTokenState {
  /** True until the stored tokens have been read. */
  isLoading: boolean;
  /** The token connected for the account, if any. */
  connection?: LyticsTokenConnection;
}

/** The API token the user connected for an account. */
export const useLyticsToken = (accountId?: string): LyticsTokenState => {
  const connections = useSyncExternalStore(lyticsTokenStore.subscribe, lyticsTokenStore.getSnapshot);
  return {
    isLoading: connections === null,
    connection: accountId && connections ? connections[accountId] : undefined,
  };
};

/** Checks a token against Lytics and keeps it for the account if it acts on that account. */
export const useConnectLyticsToken = (accountId: string) =>
  useMutation<TokenIdentity, Error, string>({
    mutationFn: async token => {
      const identity = await verifyTokenForAccount(token, accountId);
      await lyticsTokenStore.connect(accountId, {
        token,
        accountName: identity.account.name,
        expires: identity.expires,
        connectedAt: Date.now(),
      });
      return identity;
    },
  });

/** Has Lytics analyze the page now, then asks for its document again. */
export const useAnalyzePage = (accountId: string, pageUrl: string) => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: token => analyzeContentPage(token, pageUrl),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: contentDocumentQueryKey(accountId, pageUrl) }),
  });
};
