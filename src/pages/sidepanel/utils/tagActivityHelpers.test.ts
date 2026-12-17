import { describe, it, expect } from 'vitest';
import {
  formatLastActivity,
  getEventPayload,
  getEventSummary,
  getLastActivityTimestamp,
  getRecentActivity,
  withActivityKeys,
} from './tagActivityHelpers';
import { EventModel } from '@root/src/shared/models/eventModel';

describe('tagActivityHelpers', () => {
  describe('formatLastActivity', () => {
    it('should return "No activity yet" when timestamp is undefined', () => {
      expect(formatLastActivity(undefined)).toBe('No activity yet');
    });

    it('should format timestamp as relative time', () => {
      const fiveMinutesAgo = Date.now() - 5 * 60 * 1000;
      const result = formatLastActivity(fiveMinutesAgo);
      expect(result).toContain('minutes ago');
    });

    it('should format recent timestamp correctly', () => {
      const fewSecondsAgo = Date.now() - 10 * 1000;
      const result = formatLastActivity(fewSecondsAgo);
      expect(result).toContain('seconds ago');
    });

    it('should format old timestamp correctly', () => {
      const twoDaysAgo = Date.now() - 2 * 24 * 60 * 60 * 1000;
      const result = formatLastActivity(twoDaysAgo);
      expect(result).toContain('days ago');
    });
  });

  describe('getLastActivityTimestamp', () => {
    it('should return undefined when tagActivity is empty array', () => {
      expect(getLastActivityTimestamp([])).toBeUndefined();
    });

    it('should return undefined when tagActivity is null', () => {
      expect(getLastActivityTimestamp(null as any)).toBeUndefined();
    });

    it('should return undefined when tagActivity is undefined', () => {
      expect(getLastActivityTimestamp(undefined as any)).toBeUndefined();
    });

    it('should return the most recent timestamp from single event', () => {
      const events: EventModel[] = [
        {
          ts: 1000000,
          type: 'collect-data',
          description: 'Test event',
        },
      ];

      expect(getLastActivityTimestamp(events)).toBe(1000000);
    });

    it('should return the most recent timestamp from multiple events', () => {
      const events: EventModel[] = [
        { ts: 1000000, type: 'load-js-tag', description: 'First' },
        { ts: 3000000, type: 'collect-data', description: 'Third (most recent)' },
        { ts: 2000000, type: 'load-profile', description: 'Second' },
      ];

      expect(getLastActivityTimestamp(events)).toBe(3000000);
    });

    it('should handle events with same timestamp', () => {
      const events: EventModel[] = [
        { ts: 1000000, type: 'load-js-tag', description: 'First' },
        { ts: 1000000, type: 'collect-data', description: 'Second' },
      ];

      expect(getLastActivityTimestamp(events)).toBe(1000000);
    });
  });

  describe('getRecentActivity', () => {
    const events: EventModel[] = [
      { ts: 1000, type: 'load-js-tag' },
      { ts: 3000, type: 'load-profile' },
      { ts: 2000, type: 'collect-data' },
    ];

    it('returns an empty array for missing input', () => {
      expect(getRecentActivity(undefined)).toEqual([]);
      expect(getRecentActivity(null)).toEqual([]);
    });

    it('sorts newest first without changing the input', () => {
      expect(getRecentActivity(events).map(e => e.ts)).toEqual([3000, 2000, 1000]);
      expect(events.map(e => e.ts)).toEqual([1000, 3000, 2000]);
    });

    it('returns only the newest events when given a limit', () => {
      expect(getRecentActivity(events, 2).map(e => e.ts)).toEqual([3000, 2000]);
    });

    it('puts the later arrival first when timestamps tie, and skips empty entries', () => {
      const tied = [{ ts: 1000, type: 'first' }, null, { ts: 1000, type: 'second' }] as EventModel[];
      expect(getRecentActivity(tied).map(e => e.type)).toEqual(['second', 'first']);
    });
  });

  describe('withActivityKeys', () => {
    it('gives events with the same timestamp and type unique keys', () => {
      const events: EventModel[] = [
        { ts: 1000, type: 'collect-data' },
        { ts: 1000, type: 'collect-data' },
        { ts: 1000, type: 'load-profile' },
      ];

      expect(withActivityKeys(events).map(({ key }) => key)).toEqual([
        '1000-collect-data',
        '1000-collect-data-1',
        '1000-load-profile',
      ]);
    });
  });

  describe('getEventPayload', () => {
    it('uses the POST body when the query string is empty, as jstag sends it', () => {
      const event: EventModel = {
        ts: 1,
        type: 'collect-data',
        queryParamObj: {},
        parsedBodyDataObj: { _e: 'pv', url: 'shop.example.com/' },
      };

      expect(getEventPayload(event)).toEqual({ _e: 'pv', url: 'shop.example.com/' });
    });

    it('merges query string and body data', () => {
      const event: EventModel = {
        ts: 1,
        type: 'collect-data',
        queryParamObj: { _e: 'pv' },
        parsedBodyDataObj: { url: 'shop.example.com/' },
      };

      expect(getEventPayload(event)).toEqual({ _e: 'pv', url: 'shop.example.com/' });
    });

    it('returns undefined for an empty payload or a non-collect event', () => {
      expect(
        getEventPayload({ ts: 1, type: 'collect-data', queryParamObj: {}, parsedBodyDataObj: {} }),
      ).toBeUndefined();
      expect(getEventPayload({ ts: 1, type: 'load-js-tag', queryParamObj: { a: '1' } })).toBeUndefined();
    });
  });

  describe('getEventSummary', () => {
    const collect = (data: Record<string, string>): EventModel => ({
      ts: 1,
      type: 'collect-data',
      queryParamObj: {},
      parsedBodyDataObj: data,
    });

    it('combines the event name and the page path', () => {
      expect(getEventSummary(collect({ _e: 'pv', url: 'shop.example.com/products/widget?utm_source=x' }))).toBe(
        'pv · /products/widget',
      );
    });

    it('accepts a URL with a protocol', () => {
      expect(getEventSummary(collect({ _e: 'pv', url: 'https://shop.example.com/cart' }))).toBe('pv · /cart');
    });

    it('falls back to the event field, and shows whichever part exists', () => {
      expect(getEventSummary(collect({ event: 'signup' }))).toBe('signup');
      expect(getEventSummary(collect({ url: 'shop.example.com/' }))).toBe('/');
    });

    it('returns undefined when there is nothing to show', () => {
      expect(getEventSummary(collect({ _uid: 'abc' }))).toBeUndefined();
      expect(getEventSummary({ ts: 1, type: 'load-profile' })).toBeUndefined();
    });
  });
});
