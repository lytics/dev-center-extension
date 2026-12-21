import { getTopTopics } from '@root/src/pages/sidepanel/utils/contentFormat';
import { ContentDocument } from '@root/src/shared/models/contentModel';

/**
 * Changes made to a page's document from the extension that the Content Index doesn't show yet. Lytics answers
 * a change at once and saves it in the background, so until the saved document catches up, the page shows it
 * with these applied.
 */
export interface DocumentEdits {
  /** The document Lytics made when it last analyzed the page. */
  analyzed?: ContentDocument;
  /** Topic → relevance set by hand; 0 takes the topic off. */
  topics: Record<string, number>;
  /** When the latest change was made (ms since the epoch). */
  since?: number;
}

export const NO_DOCUMENT_EDITS: DocumentEdits = { topics: {} };

/** How far apart two relevances can be and still count as the same, after Lytics rounds them. */
const RELEVANCE_TOLERANCE = 0.005;

/** Allowance for a document whose fetch time Lytics rounds, or one without a fetch time. */
const FETCHED_TOLERANCE_MS = 60 * 1000;

/** A change to topic weights at least this big is worth pointing out. */
export const TOPIC_WEIGHT_CHANGE = 0.1;

export const hasDocumentEdits = (edits: DocumentEdits): boolean =>
  Boolean(edits.analyzed) || Object.keys(edits.topics).length > 0;

const toTime = (value?: string): number => {
  const time = value ? Date.parse(value) : NaN;
  return Number.isNaN(time) ? 0 : time;
};

/** Whether the saved document has the analysis: it was fetched when the analysis fetched the page, or later. */
const hasAnalysis = (saved: ContentDocument, analyzed: ContentDocument, since = 0): boolean => {
  const analyzedAt = toTime(analyzed.fetched) || since;
  return toTime(saved.fetched) >= analyzedAt - FETCHED_TOLERANCE_MS;
};

const hasTopicEdit = (saved: ContentDocument, label: string, relevance: number): boolean => {
  const savedRelevance = saved.topics[label];
  if (relevance <= 0) return savedRelevance === undefined;
  return savedRelevance !== undefined && Math.abs(savedRelevance - relevance) <= RELEVANCE_TOLERANCE;
};

/** The edits the saved document doesn't show yet. Returns the same object when nothing has been saved since. */
export const getPendingDocumentEdits = (saved: ContentDocument | undefined, edits: DocumentEdits): DocumentEdits => {
  if (!saved || !hasDocumentEdits(edits)) return edits;

  const analyzed = edits.analyzed && !hasAnalysis(saved, edits.analyzed, edits.since) ? edits.analyzed : undefined;
  const topicEntries = Object.entries(edits.topics);
  const pendingTopics = topicEntries.filter(([label, relevance]) => !hasTopicEdit(saved, label, relevance));

  if (analyzed === edits.analyzed && pendingTopics.length === topicEntries.length) return edits;
  return { ...edits, analyzed, topics: Object.fromEntries(pendingTopics) };
};

/**
 * The document to show: the saved one, or the analyzed one until it's saved, with topic edits applied. The
 * analysis doesn't know which collections the page is in or when Lytics first saw it, so those stay as saved.
 */
export const applyDocumentEdits = (
  saved: ContentDocument | undefined,
  edits: DocumentEdits,
): ContentDocument | undefined => {
  const base = edits.analyzed
    ? {
        ...edits.analyzed,
        created: saved?.created ?? edits.analyzed.created,
        collections: saved?.collections ?? edits.analyzed.collections,
      }
    : saved;
  if (!base || Object.keys(edits.topics).length === 0) return base;

  const topics = { ...base.topics };
  Object.entries(edits.topics).forEach(([label, relevance]) => {
    if (relevance > 0) {
      topics[label] = relevance;
    } else {
      delete topics[label];
    }
  });
  return { ...base, topics };
};

export type DocumentField = 'title' | 'summary' | 'primaryImage';
export type FieldChange = 'added' | 'changed' | 'removed';

/** What changed between the document Lytics had and the one it made when it analyzed the page again. */
export interface DocumentChanges {
  /** Lytics didn't have the page before. */
  isNew: boolean;
  fields: Array<{ field: DocumentField; change: FieldChange; value?: string }>;
  /** Topic labels, strongest first. */
  topics: { added: string[]; dropped: string[]; stronger: string[]; weaker: string[] };
}

const FIELDS: DocumentField[] = ['title', 'summary', 'primaryImage'];

const getFieldChange = (before?: string, after?: string): FieldChange | undefined => {
  const had = Boolean(before?.trim());
  const has = Boolean(after?.trim());
  if (!had && has) return 'added';
  if (had && !has) return 'removed';
  if (had && has && before?.trim() !== after?.trim()) return 'changed';
  return undefined;
};

const labelsByWeight = (topics: Record<string, number>, keep: (label: string) => boolean): string[] =>
  getTopTopics(topics)
    .map(topic => topic.label)
    .filter(keep);

export const getDocumentChanges = (before: ContentDocument | undefined, after: ContentDocument): DocumentChanges => {
  const beforeTopics = before?.topics ?? {};
  const fields = FIELDS.flatMap(field => {
    const change = before ? getFieldChange(before[field], after[field]) : after[field] ? 'added' : undefined;
    return change ? [{ field, change, value: change === 'removed' ? undefined : after[field] }] : [];
  });

  const weightChange = (label: string): number => (after.topics[label] ?? 0) - (beforeTopics[label] ?? 0);
  const inBoth = (label: string): boolean => label in beforeTopics && label in after.topics;

  return {
    isNew: !before,
    fields,
    topics: {
      added: labelsByWeight(after.topics, label => !(label in beforeTopics)),
      dropped: labelsByWeight(beforeTopics, label => !(label in after.topics)),
      stronger: labelsByWeight(after.topics, label => inBoth(label) && weightChange(label) >= TOPIC_WEIGHT_CHANGE),
      weaker: labelsByWeight(beforeTopics, label => inBoth(label) && weightChange(label) <= -TOPIC_WEIGHT_CHANGE),
    },
  };
};

export const hasDocumentChanges = (changes: DocumentChanges): boolean =>
  changes.isNew || changes.fields.length > 0 || Object.values(changes.topics).some(labels => labels.length > 0);
