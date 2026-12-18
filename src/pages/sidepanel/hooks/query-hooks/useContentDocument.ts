import { useQuery } from '@tanstack/react-query';

import {
  ContentDocumentResult,
  fetchContentDocument,
  shouldRetryLyticsRequest,
  toDocumentLookupUrl,
} from '@root/src/pages/sidepanel/api/lyticsContentApi';

/** The query key for a page's document. Pages with the same scheme, host and path share it. */
export const contentDocumentQueryKey = (accountId: string | undefined, pageUrl: string) =>
  ['contentDocument', accountId, toDocumentLookupUrl(pageUrl)] as const;

/** Documents change slowly, so keep an answer for a few minutes before asking again. */
const DOCUMENT_STALE_TIME_MS = 5 * 60 * 1000;

/**
 * The document Lytics keeps for the page in the current tab. It is keyed by the page's scheme, host and path,
 * so query string and fragment changes in a single-page app don't ask again, but moving to another page does.
 */
export const useContentDocument = (accountId: string | undefined, pageUrl: string) => {
  const lookupUrl = toDocumentLookupUrl(pageUrl);

  return useQuery<ContentDocumentResult>({
    queryKey: contentDocumentQueryKey(accountId, pageUrl),
    queryFn: ({ signal }) => fetchContentDocument(accountId as string, lookupUrl as string, { signal }),
    enabled: Boolean(accountId && lookupUrl),
    staleTime: DOCUMENT_STALE_TIME_MS,
    retry: shouldRetryLyticsRequest,
  });
};
