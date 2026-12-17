import { describe, expect, it } from 'vitest';

import { formatAttributeValue, getProfileAttributes } from './profileAttributes';

describe('getProfileAttributes', () => {
  it('leaves out internal fields, scores, segments and interests, and sorts by name', () => {
    const user = {
      _id: 'id-1',
      _uid: 'uid-1',
      _modified: '2026-06-01T00:00:00Z',
      score_frequency: 40,
      segments: ['all'],
      lytics_content: { Home: 1 },
      email_domain: 'example.com',
      channels: ['web'],
      Visits: 3,
    };

    expect(getProfileAttributes(user)).toEqual([
      { name: 'channels', value: 'web' },
      { name: 'email_domain', value: 'example.com' },
      { name: 'Visits', value: '3' },
    ]);
  });

  it('returns nothing when there is no profile', () => {
    expect(getProfileAttributes(undefined)).toEqual([]);
    expect(getProfileAttributes(null)).toEqual([]);
    expect(getProfileAttributes(['a'])).toEqual([]);
    expect(getProfileAttributes('profile')).toEqual([]);
  });
});

describe('formatAttributeValue', () => {
  it('shows text, numbers and booleans as they are', () => {
    expect(formatAttributeValue('example.com')).toBe('example.com');
    expect(formatAttributeValue(0)).toBe('0');
    expect(formatAttributeValue(false)).toBe('false');
  });

  it('joins lists of plain values', () => {
    expect(formatAttributeValue(['web', 'email', null])).toBe('web, email');
  });

  it('shows objects and lists of objects as JSON', () => {
    expect(formatAttributeValue({ mon: 2, tue: 5 })).toBe('{"mon":2,"tue":5}');
    expect(formatAttributeValue([{ id: 1 }])).toBe('[{"id":1}]');
  });

  it('is empty for missing values', () => {
    expect(formatAttributeValue(null)).toBe('');
    expect(formatAttributeValue(undefined)).toBe('');
    expect(formatAttributeValue([])).toBe('');
    expect(formatAttributeValue({})).toBe('');
  });
});
