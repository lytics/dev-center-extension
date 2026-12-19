import '@testing-library/jest-dom';

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { act, fireEvent, screen, within } from '@testing-library/react';

import { documentEditsQueryKey } from '@root/src/pages/sidepanel/hooks/useDocumentEdits';
import { ContentDocument } from '@root/src/shared/models/contentModel';
import { resetMemoryTokenStore } from '@root/test-utils/memoryTokenStore';
import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';
import { renderWithQueryClient } from '@root/test-utils/renderWithQueryClient';

import { DocumentTopics } from './DocumentTopics';

vi.mock('@root/src/shared/storages/tokenStorage', async () => {
  const { memoryTokenStore: store } = await import('@root/test-utils/memoryTokenStore');
  return { lyticsTokenStore: store, default: store };
});

const PAGE_URL = 'https://shop.example.com/products/widget?utm_source=mail';
const TOPIC_URL = 'https://api.lytics.io/api/content/doc/hashedurl/url/topic';
const PAGE_PARAM = 'url=https%3A%2F%2Fshop.example.com%2Fproducts%2Fwidget';
const connected = { acct: { token: 'token-abc', accountName: 'Acme', connectedAt: 1 } };

const document: ContentDocument = {
  url: 'shop.example.com/products/widget',
  https: true,
  title: 'Blue widget',
  httpFailures: 0,
  enriched: {},
  topics: { Widgets: 0.82, Gadgets: 0.3 },
  collections: [],
};

const renderCard = (doc: ContentDocument = document) =>
  renderWithQueryClient(<DocumentTopics accountId="acct" pageUrl={PAGE_URL} document={doc} />);

describe('DocumentTopics', () => {
  beforeEach(() => {
    resetMemoryTokenStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists the topics, strongest first, and says how to edit them without a token', () => {
    renderCard();

    const card = screen.getByRole('region', { name: "What it's about" });
    const topics = within(card).getAllByRole('listitem');
    expect(topics.map(topic => topic.textContent)).toEqual(['Widgets', 'Gadgets']);
    expect(within(card).getByLabelText('Widgets: 82%')).toBeInTheDocument();
    expect(card).toHaveTextContent('To add or remove topics, connect an API token in Analyze this page.');
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
  });

  it('says when the page has no topics yet', () => {
    renderCard({ ...document, topics: {} });

    expect(screen.getByText(/Lytics hasn't found topics for this page yet/)).toBeInTheDocument();
  });

  describe('with a token', () => {
    beforeEach(() => {
      resetMemoryTokenStore(connected);
    });

    it('takes a topic off, then says Lytics is saving the change', async () => {
      const fetchSpy = mockFetch({ ok: true, status: 204, statusText: '', json: async () => undefined } as Response);
      renderCard();

      fireEvent.click(screen.getByRole('button', { name: 'Remove Gadgets' }));

      expect(await screen.findByRole('status')).toHaveTextContent('Saving to the Content Index…');
      const [url, init] = fetchSpy.mock.calls[0];
      expect(url).toBe(`${TOPIC_URL}/Gadgets?${PAGE_PARAM}`);
      expect(init).toEqual(expect.objectContaining({ method: 'DELETE', headers: { Authorization: 'token-abc' } }));
    });

    it('adds a topic the way Lytics stores it, at full relevance', async () => {
      const fetchSpy = mockFetch(jsonResponse(200, { status: 200, message: 'success', data: {} }));
      renderCard();

      const field = screen.getByLabelText('Add a topic');
      expect(screen.getByRole('button', { name: 'Add' })).toBeDisabled();
      fireEvent.change(field, { target: { value: ' kitchen  tools ' } });
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));

      expect(await screen.findByRole('status')).toHaveTextContent('Saving to the Content Index…');
      expect(fetchSpy.mock.calls[0][0]).toBe(`${TOPIC_URL}/Kitchen%20Tools?${PAGE_PARAM}&relevance=1`);
      expect(field).toHaveValue('');
    });

    it("says why Lytics didn't change the topics, and keeps them as they were", async () => {
      mockFetch(jsonResponse(403, { status: 403, message: 'Forbidden' }));
      renderCard();

      fireEvent.click(screen.getByRole('button', { name: 'Remove Gadgets' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        "This token can't change content. Use one with the Content Manager role.",
      );
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.getByText('Gadgets')).toBeInTheDocument();
    });

    it('waits for Lytics to save a new analysis before topics can be edited', async () => {
      const { queryClient } = renderCard();
      expect(screen.getByRole('button', { name: 'Remove Gadgets' })).toBeInTheDocument();

      act(() => {
        queryClient.setQueryData(documentEditsQueryKey('acct', PAGE_URL), {
          analyzed: document,
          topics: {},
          since: Date.now(),
        });
      });

      expect(
        await screen.findByText('You can edit topics once Lytics has saved the new analysis.'),
      ).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Remove Gadgets' })).not.toBeInTheDocument();
      expect(screen.queryByLabelText('Add a topic')).not.toBeInTheDocument();
    });
  });
});
