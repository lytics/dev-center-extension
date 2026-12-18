import '@testing-library/jest-dom';

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, screen, within } from '@testing-library/react';

import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';
import { renderWithQueryClient } from '@root/test-utils/renderWithQueryClient';

import Content from './Content';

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

describe('Content', () => {
  afterEach(() => {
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
});
