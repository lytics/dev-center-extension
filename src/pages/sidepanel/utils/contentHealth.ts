import { appContent, TextContent } from '@root/src/shared/content/appContent';
import { ContentDocument } from '@root/src/shared/models/contentModel';
import { fillTemplate } from '@root/src/pages/sidepanel/utils/contentFormat';

/**
 * The content checks the Lytics app runs on a document (its Content health section), with the same thresholds.
 */
export const MIN_TOPICS = 3;
export const MIN_DESCRIPTION_LENGTH = 140;
export const MAX_FETCH_FAILURES = 4;
const HTTP_GONE = 410;

/** `waiting`: Lytics hasn't read the page yet. `unreadable`: it stopped trying. */
export type ReadState = 'read' | 'waiting' | 'unreadable';
export type HealthStatus = 'pass' | 'warn' | 'fail';
export type HealthCheckId = 'fetched' | 'enriched' | 'image' | 'topics' | 'collections' | 'description';

export interface HealthCheck {
  id: HealthCheckId;
  status: HealthStatus;
  label: string;
  detail?: string;
}

export interface HealthSummary {
  headline: string;
  detail: string;
}

type HealthText = TextContent<typeof appContent.contentHealth>;

const enrichmentSources = (document: ContentDocument): string[] =>
  Object.entries(document.enriched)
    .filter(([, seconds]) => seconds > 0)
    .map(([source]) => source);

export const getReadState = (document: ContentDocument): ReadState => {
  if (document.httpStatus === HTTP_GONE || document.httpFailures >= MAX_FETCH_FAILURES) return 'unreadable';
  if (enrichmentSources(document).length === 0 && document.httpFailures === 0) return 'waiting';
  return 'read';
};

export const getHealthChecks = (
  document: ContentDocument,
  textContent: HealthText = appContent.contentHealth,
): HealthCheck[] => {
  const text = textContent.checks;
  const sources = enrichmentSources(document);
  const topicCount = Object.keys(document.topics).length;
  const collectionCount = document.collections.length;
  const summaryLength = document.summary?.length ?? 0;

  const fetched: HealthCheck =
    document.httpStatus === undefined
      ? { id: 'fetched', status: 'warn', label: text.notFetched }
      : document.httpStatus === 200
        ? {
            id: 'fetched',
            status: 'pass',
            label: text.fetched,
            detail: fillTemplate(text.fetchedDetail, { status: 200 }),
          }
        : {
            id: 'fetched',
            status: 'fail',
            label: text.fetchFailed,
            detail:
              document.httpStatus < 0
                ? text.couldNotConnect
                : fillTemplate(text.fetchFailedDetail, { status: document.httpStatus }),
          };

  return [
    fetched,
    sources.length > 0
      ? {
          id: 'enriched',
          status: 'pass',
          label: text.enriched,
          detail: fillTemplate(text.enrichedDetail, { sources: sources.join(', ') }),
        }
      : { id: 'enriched', status: 'warn', label: text.notEnriched },
    document.primaryImage
      ? { id: 'image', status: 'pass', label: text.imageFound }
      : { id: 'image', status: 'warn', label: text.noImage },
    {
      id: 'topics',
      status: topicCount >= MIN_TOPICS ? 'pass' : 'warn',
      label:
        topicCount === 0
          ? text.noTopics
          : fillTemplate(topicCount === 1 ? text.oneTopic : text.topics, { count: topicCount }),
      detail: topicCount >= MIN_TOPICS ? text.topicsEnough : fillTemplate(text.topicsTooFew, { min: MIN_TOPICS }),
    },
    collectionCount > 0
      ? {
          id: 'collections',
          status: 'pass',
          label: fillTemplate(collectionCount === 1 ? text.inOneCollection : text.inCollections, {
            count: collectionCount,
          }),
        }
      : { id: 'collections', status: 'warn', label: text.notInCollection },
    summaryLength >= MIN_DESCRIPTION_LENGTH
      ? {
          id: 'description',
          status: 'pass',
          label: text.description,
          detail: fillTemplate(text.descriptionDetail, { length: summaryLength }),
        }
      : {
          id: 'description',
          status: 'warn',
          label:
            summaryLength === 0 ? text.noDescription : fillTemplate(text.shortDescription, { length: summaryLength }),
          detail: fillTemplate(text.descriptionHint, { min: MIN_DESCRIPTION_LENGTH }),
        },
  ];
};

export const summarizeHealth = (
  checks: HealthCheck[],
  readState: ReadState,
  textContent: HealthText = appContent.contentHealth,
): HealthSummary => {
  if (readState === 'waiting') return { headline: textContent.waitingHeadline, detail: textContent.waitingDetail };
  if (readState === 'unreadable') {
    return { headline: textContent.unreadableHeadline, detail: textContent.unreadableDetail };
  }

  const problems = checks.filter(check => check.status !== 'pass');
  const passed = checks.length - problems.length;

  if (problems.length === 0) {
    return {
      headline: textContent.readyHeadline,
      detail: fillTemplate(textContent.allPassDetail, { count: checks.length }),
    };
  }
  if (problems.length === 1) {
    return {
      headline: `${problems[0].label}.`,
      detail: fillTemplate(textContent.oneProblemDetail, { count: passed }),
    };
  }
  return {
    headline: fillTemplate(textContent.manyProblemsHeadline, { count: problems.length }),
    detail: fillTemplate(textContent.manyProblemsDetail, { passed, total: checks.length }),
  };
};
