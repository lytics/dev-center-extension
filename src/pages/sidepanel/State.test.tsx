import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

import State from './State';
import useStorage from '@src/shared/hooks/useStorage';
import { useCurrentTabState } from '@root/src/pages/sidepanel/hooks/useCurrentTabState';
import { autoDetectedDomainsStore } from '@src/shared/storages/autoDetectedDomainsStorage';

vi.mock('@src/shared/hooks/useStorage', () => ({ default: vi.fn() }));
vi.mock('@src/shared/storages/extensionStateStorage', () => ({ default: { set: vi.fn() } }));
vi.mock('@src/shared/storages/autoDetectedDomainsStorage', () => ({
  autoDetectedDomainsStore: { getDomain: vi.fn() },
}));
vi.mock('@root/src/pages/sidepanel/hooks/useCurrentTabState', () => ({ useCurrentTabState: vi.fn() }));
vi.mock('@root/src/pages/sidepanel/hooks/useDisabledState', () => ({
  useDisabledState: () => ({ documentationUrl: 'https://docs.example.com', handleDocClick: vi.fn() }),
}));
vi.mock('@root/src/pages/sidepanel/components/TopNavigation', () => ({ default: () => <div data-testid="top-nav" /> }));
vi.mock('@pages/sidepanel/SidePanel', () => ({ default: () => <div data-testid="side-panel" /> }));
vi.mock('@root/src/pages/sidepanel/components/EnabledState', () => ({
  EnabledState: () => <div data-testid="enabled-state" />,
}));
vi.mock('@root/src/pages/sidepanel/components/DisabledState', () => ({
  DisabledState: () => <div data-testid="disabled-state" />,
}));

const tabState = (overrides: Partial<ReturnType<typeof useCurrentTabState>> = {}) =>
  ({
    currentTabId: '1',
    isPinned: false,
    domain: 'example.com',
    url: 'https://example.com/',
    tagConfig: null,
    ...overrides,
  }) as ReturnType<typeof useCurrentTabState>;

describe('State', () => {
  beforeEach(() => {
    vi.mocked(useStorage).mockReturnValue(true);
    vi.mocked(autoDetectedDomainsStore.getDomain).mockResolvedValue(null);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
    vi.restoreAllMocks();
  });

  it('shows the toolkit as soon as the tag config arrives, without a pin step', async () => {
    vi.mocked(useCurrentTabState).mockReturnValue(tabState({ tagConfig: { cid: ['abc'] } }));

    render(<State />);

    await waitFor(() => expect(screen.getByTestId('side-panel')).toBeInTheDocument());
    expect(screen.queryByTestId('enabled-state')).not.toBeInTheDocument();
  });

  it('shows the toolkit for an auto-detected domain', async () => {
    vi.mocked(useCurrentTabState).mockReturnValue(tabState());
    vi.mocked(autoDetectedDomainsStore.getDomain).mockResolvedValue({ domain: 'example.com' } as never);

    render(<State />);

    await waitFor(() => expect(screen.getByTestId('side-panel')).toBeInTheDocument());
  });

  it('still shows the toolkit for a domain pinned with the old flow', async () => {
    vi.mocked(useCurrentTabState).mockReturnValue(tabState({ isPinned: true }));

    render(<State />);

    expect(screen.getByTestId('side-panel')).toBeInTheDocument();
  });

  it('shows the no-SDK message when no tag has been detected', async () => {
    vi.mocked(useCurrentTabState).mockReturnValue(tabState());

    render(<State />);

    await waitFor(() => expect(autoDetectedDomainsStore.getDomain).toHaveBeenCalledWith('example.com'));
    expect(screen.getByTestId('enabled-state')).toBeInTheDocument();
    expect(screen.queryByTestId('side-panel')).not.toBeInTheDocument();
  });

  it('shows the disabled state when the extension is off', () => {
    vi.mocked(useStorage).mockReturnValue(false);
    vi.mocked(useCurrentTabState).mockReturnValue(tabState({ tagConfig: { cid: ['abc'] } }));

    render(<State />);

    expect(screen.getByTestId('disabled-state')).toBeInTheDocument();
  });
});
