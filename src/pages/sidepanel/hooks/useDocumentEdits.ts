import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  analyzeContentPage,
  ContentDocumentResult,
  removeDocumentTopic,
  setDocumentTopic,
  toDocumentLookupUrl,
} from '@root/src/pages/sidepanel/api/lyticsContentApi';
import {
  contentDocumentQueryKey,
  useContentDocument,
} from '@root/src/pages/sidepanel/hooks/query-hooks/useContentDocument';
import {
  applyDocumentEdits,
  DocumentEdits,
  getPendingDocumentEdits,
  hasDocumentEdits,
  NO_DOCUMENT_EDITS,
} from '@root/src/pages/sidepanel/utils/documentEdits';
import { ContentDocument } from '@root/src/shared/models/contentModel';

/** How often to look for a change in the Content Index while Lytics saves it. */
export const SAVE_POLL_MS = 3 * 1000;

/** How long to keep looking before saying Lytics is taking a while. */
export const SAVE_WAIT_MS = 2 * 60 * 1000;

/** Kept while the side panel is open, so edits still show after a visit to another section. */
const EDITS_GC_TIME_MS = 30 * 60 * 1000;

export type SaveState = 'saved' | 'saving' | 'slow';

export const documentEditsQueryKey = (accountId: string | undefined, pageUrl: string) =>
  ['contentDocumentEdits', accountId, toDocumentLookupUrl(pageUrl)] as const;

const savedDocumentOf = (result?: ContentDocumentResult): ContentDocument | undefined =>
  result?.status === 'found' ? result.document : undefined;

/** Whether Lytics has saved a change yet, or is taking longer than it usually does. */
export const getSaveState = (isPending: boolean, since: number | undefined, now = Date.now()): SaveState => {
  if (!isPending) return 'saved';
  return since !== undefined && now - since > SAVE_WAIT_MS ? 'slow' : 'saving';
};

/** The changes made to the page's document from the extension that the Content Index doesn't show yet. */
export const useDocumentEdits = (accountId: string | undefined, pageUrl: string) => {
  const queryClient = useQueryClient();
  const { data: edits = NO_DOCUMENT_EDITS } = useQuery<DocumentEdits>({
    queryKey: documentEditsQueryKey(accountId, pageUrl),
    queryFn: () => NO_DOCUMENT_EDITS,
    initialData: NO_DOCUMENT_EDITS,
    staleTime: Infinity,
    gcTime: EDITS_GC_TIME_MS,
  });

  const updateEdits = useCallback(
    (update: (current: DocumentEdits) => DocumentEdits) =>
      queryClient.setQueryData<DocumentEdits>(documentEditsQueryKey(accountId, pageUrl), current =>
        update(current ?? NO_DOCUMENT_EDITS),
      ),
    [queryClient, accountId, pageUrl],
  );

  return { edits, updateEdits };
};

/**
 * The page's document as the extension shows it: the saved one, with any changes Lytics hasn't saved yet. While
 * there are some, it asks for the saved document every few seconds, and drops each change once it's saved.
 */
export const usePageDocument = (accountId: string | undefined, pageUrl: string) => {
  const { edits, updateEdits } = useDocumentEdits(accountId, pageUrl);
  const editsRef = useRef(edits);
  editsRef.current = edits;

  const query = useContentDocument(accountId, pageUrl, {
    refetchInterval: ({ state }) => {
      const pending = getPendingDocumentEdits(savedDocumentOf(state.data), editsRef.current);
      return hasDocumentEdits(pending) && getSaveState(true, pending.since) === 'saving' ? SAVE_POLL_MS : false;
    },
  });

  const savedDocument = savedDocumentOf(query.data);
  const pending = useMemo(() => getPendingDocumentEdits(savedDocument, edits), [savedDocument, edits]);

  useEffect(() => {
    if (pending !== edits) updateEdits(() => pending);
  }, [pending, edits, updateEdits]);

  // Shows "taking a while" once Lytics has had its usual time, after the last look
  const [, setTimedOutAt] = useState(0);
  const isSaving = hasDocumentEdits(pending);
  useEffect(() => {
    if (!isSaving || pending.since === undefined) return undefined;
    const remaining = pending.since + SAVE_WAIT_MS - Date.now();
    if (remaining < 0) return undefined;
    const timer = setTimeout(() => setTimedOutAt(Date.now()), remaining + 1);
    return () => clearTimeout(timer);
  }, [isSaving, pending.since]);

  return {
    query,
    savedDocument,
    document: useMemo(() => applyDocumentEdits(savedDocument, pending), [savedDocument, pending]),
  };
};

export interface AnalyzeResult {
  /** The document as the page showed it before. */
  before?: ContentDocument;
  /** The document Lytics made; undefined if its answer didn't include one. */
  after?: ContentDocument;
}

/**
 * Has Lytics analyze the page now. Its answer shows at once, in place of the saved document, until the
 * Content Index has it. The analysis replaces topic edits that haven't been saved.
 */
export const useAnalyzePage = (accountId: string, pageUrl: string) => {
  const queryClient = useQueryClient();
  const { updateEdits } = useDocumentEdits(accountId, pageUrl);
  return useMutation<AnalyzeResult, Error, string>({
    mutationFn: async token => {
      const saved = savedDocumentOf(queryClient.getQueryData(contentDocumentQueryKey(accountId, pageUrl)));
      const edits = queryClient.getQueryData<DocumentEdits>(documentEditsQueryKey(accountId, pageUrl));
      const before = applyDocumentEdits(saved, edits ?? NO_DOCUMENT_EDITS);
      const after = await analyzeContentPage(token, pageUrl);
      return { before, after };
    },
    onSuccess: ({ after }) => {
      if (after) {
        updateEdits(() => ({ analyzed: after, topics: {}, since: Date.now() }));
      } else {
        queryClient.invalidateQueries({ queryKey: contentDocumentQueryKey(accountId, pageUrl) });
      }
    },
  });
};

export interface TopicEdit {
  token: string;
  label: string;
  /** 0 takes the topic off. */
  relevance: number;
}

/** Gives the page's document a topic, or takes one off. The change shows at once. */
export const useEditTopic = (accountId: string, pageUrl: string) => {
  const { updateEdits } = useDocumentEdits(accountId, pageUrl);
  return useMutation<void, Error, TopicEdit>({
    mutationFn: ({ token, label, relevance }) =>
      relevance > 0 ? setDocumentTopic(token, pageUrl, label, relevance) : removeDocumentTopic(token, pageUrl, label),
    onSuccess: (_, { label, relevance }) =>
      updateEdits(edits => ({ ...edits, topics: { ...edits.topics, [label]: relevance }, since: Date.now() })),
  });
};
