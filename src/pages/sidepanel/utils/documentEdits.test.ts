import { describe, expect, it } from 'vitest';

import { ContentDocument } from '@root/src/shared/models/contentModel';

import {
  applyDocumentEdits,
  DocumentEdits,
  getDocumentChanges,
  getPendingDocumentEdits,
  hasDocumentChanges,
  NO_DOCUMENT_EDITS,
} from './documentEdits';

const saved: ContentDocument = {
  url: 'shop.example.com/products/widget',
  https: true,
  title: 'Blue widget',
  summary: 'A blue widget.',
  created: '2026-11-02T10:15:00Z',
  fetched: '2026-12-01T08:00:00Z',
  httpFailures: 0,
  enriched: {},
  topics: { Widgets: 0.82, Blue: 0.4, Gadgets: 0.3 },
  collections: ['widgets'],
};

const analyzed: ContentDocument = {
  ...saved,
  title: 'Blue widgets',
  primaryImage: 'https://cdn.example.com/widget.png',
  created: undefined,
  fetched: '2026-12-18T09:00:00Z',
  topics: { Widgets: 0.9, Blue: 0.1, Kitchen: 0.5 },
  collections: [],
};

describe('applyDocumentEdits', () => {
  it('shows the saved document when there are no edits', () => {
    expect(applyDocumentEdits(saved, NO_DOCUMENT_EDITS)).toBe(saved);
    expect(applyDocumentEdits(undefined, NO_DOCUMENT_EDITS)).toBeUndefined();
  });

  it('shows the analysis in place of the saved document, keeping what only the index knows', () => {
    expect(applyDocumentEdits(saved, { analyzed, topics: {} })).toEqual({
      ...analyzed,
      created: '2026-11-02T10:15:00Z',
      collections: ['widgets'],
    });
  });

  it('shows an analyzed page the index has never had', () => {
    expect(applyDocumentEdits(undefined, { analyzed, topics: {} })).toEqual(analyzed);
  });

  it('adds, reweights and takes off topics', () => {
    const edits: DocumentEdits = { topics: { Kitchen: 1, Blue: 0.6, Gadgets: 0 } };

    expect(applyDocumentEdits(saved, edits)?.topics).toEqual({ Widgets: 0.82, Blue: 0.6, Kitchen: 1 });
    expect(saved.topics).toEqual({ Widgets: 0.82, Blue: 0.4, Gadgets: 0.3 });
  });
});

describe('getPendingDocumentEdits', () => {
  it('keeps an analysis until the saved document was fetched when the analysis fetched the page', () => {
    const edits: DocumentEdits = { analyzed, topics: {}, since: Date.parse('2026-12-18T09:00:01Z') };

    expect(getPendingDocumentEdits(saved, edits)).toBe(edits);
    expect(getPendingDocumentEdits({ ...saved, fetched: '2026-12-18T09:00:00Z' }, edits).analyzed).toBeUndefined();
    expect(getPendingDocumentEdits(undefined, edits)).toBe(edits);
  });

  it("uses when the analysis was made if Lytics didn't say when it fetched the page", () => {
    const edits: DocumentEdits = {
      analyzed: { ...analyzed, fetched: undefined },
      topics: {},
      since: Date.parse('2026-12-18T09:00:00Z'),
    };

    expect(getPendingDocumentEdits(saved, edits).analyzed).toBeDefined();
    expect(getPendingDocumentEdits({ ...saved, fetched: '2026-12-18T09:00:30Z' }, edits).analyzed).toBeUndefined();
  });

  it('keeps each topic edit until the saved document has it', () => {
    const edits: DocumentEdits = { topics: { Kitchen: 1, Gadgets: 0, Blue: 0.6 }, since: 1 };
    const partlySaved = { ...saved, topics: { Widgets: 0.82, Blue: 0.4, Kitchen: 1 } };

    expect(getPendingDocumentEdits(partlySaved, edits)).toEqual({ topics: { Blue: 0.6 }, since: 1 });
    expect(
      getPendingDocumentEdits({ ...saved, topics: { Widgets: 0.82, Blue: 0.6, Kitchen: 0.999 } }, edits).topics,
    ).toEqual({});
  });

  it('returns the same edits when nothing new was saved, so callers can tell', () => {
    const edits: DocumentEdits = { topics: { Kitchen: 1 }, since: 1 };

    expect(getPendingDocumentEdits(saved, edits)).toBe(edits);
    expect(getPendingDocumentEdits(saved, NO_DOCUMENT_EDITS)).toBe(NO_DOCUMENT_EDITS);
  });
});

describe('getDocumentChanges', () => {
  it('lists what the new analysis changed, strongest topics first', () => {
    const changes = getDocumentChanges(saved, analyzed);

    expect(changes).toEqual({
      isNew: false,
      fields: [
        { field: 'title', change: 'changed', value: 'Blue widgets' },
        { field: 'primaryImage', change: 'added', value: 'https://cdn.example.com/widget.png' },
      ],
      topics: { added: ['Kitchen'], dropped: ['Gadgets'], stronger: [], weaker: ['Blue'] },
    });
    expect(hasDocumentChanges(changes)).toBe(true);
  });

  it('says what went missing', () => {
    const changes = getDocumentChanges(saved, { ...saved, summary: '  ' });

    expect(changes.fields).toEqual([{ field: 'summary', change: 'removed', value: undefined }]);
  });

  it('only points out topic weights that moved by 0.1 or more', () => {
    const changes = getDocumentChanges(saved, { ...saved, topics: { Widgets: 0.92, Blue: 0.35, Gadgets: 0.3 } });

    expect(changes.topics).toEqual({ added: [], dropped: [], stronger: ['Widgets'], weaker: [] });
  });

  it('lists everything as found for a page Lytics never had', () => {
    const changes = getDocumentChanges(undefined, analyzed);

    expect(changes.isNew).toBe(true);
    expect(changes.fields.map(field => field.field)).toEqual(['title', 'summary', 'primaryImage']);
    expect(changes.topics.added).toEqual(['Widgets', 'Kitchen', 'Blue']);
  });

  it('has nothing to say when nothing changed', () => {
    expect(hasDocumentChanges(getDocumentChanges(saved, { ...saved, fetched: '2026-12-18T09:00:00Z' }))).toBe(false);
  });
});
