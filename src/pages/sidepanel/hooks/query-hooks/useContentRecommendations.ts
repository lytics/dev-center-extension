import { useQuery } from '@tanstack/react-query';

import { fetchContentRecommendations, shouldRetryLyticsRequest } from '@root/src/pages/sidepanel/api/lyticsContentApi';
import { ContentRecommendation } from '@root/src/shared/models/contentModel';

const RECOMMENDATIONS_STALE_TIME_MS = 5 * 60 * 1000;

/**
 * Content recommendations for a visitor. Keyed by account and visitor ID only, so profile updates for the
 * same visitor don't ask again.
 */
export const useContentRecommendations = (accountId: string | undefined, uid: string | undefined) =>
  useQuery<ContentRecommendation[]>({
    queryKey: ['contentRecommendations', accountId, uid],
    queryFn: ({ signal }) => fetchContentRecommendations(accountId as string, uid as string, { signal }),
    enabled: Boolean(accountId && uid),
    staleTime: RECOMMENDATIONS_STALE_TIME_MS,
    retry: shouldRetryLyticsRequest,
  });
