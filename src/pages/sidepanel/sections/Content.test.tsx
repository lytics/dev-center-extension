import '@testing-library/jest-dom';

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { act, fireEvent, screen, within } from '@testing-library/react';

import { SAVE_POLL_MS } from '@root/src/pages/sidepanel/hooks/useDocumentEdits';
import { resetMemoryTokenStore } from '@root/test-utils/memoryTokenStore';
import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';
import { renderWithQueryClient } from '@root/test-utils/renderWithQueryClient';

import Content from './Content';

vi.mock('@root/src/shared/storages/tokenStorage', async () => {
  const { memoryTokenStore } = await import('@root/test-utils/memoryTokenStore');
  return { lyticsTokenStore: memoryTokenStore, default: memoryTokenStore };
});

const entity = {
  url: 'shop.example.com/products/widget',
  https: true,
  description: 'Blue widget',
  long_description: 'A blue widget for every occasion.',
  type: 'html',
  language: 'en',
  created: '2026-11-02T10:15:00Z',
  fetched: '2026-12-01T08:00:00Z',
  httpstatus: '200',
  httpfailures: '0',
  enriched: { meta: 1764576000 },
  global: { Widgets: 0.82, Blue: 0.4, Gadgets: 0.3 },
  _segments: ['widgets'],
};

const PAGE_URL = 'https://shop.example.com/products/widget?utm_source=mail';

const notFound = () =>
  jsonResponse(404, { status: 404, errors: [{ code: 'ENTITY-NOTFOUND-012', message: 'Entity not found' }] });
const found = (doc: Record<string, unknown>) => jsonResponse(200, { data: { entity: doc }, status: 200 });
const noContent = () => ({ ok: true, status: 204, statusText: '', json: async () => undefined }) as Response;

/** Answers like Lytics: the saved document is whatever `lytics.saved` holds when the page asks for it. */
const fakeLytics = (answers: { analyze?: () => Response; editTopic?: () => Response } = {}) => {
  const lytics: { saved?: Record<string, unknown> } = { saved: undefined };
  const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async input => {
    const url = String(input);
    if (url.includes('/v2/content/entity/')) return lytics.saved ? found(lytics.saved) : notFound();
    if (url.includes('/api/content/doc/classify') && answers.analyze) return answers.analyze();
    if (url.includes('/topic/') && answers.editTopic) return answers.editTopic();
    throw new Error(`Unexpected request: ${url}`);
  });
  const documentRequests = () => fetchSpy.mock.calls.filter(([url]) => String(url).includes('/v2/content/entity/'));
  return { lytics, fetchSpy, documentRequests };
};

/** Lets the page look for the saved document again, as it does every few seconds while Lytics saves. */
const waitForNextLook = () => act(() => vi.advanceTimersByTimeAsync(SAVE_POLL_MS));

