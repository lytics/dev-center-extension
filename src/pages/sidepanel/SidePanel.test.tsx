import '@testing-library/jest-dom';

import React from 'react';

import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TagConfigModel } from '@root/src/shared/models/tagConfigModel';
import { appTheme } from '@root/src/theme';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { jsonResponse, mockFetch } from '@root/test-utils/mockFetch';

import * as useCurrentTabStateModule from './hooks/useCurrentTabState';
import SidePanel from './SidePanel';

vi.mock('@src/shared/components/EmitLog', () => ({
  EmitLog: vi.fn(),
}));

const renderWithRouter = (component: React.ReactElement) => {
  return render(
    <ThemeProvider theme={appTheme}>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>{component}</MemoryRouter>
      </QueryClientProvider>
    </ThemeProvider>,
  );
};

describe('SidePanel', () => {
  const mockTagConfig: TagConfigModel = {
    version: '4.2.1',
    cid: ['test-account-123'],
    stream: 'production',
    cookie: 'seerid',
    entity: { byFieldKey: 'email' },
    loadid: true,
    pathfora: {
      publish: {
        candidates: {
          experiences: [],
          variations: [],
          legacyABTests: [],
        },
      },
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('when component is loading', () => {
    it('shows loading spinner', () => {
      vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: null,
        isLoading: true,
        domain: 'example.com',
        url: 'https://example.com',
        isPinned: false,
        tagActivity: [],
        tagConfig: null,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={true} />);

      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });
  });

  describe('when tag data is loaded', () => {
    it('renders TagStatus with correct props when tag is installed', async () => {
      vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: {
          domain: 'example.com',
          tagConfig: mockTagConfig,
          profile: null,
          tagActivity: [],
          isPinned: false,
          lastUpdated: Date.now(),
          activeTabIds: ['1'],
        },
        isLoading: false,
        domain: 'example.com',
        url: 'https://example.com',
        isPinned: false,
        tagActivity: [],
        tagConfig: mockTagConfig,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={true} />);

      await waitFor(() => {
        expect(screen.getByText('Status')).toBeInTheDocument();
      });

      expect(screen.getByText('Lytics JavaScript SDK Installed')).toBeInTheDocument();
      expect(screen.getByText('v4.2.1')).toBeInTheDocument();
    });

    it('renders BottomNavigation when data is loaded', async () => {
      vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: {
          domain: 'example.com',
          tagConfig: mockTagConfig,
          profile: null,
          tagActivity: [],
          isPinned: false,
          lastUpdated: Date.now(),
          activeTabIds: ['1'],
        },
        isLoading: false,
        domain: 'example.com',
        url: 'https://example.com',
        isPinned: false,
        tagActivity: [],
        tagConfig: mockTagConfig,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={true} />);

      await waitFor(() => {
        expect(screen.getByText('Status')).toBeInTheDocument();
      });
    });
  });

  describe('recent activity on the Status page', () => {
    it('opens Debug with the Activity tab selected when See all is clicked', async () => {
      const tagActivity = [
        { ts: Date.now() - 60 * 1000, type: 'load-js-tag', description: 'Loaded JS tag' },
        {
          ts: Date.now() - 30 * 1000,
          type: 'collect-data',
          description: 'Collected data',
          queryParamObj: { _e: 'pv' },
        },
      ];
      vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: {
          domain: 'example.com',
          tagConfig: mockTagConfig,
          profile: null,
          tagActivity,
          isPinned: false,
          lastUpdated: Date.now(),
          activeTabIds: ['1'],
        },
        isLoading: false,
        domain: 'example.com',
        url: 'https://example.com',
        isPinned: false,
        tagActivity,
        tagConfig: mockTagConfig,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={true} />);

      fireEvent.click(await screen.findByRole('button', { name: 'See all (2)' }));

      expect(await screen.findByRole('tab', { name: 'Activity' })).toHaveAttribute('aria-selected', 'true');
      expect(screen.getByRole('button', { name: /Clear/ })).toBeInTheDocument();
      expect(screen.queryByText('Recent Activity')).not.toBeInTheDocument();
    });
  });

  describe('Content page', () => {
    it("opens from the navigation and looks up the tab's page for the tag's account", async () => {
      const fetchSpy = mockFetch(
        jsonResponse(404, { status: 404, errors: [{ code: 'ENTITY-NOTFOUND-012', message: 'Entity not found' }] }),
      );
      vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: {
          domain: 'example.com',
          tagConfig: mockTagConfig,
          profile: null,
          tagActivity: [],
          isPinned: false,
          lastUpdated: Date.now(),
          activeTabIds: ['1'],
        },
        isLoading: false,
        domain: 'example.com',
        url: 'https://example.com/pricing?plan=pro',
        isPinned: false,
        tagActivity: [],
        tagConfig: mockTagConfig,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={true} />);

      fireEvent.click(await screen.findByRole('button', { name: 'Content' }));

      expect(await screen.findByRole('status', { name: 'Not in the Content Index' })).toBeInTheDocument();
      expect(fetchSpy).toHaveBeenCalledWith(
        'https://api.lytics.io/v2/content/entity/test-account-123?url=https%3A%2F%2Fexample.com%2Fpricing',
        expect.objectContaining({ credentials: 'omit' }),
      );
      fetchSpy.mockRestore();
    });
  });

  describe('when no profile has arrived', () => {
    it('explains on the Profile page that the tag has entity preload off', async () => {
      const tagConfig: TagConfigModel = { ...mockTagConfig, entity: { byFieldKey: 'email', preload: false } };
      vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: {
          domain: 'example.com',
          tagConfig,
          profile: null,
          tagActivity: [],
          isPinned: false,
          lastUpdated: Date.now(),
          activeTabIds: ['1'],
        },
        isLoading: false,
        domain: 'example.com',
        url: 'https://example.com',
        isPinned: false,
        tagActivity: [],
        tagConfig,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={true} />);

      fireEvent.click(await screen.findByRole('button', { name: 'Profile' }));

      const status = await screen.findByRole('status', { name: 'No profile yet' });
      expect(status).toHaveTextContent('entity.preload: false');
      expect(status).toHaveTextContent('jstag.loadEntity()');
    });
  });

  describe('when tag is not installed', () => {
    it('shows searching message when tag is not installed', async () => {
      vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: {
          domain: 'example.com',
          tagConfig: null,
          profile: null,
          tagActivity: [],
          isPinned: false,
          lastUpdated: Date.now(),
          activeTabIds: ['1'],
        },
        isLoading: false,
        domain: 'example.com',
        url: 'https://example.com',
        isPinned: false,
        tagActivity: [],
        tagConfig: null,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={true} />);

      await waitFor(() => {
        expect(screen.getByText('Searching for Lytics JavaScript SDK')).toBeInTheDocument();
      });
    });
  });

  describe('when extension is disabled', () => {
    it('still uses useCurrentTabState hook', () => {
      const mockUseCurrentTabState = vi.spyOn(useCurrentTabStateModule, 'useCurrentTabState').mockReturnValue({
        currentTabId: '1',
        domainState: null,
        isLoading: true,
        domain: 'example.com',
        url: 'https://example.com',
        isPinned: false,
        tagActivity: [],
        tagConfig: null,
        profile: null,
        pinCurrentDomain: vi.fn(),
        unpinCurrentDomain: vi.fn(),
        clearActivity: vi.fn(),
        refreshDomainState: vi.fn(),
      });

      renderWithRouter(<SidePanel key="test" isEnabled={false} />);

      expect(mockUseCurrentTabState).toHaveBeenCalled();
    });
  });
});
