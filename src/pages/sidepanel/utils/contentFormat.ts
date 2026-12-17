import { format, fromUnixTime, isValid, parseISO } from 'date-fns';

export interface TopicWeight {
  label: string;
  /** 0 to 1 */
  value: number;
}

/** Fills `{name}` placeholders in a text template. */
export const fillTemplate = (template: string, values: Record<string, string | number>): string =>
  template.replace(/\{(\w+)\}/g, (match, name: string) => (name in values ? String(values[name]) : match));

const DATE_FORMAT = 'MMM d, yyyy';

/** An RFC 3339 date as "Dec 3, 2026", or undefined if it isn't a date. */
export const formatDocumentDate = (value?: string): string | undefined => {
  if (!value) return undefined;
  const date = parseISO(value);
  return isValid(date) ? format(date, DATE_FORMAT) : undefined;
};

/** Unix seconds as "Dec 3, 2026"; undefined for 0 (never) or a missing value. */
export const formatUnixDate = (seconds?: number): string | undefined => {
  if (!seconds || seconds <= 0) return undefined;
  const date = fromUnixTime(seconds);
  return isValid(date) ? format(date, DATE_FORMAT) : undefined;
};

/** The newest enrichment time, in unix seconds; 0 if no source has run. */
export const getLatestEnrichment = (enriched: Record<string, number>): number =>
  Object.values(enriched).reduce((latest, seconds) => (seconds > latest ? seconds : latest), 0);

/** A link to a page Lytics stores as host and path. */
export const toPageHref = (url: string, https: boolean): string => `${https ? 'https' : 'http'}://${url}`;

/** Host and path without a trailing slash, for showing a page that has no title. */
export const toReadableUrl = (url: string): string => url.replace(/\/+$/, '');

/** Topics by weight, highest first. */
export const getTopTopics = (topics: Record<string, number>, limit?: number): TopicWeight[] => {
  const sorted = Object.entries(topics)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
  return limit === undefined ? sorted : sorted.slice(0, limit);
};

/** A 0 to 1 score with two decimals, the way the Lytics app shows topic relevance and confidence. */
export const formatScore = (value: number): string => value.toFixed(2);