describe('Content', () => {
  beforeEach(() => {
    resetMemoryTokenStore();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("shows the page's document, content health, topics and collections", async () => {
    mockFetch(jsonResponse(200, { data: { entity }, status: 200 }));

    renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);

    const header = await screen.findByRole('region', { name: 'Blue widget' });
    expect(header).toHaveTextContent('A blue widget for every occasion.');
    expect(header).toHaveTextContent('shop.example.com/products/widget');
    expect(header).toHaveTextContent('First seenNov 2, 2026');
    expect(within(header).getByRole('link', { name: 'Open this document in Lytics' })).toHaveAttribute(
      'href',
      'https://app.lytics.com/content/index/documents/url/shop.example.com%2Fproducts%2Fwidget',
    );

    const health = screen.getByRole('region', { name: 'Content health' });
    expect(health).toHaveTextContent('2 things to fix.4 of 6 checks pass.');
    const checks = within(health).getByRole('list', { name: 'Content checks' });
    expect(checks).toHaveTextContent('Passing: FetchedHTTP 200');
    expect(checks).toHaveTextContent('Needs attention: No image');
    expect(checks).toHaveTextContent('Needs attention: Description is short (33 characters)');

    expect(screen.getByText("What it's about")).toBeInTheDocument();
    expect(screen.getByLabelText('Widgets: 82%')).toBeInTheDocument();
    expect(screen.getByLabelText('widgets collection')).toBeInTheDocument();

    expect(screen.getByRole('region', { name: 'Analyze this page' })).toHaveTextContent(
      'Have Lytics fetch and analyze this page again now',
    );
  });

  it('says when Lytics has no document for the page, with a link to the Content Index', async () => {
    mockFetch(
      jsonResponse(404, { status: 404, errors: [{ code: 'ENTITY-NOTFOUND-012', message: 'Entity not found' }] }),
    );

    renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);

    const message = await screen.findByRole('status', { name: 'Not in the Content Index' });
    expect(within(message).getByRole('link', { name: 'Open the Content Index' })).toHaveAttribute(
      'href',
      'https://app.lytics.com/content/index',
    );
    expect(screen.getByRole('region', { name: 'Analyze this page' })).toHaveTextContent(
      'and add it to the Content Index',
    );
  });

  it('waits for the tag before asking Lytics', () => {
    const fetchSpy = mockFetch(jsonResponse(200, {}));

    renderWithQueryClient(<Content pageUrl={PAGE_URL} />);

    expect(screen.getByRole('status', { name: 'Waiting for the tag' })).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it.each(['chrome://extensions/', 'http://localhost:3000/', 'https://shop.example.com:8443/cart'])(
    "explains that Lytics can't look up %s, without asking it",
    pageUrl => {
      const fetchSpy = mockFetch(jsonResponse(200, { data: { entity }, status: 200 }));

      renderWithQueryClient(<Content accountId="acct" pageUrl={pageUrl} />);

      expect(screen.getByRole('status', { name: "Lytics can't look up this page" })).toBeInTheDocument();
      expect(fetchSpy).not.toHaveBeenCalled();
    },
  );

  it('offers to try again when the request fails', async () => {
    const fetchSpy = mockFetch(
      jsonResponse(403, { status: 403, errors: [{ code: 'FORBIDDEN', message: 'nope' }] }),
      jsonResponse(200, { data: { entity }, status: 200 }),
    );

    renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);

    const message = await screen.findByRole('status', { name: "Couldn't load this page's document" });
    fireEvent.click(within(message).getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('region', { name: 'Blue widget' })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });

  it('loads the new page when the tab moves to another one, but not for a new query string', async () => {
    const fetchSpy = mockFetch(jsonResponse(200, { data: { entity }, status: 200 }));

    const { rerender } = renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);
    await screen.findByRole('region', { name: 'Blue widget' });

    rerender(<Content accountId="acct" pageUrl="https://shop.example.com/products/widget?utm_source=ads#top" />);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    rerender(<Content accountId="acct" pageUrl="https://shop.example.com/cart" />);
    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(2));
    expect(String(fetchSpy.mock.calls[1][0])).toContain(encodeURIComponent('https://shop.example.com/cart'));
  });
  describe('with a token', () => {
    beforeEach(() => {
      resetMemoryTokenStore({ acct: { token: 'token-abc', accountName: 'Acme', connectedAt: 1 } });
      vi.useFakeTimers({ shouldAdvanceTime: true });
    });

    it("shows a page Lytics just analyzed at once, then says when it's saved", async () => {
      const { lytics } = fakeLytics({ analyze: () => jsonResponse(200, { status: 200, data: entity }) });
      renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);

      fireEvent.click(await screen.findByRole('button', { name: 'Analyze this page' }));

      // The analysis, before Lytics has saved it
      const header = await screen.findByRole('region', { name: 'Blue widget' });
      expect(header).toHaveTextContent('A blue widget for every occasion.');
      expect(screen.getByRole('region', { name: 'Content health' })).toHaveTextContent('2 things to fix.');
      const card = screen.getByRole('region', { name: 'Analyze this page' });
      expect(within(card).getByRole('status')).toHaveTextContent('Saving to the Content Index…');
      const changes = within(card).getByRole('list', { name: 'What changed' });
      expect(changes).toHaveTextContent('New to the Content Index.');
      expect(changes).toHaveTextContent('New topics: Widgets, Blue, Gadgets');
      expect(screen.getByText('You can edit topics once Lytics has saved the new analysis.')).toBeInTheDocument();

      // Lytics saves it, and the page sees that the next time it looks
      lytics.saved = entity;
      await waitForNextLook();

      expect(await within(card).findByText('Saved to the Content Index.')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Remove Gadgets' })).toBeInTheDocument();
    });

    it("says what a new analysis changed, and shows it in place of what's saved", async () => {
      const analyzed = {
        ...entity,
        description: 'Blue widgets',
        primary_image: 'https://cdn.example.com/widget.png',
        fetched: '2026-12-18T09:00:00Z',
        global: { Widgets: 0.9, Kitchen: 0.5, Blue: 0.4 },
      };
      const { lytics } = fakeLytics({ analyze: () => jsonResponse(200, { status: 200, data: analyzed }) });
      lytics.saved = entity;
      renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);

      fireEvent.click(await screen.findByRole('button', { name: 'Analyze again' }));

      const changes = await screen.findByRole('list', { name: 'What changed' });
      expect(
        within(changes)
          .getAllByRole('listitem')
          .map(item => item.textContent),
      ).toEqual(['New title: Blue widgets', 'Image found', 'New topics: Kitchen', 'Dropped topics: Gadgets']);
      expect(screen.getByRole('region', { name: 'Blue widgets' })).toBeInTheDocument();
      expect(screen.getByLabelText('Kitchen: 50%')).toBeInTheDocument();
      expect(screen.queryByLabelText('Gadgets: 30%')).not.toBeInTheDocument();
      expect(screen.getByRole('region', { name: 'Content health' })).not.toHaveTextContent('No image');
    });

    it('takes a topic off at once, and keeps it off while Lytics saves the change', async () => {
      const { lytics, documentRequests } = fakeLytics({ editTopic: noContent });
      lytics.saved = entity;
      renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);

      fireEvent.click(await screen.findByRole('button', { name: 'Remove Gadgets' }));

      const topics = screen.getByRole('region', { name: "What it's about" });
      expect(await within(topics).findByText('Saving to the Content Index…')).toBeInTheDocument();
      expect(within(topics).queryByText('Gadgets')).not.toBeInTheDocument();

      // Lytics hasn't saved it the first time the page looks again
      await waitForNextLook();
      expect(documentRequests()).toHaveLength(2);
      expect(within(topics).queryByText('Gadgets')).not.toBeInTheDocument();

      lytics.saved = { ...entity, global: { Widgets: 0.82, Blue: 0.4, Gadgets: 0 } };
      await waitForNextLook();

      expect(await within(topics).findByText('Saved to the Content Index.')).toBeInTheDocument();
      expect(within(topics).queryByText('Gadgets')).not.toBeInTheDocument();

      // Saved, so the page stops looking
      const requests = documentRequests().length;
      await waitForNextLook();
      expect(documentRequests()).toHaveLength(requests);
    });

    it('adds a topic at once, at the top', async () => {
      const { lytics } = fakeLytics({ editTopic: () => jsonResponse(200, { status: 200, data: {} }) });
      lytics.saved = entity;
      renderWithQueryClient(<Content accountId="acct" pageUrl={PAGE_URL} />);

      fireEvent.change(await screen.findByLabelText('Add a topic'), { target: { value: 'kitchen tools' } });
      fireEvent.click(screen.getByRole('button', { name: 'Add' }));

      const topics = screen.getByRole('region', { name: "What it's about" });
      expect(await within(topics).findByLabelText('Kitchen Tools: 100%')).toBeInTheDocument();
      expect(within(topics).getAllByRole('listitem')[0]).toHaveTextContent('Kitchen Tools');
    });
  });
});
