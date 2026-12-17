/**
 * Pure utility functions for tag activity operations
 * These functions are easily testable and have no side effects
 */

import moment from 'moment';
import { EventModel } from '@root/src/shared/models/eventModel';

/**
 * Formats a timestamp as relative time (e.g., "2 minutes ago")
 * @param timestamp - Unix timestamp in milliseconds
 * @returns Formatted relative time string or "No activity yet" if undefined
 */
export const formatLastActivity = (timestamp: number | undefined): string => {
  if (!timestamp) {
    return 'No activity yet';
  }
  return moment(timestamp).fromNow();
};

/**
 * Gets the most recent activity timestamp from tagActivity array
 * @param tagActivity - Array of event models
 * @returns Most recent timestamp or undefined if no events
 */
export const getLastActivityTimestamp = (tagActivity: EventModel[]): number | undefined => {
  if (!tagActivity || tagActivity.length === 0) {
    return undefined;
  }

  const mostRecent = tagActivity.reduce((latest, current) => {
    return current.ts > latest.ts ? current : latest;
  });

  return mostRecent.ts;
};

/**
 * Returns events newest first, or only the newest `limit` of them.
 * Events are stored in arrival order, so events with the same timestamp keep the later arrival first.
 * @param tagActivity - Array of event models, in arrival order
 * @param limit - Optional maximum number of events to return
 * @returns Events sorted newest first
 */
export const getRecentActivity = (tagActivity: EventModel[] | null | undefined, limit?: number): EventModel[] => {
  if (!tagActivity) {
    return [];
  }

  const newestFirst = tagActivity
    .filter(Boolean)
    .reverse()
    .sort((a, b) => b.ts - a.ts);

  return limit === undefined ? newestFirst : newestFirst.slice(0, limit);
};

/**
 * Pairs each event with a React key that stays the same as new events arrive.
 * Events that share a timestamp and type get a numeric suffix so keys stay unique.
 * @param events - Events in display order
 * @returns The events with their keys
 */
export const withActivityKeys = (events: EventModel[]): { key: string; event: EventModel }[] => {
  const seen = new Map<string, number>();

  return events.map(event => {
    const base = `${event.ts}-${event.type}`;
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return { key: count === 0 ? base : `${base}-${count}`, event };
  });
};

/**
 * Returns the data a collect event sent, or undefined for other events or an empty payload.
 * jstag sends collect data as a form-encoded POST body (parsedBodyDataObj); older or image-based
 * sends put it in the query string (queryParamObj). The parser fills both, often with an empty object,
 * so they are merged rather than picked with `||`.
 * @param event - The tag activity event
 * @returns The collected key/value data, or undefined
 */
export const getEventPayload = (event: EventModel): Record<string, unknown> | undefined => {
  if (event.type !== 'collect-data') {
    return undefined;
  }

  const payload = { ...(event.queryParamObj ?? {}), ...(event.parsedBodyDataObj ?? {}) };
  return Object.keys(payload).length > 0 ? payload : undefined;
};

/**
 * Turns the page URL jstag sends (usually without a protocol) into its path, e.g. "/products/widget".
 */
const getPagePath = (url: unknown): string | undefined => {
  if (typeof url !== 'string' || url.length === 0) {
    return undefined;
  }

  try {
    return new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`).pathname;
  } catch {
    return undefined;
  }
};

/**
 * A short label that tells collect events apart: the event name (`_e`, or `event`) and the page path,
 * e.g. "pv · /products/widget". Undefined when the payload has neither.
 * @param event - The tag activity event
 * @returns The label, or undefined
 */
export const getEventSummary = (event: EventModel): string | undefined => {
  const payload = getEventPayload(event);
  if (!payload) {
    return undefined;
  }

  const rawName = payload._e ?? payload.event;
  const name = typeof rawName === 'string' && rawName.length > 0 ? rawName : undefined;
  const parts = [name, getPagePath(payload.url)].filter(Boolean);

  return parts.length > 0 ? parts.join(' · ') : undefined;
};
