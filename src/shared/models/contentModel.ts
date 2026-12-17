/** A page's content record in Lytics, which the Lytics app calls a document. */
export interface ContentDocument {
  /** Host and path, without the scheme or query string. */
  url: string;
  https: boolean;
  /** The page title. Lytics stores it in the record's `description` field. */
  title?: string;
  /** The page summary, from the record's `long_description` field. */
  summary?: string;
  primaryImage?: string;
  type?: string;
  language?: string;
  /** RFC 3339 dates. `created` is when Lytics first saw the page. */
  created?: string;
  fetched?: string;
  updated?: string;
  /** HTTP status from the last fetch; -1 means Lytics couldn't connect. */
  httpStatus?: number;
  httpFailures: number;
  /** Enrichment source → unix seconds of its last run; 0 means it never ran. */
  enriched: Record<string, number>;
  /** Topic → relevance, 0 to 1. Topics with no weight are left out. */
  topics: Record<string, number>;
  /** Slugs of the collections the page is in. */
  collections: string[];
}

/** A page Lytics would recommend to a visitor. */
export interface ContentRecommendation {
  /** The page's hashed URL, when Lytics returns it. */
  id?: string;
  /** Host and path, without the scheme. */
  url: string;
  https: boolean;
  title?: string;
  summary?: string;
  primaryImage?: string;
  /** How closely the page matches the visitor's interests, 0 to 1. */
  confidence: number;
  visited: boolean;
  /** Topic → relevance, 0 to 1. */
  topics: Record<string, number>;
}
