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
