import '@testing-library/jest-dom';

import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fireEvent, screen, within } from '@testing-library/react';

import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';
import { renderWithQueryClient } from '@root/test-utils/renderWithQueryClient';
import { memoryTokenStore, resetMemoryTokenStore } from '@root/test-utils/memoryTokenStore';

import { AnalyzePage, LYTICS_TOKENS_URL } from './AnalyzePage';

vi.mock('@root/src/shared/storages/tokenStorage', async () => {
  const { memoryTokenStore } = await import('@root/test-utils/memoryTokenStore');
  return { lyticsTokenStore: memoryTokenStore, default: memoryTokenStore };
});

const PAGE_URL = 'https://shop.example.com/cart?utm_source=mail';
const connected = { acct: { token: 'token-abc', accountName: 'Acme', connectedAt: 1 } };

const renderCard = (isInIndex = false) =>
  renderWithQueryClient(<AnalyzePage accountId="acct" pageUrl={PAGE_URL} isInIndex={isInIndex} />);

const connectWith = (token: string) => {
  fireEvent.click(screen.getByRole('button', { name: 'Connect a token' }));
  fireEvent.change(screen.getByLabelText('Lytics API token'), { target: { value: token } });
  fireEvent.click(screen.getByRole('button', { name: 'Connect' }));
};

describe('AnalyzePage', () => {
  beforeEach(() => {
    resetMemoryTokenStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('without a token', () => {
    it("keeps a token once Lytics says it's for the page's account", async () => {
      const fetchSpy = mockFetch(
        jsonResponse(200, {
          status: 200,
          data: {
            account: { aid: 7, id: 'acct', name: 'Acme' },
            credential: { type: 'api_token', expires: '2099-03-01T12:00:00Z' },
          },
        }),
      );
      renderCard();

      expect(screen.getByText('This needs a Lytics API token for this account.')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Connect a token' }));
      expect(screen.getByRole('link', { name: 'Create a token in Lytics' })).toHaveAttribute('href', LYTICS_TOKENS_URL);
      fireEvent.change(screen.getByLabelText('Lytics API token'), { target: { value: '  token-abc  ' } });
      fireEvent.click(screen.getByRole('button', { name: 'Connect' }));

      expect(await screen.findByText('Using a token for Acme.')).toBeInTheDocument();
      expect(screen.getByText('It expires Mar 1, 2099.')).toBeInTheDocument();
      expect(memoryTokenStore.connect).toHaveBeenCalledWith(
        'acct',
        expect.objectContaining({ token: 'token-abc', accountName: 'Acme', expires: '2099-03-01T12:00:00Z' }),
      );
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.lytics.io/v2/whoami',
        expect.objectContaining({ headers: { Authorization: 'token-abc' } }),
      );
      expect(screen.queryByLabelText('Lytics API token')).not.toBeInTheDocument();
    });

    it('keeps a Content Manager token that Lytics matches to the account through its content settings', async () => {
      mockFetch(
        jsonResponse(404, { status: 404, message: 'Not Found' }),
        jsonResponse(403, { status: 403, message: 'Forbidden' }),
        jsonResponse(200, { status: 200, data: [{ id: 'cfg-1', aid: 7, account_id: 'acct' }] }),
      );
      renderCard();

      connectWith('token-abc');

      expect(await screen.findByText('Using a token for this account.')).toBeInTheDocument();
      expect(memoryTokenStore.connect).toHaveBeenCalledWith(
        'acct',
        expect.objectContaining({ token: 'token-abc', accountName: undefined }),
      );
    });

    it("won't keep a token it can't check", async () => {
      mockFetch(
        jsonResponse(404, { status: 404, message: 'Not Found' }),
        jsonResponse(403, { status: 403, message: 'Forbidden' }),
        jsonResponse(200, { status: 200, data: [] }),
      );
      renderCard();

      connectWith('token-abc');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        "Lytics didn't say which account this token is for, so the extension won't use it.",
      );
      expect(memoryTokenStore.connect).not.toHaveBeenCalled();
    });

    it("won't keep a token for another account", async () => {
      mockFetch(jsonResponse(200, { status: 200, data: { account: { id: 'other', name: 'Other Co' } } }));
      renderCard();

      connectWith('token-abc');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        "This token is for Other Co, not this page's account.",
      );
      expect(memoryTokenStore.connect).not.toHaveBeenCalled();
    });

    it("says when Lytics doesn't accept the token", async () => {
      mockFetch(jsonResponse(401, { status: 401, message: 'Could not validate token' }));
      renderCard();

      connectWith('token-abc');

      expect(await screen.findByRole('alert')).toHaveTextContent("Lytics didn't accept this token.");
      expect(memoryTokenStore.connect).not.toHaveBeenCalled();
    });

    it("can't connect without a token", () => {
      renderCard();

      fireEvent.click(screen.getByRole('button', { name: 'Connect a token' }));
      fireEvent.change(screen.getByLabelText('Lytics API token'), { target: { value: '   ' } });

      expect(screen.getByRole('button', { name: 'Connect' })).toBeDisabled();
    });
  });

  describe('with a token', () => {
    beforeEach(() => {
      resetMemoryTokenStore(connected);
    });

    it('has Lytics analyze the page, and says it can take a minute to show', async () => {
      const fetchSpy = mockFetch(jsonResponse(200, { status: 200, message: 'success', data: {} }));
      renderCard(true);

      fireEvent.click(screen.getByRole('button', { name: 'Analyze again' }));

      expect(await screen.findByRole('status')).toHaveTextContent('Lytics analyzed this page.');
      expect(screen.getByRole('button', { name: 'Check again' })).toBeInTheDocument();
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.lytics.io/api/content/doc/classify?url=https%3A%2F%2Fshop.example.com%2Fcart',
        expect.objectContaining({ method: 'POST', headers: { Authorization: 'token-abc' } }),
      );
    });

    it("says why Lytics didn't analyze the page", async () => {
      const message = 'Error enriching url; url path is not in the account setting "Content paths allowlist"';
      mockFetch(jsonResponse(400, { status: 400, message }));
      renderCard();

      fireEvent.click(screen.getByRole('button', { name: 'Analyze this page' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(`Lytics didn't analyze this page: ${message}`);
    });

    it("says when the token can't change content", async () => {
      mockFetch(jsonResponse(403, { status: 403, message: 'Forbidden' }));
      renderCard();

      fireEvent.click(screen.getByRole('button', { name: 'Analyze this page' }));

      expect(await screen.findByRole('alert')).toHaveTextContent("This token can't change content.");
    });

    it('says when the token has expired', () => {
      resetMemoryTokenStore({ acct: { ...connected.acct, expires: '2020-01-15T12:00:00Z' } });
      renderCard();

      expect(screen.getByRole('alert')).toHaveTextContent(
        'It expired Jan 15, 2020: disconnect it and connect a new one.',
      );
    });

    it('forgets the token on Disconnect', async () => {
      renderCard();

      const card = screen.getByRole('region', { name: 'Analyze this page' });
      expect(card).toHaveTextContent('Using a token for Acme.');
      fireEvent.click(within(card).getByRole('button', { name: 'Disconnect' }));

      expect(memoryTokenStore.disconnect).toHaveBeenCalledWith('acct');
      expect(await screen.findByRole('button', { name: 'Connect a token' })).toBeInTheDocument();
    });
  });
});
