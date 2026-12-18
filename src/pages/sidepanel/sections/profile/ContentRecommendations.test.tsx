import '@testing-library/jest-dom';

import React from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, screen, within } from '@testing-library/react';

import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';
import { renderWithQueryClient } from '@root/test-utils/renderWithQueryClient';

import { ContentRecommendations } from './ContentRecommendations';

const item = (index: number, extra: Record<string, unknown> = {}) => ({
  id: `-${index}`,
  url: `example.com/page-${index}`,
  https: true,
  title: `Page ${index}`,
  description: `Summary ${index}`,
  confidence: 0.5 - index / 100,
  visited: false,
  topic_relevances: { Alpha: 0.9, Beta: 0.5, Gamma: 0.1 },
  ...extra,
});

const recommendations = (...items: unknown[]) => jsonResponse(200, { status: 200, message: 'success', data: items });

describe('ContentRecommendations', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists recommended pages with their confidence and top topics', async () => {
    mockFetch(recommendations(item(1, { visited: true }), item(2)));

    renderWithQueryClient(<ContentRecommendations accountId="acct" uid="uid-1" />);

    const link = await screen.findByRole('link', { name: 'Page 1' });
    expect(link).toHaveAttribute('href', 'https://example.com/page-1');
    const row = link.closest('li') as HTMLElement;
    expect(row).toHaveTextContent('example.com/page-1');
    expect(row).toHaveTextContent('Confidence 0.49');
    expect(within(row).getByText('Alpha')).toBeInTheDocument();
    expect(within(row).getByText('Beta')).toBeInTheDocument();
    expect(within(row).queryByText('Gamma')).not.toBeInTheDocument();
    expect(within(row).getByText('Visited')).toBeInTheDocument();
  });

  it('shows the first few, and the rest on "Show all"', async () => {
    mockFetch(recommendations(item(1), item(2), item(3), item(4), item(5)));

    renderWithQueryClient(<ContentRecommendations accountId="acct" uid="uid-1" previewLimit={3} />);

    await screen.findByRole('link', { name: 'Page 3' });
    expect(screen.queryByRole('link', { name: 'Page 4' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Show all (5)' }));
    expect(screen.getByRole('link', { name: 'Page 5' })).toBeInTheDocument();
  });

  it('says when there is nothing to recommend', async () => {
    mockFetch(recommendations());

    renderWithQueryClient(<ContentRecommendations accountId="acct" uid="uid-1" />);

    expect(await screen.findByText('No recommendations for this visitor yet.')).toBeInTheDocument();
  });

  it("waits for the tag's account before asking Lytics", () => {
    const fetchSpy = mockFetch(recommendations());

    renderWithQueryClient(<ContentRecommendations uid="uid-1" />);

    expect(screen.getByText(/The tag hasn't sent its config yet/)).toBeInTheDocument();
    expect(screen.queryByText(/visitor ID/)).not.toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('does not ask Lytics without a visitor ID', () => {
    const fetchSpy = mockFetch(recommendations());

    renderWithQueryClient(<ContentRecommendations accountId="acct" />);

    expect(screen.getByText(/This profile has no visitor ID/)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('explains when recommendations are off for the account', async () => {
    mockFetch(
      jsonResponse(401, { status: 401, message: 'content recommendations not enabled for account', data: null }),
    );

    renderWithQueryClient(<ContentRecommendations accountId="acct" uid="uid-1" />);

    expect(await screen.findByText("Content recommendations aren't on for this account.")).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Learn more about content recommendations' })).toBeInTheDocument();
  });

  it("explains when the account doesn't take requests from the extension", async () => {
    mockFetch(jsonResponse(401, { status: 401, message: 'Unauthorized', data: null }));

    renderWithQueryClient(<ContentRecommendations accountId="acct" uid="uid-1" />);

    expect(await screen.findByText(/doesn't take recommendation requests from the extension/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('offers to try again after a failure', async () => {
    const fetchSpy = mockFetch(
      jsonResponse(400, { status: 400, message: 'something odd', data: null }),
      recommendations(item(1)),
    );

    renderWithQueryClient(<ContentRecommendations accountId="acct" uid="uid-1" />);

    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: 'Page 1' })).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledTimes(2);
  });
});
