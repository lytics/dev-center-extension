export interface ProfileAttribute {
  name: string;
  /** The value as display text; empty when the profile has no value for it. */
  value: string;
}

/** Fields that have their own card in the profile summary (Audience Membership, Interests). */
const FIELDS_SHOWN_ELSEWHERE = new Set(['segments', 'lytics_content']);

/**
 * Leaves out internal fields (`_id`, `_uid`, `_modified`, ...), behavior scores, which have their own
 * card, and the fields listed above.
 */
const isListedAttribute = (name: string): boolean =>
  !name.startsWith('_') && !name.startsWith('score_') && !FIELDS_SHOWN_ELSEWHERE.has(name);

const isPlainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

export const formatAttributeValue = (value: unknown): string => {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return String(value);
  if (Array.isArray(value) && value.every(item => item === null || typeof item !== 'object')) {
    return value.filter(item => item !== null && item !== undefined).join(', ');
  }
  if (isPlainRecord(value) && Object.keys(value).length === 0) return '';

  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return '';
  }
};

/** The profile's attributes, sorted by name, as the web tag received them. */
export const getProfileAttributes = (user: unknown): ProfileAttribute[] => {
  if (!isPlainRecord(user)) return [];

  return Object.keys(user)
    .filter(isListedAttribute)
    .sort((a, b) => a.localeCompare(b))
    .map(name => ({ name, value: formatAttributeValue(user[name]) }));
};
