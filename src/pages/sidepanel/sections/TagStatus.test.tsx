import '@testing-library/jest-dom';

import React from 'react';

import { describe, expect, it, vi } from 'vitest';

import { ThemeProvider } from '@mui/material/styles';
import { TagConfigModel } from '@root/src/shared/models/tagConfigModel';
import { EventModel } from '@root/src/shared/models/eventModel';
import { appTheme } from '@root/src/theme';
import { fireEvent, render, screen } from '@testing-library/react';

import TagStatus from './TagStatus';

const renderWithTheme = (component: React.ReactElement) => {
  return render(<ThemeProvider theme={appTheme}>{component}</ThemeProvider>);
};

describe('TagStatus', () => {
  const mockTagConfig: TagConfigModel = {
    version: '4.2.1',
    cid: ['test-account-123'],
    stream: 'production',
    cookie: 'seerid',
    entity: { byFieldKey: 'email' },
    loadid: true,
  };

  const legacyTagConfig: TagConfigModel = {
    version: '2.8.5',
    cid: ['legacy-account'],
    stream: 'default',
    cookie: 'seerid',
    entity: { byFieldKey: 'user_id' },
    loadid: false,
  };

  const mockTagActivity: EventModel[] = [
    { ts: Date.now() - 5 * 60 * 1000, type: 'load-js-tag', description: 'Loaded JS tag' },
    { ts: Date.now() - 2 * 60 * 1000, type: 'collect-data', description: 'Collected data' },
    { ts: Date.now() - 1 * 60 * 1000, type: 'load-profile', description: 'Loaded profile' },
  ];

  const emptyTagActivity: EventModel[] = [];

  describe('when tag is installed', () => {
    it('renders status header correctly', () => {
      renderWithTheme(
        <TagStatus
          onSeeAllActivity={vi.fn()}
          tagIsInstalled={true}
          tagConfig={mockTagConfig}
          tagActivity={mockTagActivity}
        />,
      );

      expect(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByTestId('MonitorHeartOutlinedIcon')).toBeInTheDocument();
    });

    it('shows SDK installed message for current version', () => {
      renderWithTheme(
        <TagStatus
          onSeeAllActivity={vi.fn()}
          tagIsInstalled={true}
          tagConfig={mockTagConfig}
          tagActivity={mockTagActivity}
        />,
      );

      expect(screen.getByText('Lytics JavaScript SDK Installed')).toBeInTheDocument();
      expect(screen.getByText('v4.2.1')).toBeInTheDocument();
      expect(screen.getByTestId('CheckCircleIcon')).toBeInTheDocument();
    });

    it('shows deprecated version warning for legacy tag', () => {
      renderWithTheme(
        <TagStatus
          onSeeAllActivity={vi.fn()}
          tagIsInstalled={true}
          tagConfig={legacyTagConfig}
          tagActivity={mockTagActivity}
        />,
      );

      expect(screen.getByText('You are using a deprecated version of the Lytics SDK')).toBeInTheDocument();
      expect(screen.getByText('v2.8.5')).toBeInTheDocument();
      expect(screen.getByTestId('CancelIcon')).toBeInTheDocument();
    });

    it('renders configuration table with correct data', () => {
      renderWithTheme(
        <TagStatus
          onSeeAllActivity={vi.fn()}
          tagIsInstalled={true}
          tagConfig={mockTagConfig}
          tagActivity={mockTagActivity}
        />,
      );

      expect(screen.getByText('Account ID')).toBeInTheDocument();
      expect(screen.getByText('Stream')).toBeInTheDocument();
      expect(screen.getByText('Cookie Name')).toBeInTheDocument();
      expect(screen.getByText('Profile Key')).toBeInTheDocument();
      expect(screen.getByText('3rd Party Cookies')).toBeInTheDocument();

      expect(screen.getByText('test-account-123')).toBeInTheDocument();
      expect(screen.getByText('production')).toBeInTheDocument();
      expect(screen.getByText('seerid')).toBeInTheDocument();
      expect(screen.getByText('email')).toBeInTheDocument();
      expect(screen.getByText('Enabled')).toBeInTheDocument();
    });

    it('shows disabled for 3rd party cookies when loadid is false', () => {
      const configWithoutLoadid = { ...mockTagConfig, loadid: false };

      renderWithTheme(
        <TagStatus
          onSeeAllActivity={vi.fn()}
          tagIsInstalled={true}
          tagConfig={configWithoutLoadid}
          tagActivity={mockTagActivity}
        />,
      );

      expect(screen.getByText('Disabled')).toBeInTheDocument();
    });

    describe('recent activity', () => {
      it('shows the newest events first, in place of a last-activity time', () => {
        renderWithTheme(
          <TagStatus
            onSeeAllActivity={vi.fn()}
            tagIsInstalled={true}
            tagConfig={mockTagConfig}
            tagActivity={mockTagActivity}
          />,
        );

        expect(screen.getByText('Recent Activity')).toBeInTheDocument();
        expect(screen.getAllByText(/Load Profile|Collect Data|Load JS Tag/).map(el => el.textContent)).toEqual([
          'Load Profile',
          'Collect Data',
          'Load JS Tag',
        ]);
        expect(screen.queryByText('Last Activity')).not.toBeInTheDocument();
        expect(screen.queryByText('Data Collection')).not.toBeInTheDocument();
      });

      it('shows only the three newest events and a See all button with the total', () => {
        const fiveEvents: EventModel[] = [
          ...mockTagActivity,
          { ts: Date.now() - 30 * 1000, type: 'load-pathfora-tag', description: 'Loaded Pathfora' },
          { ts: Date.now() - 10 * 1000, type: 'load-experience-config', description: 'Loaded experiences' },
        ];

        renderWithTheme(
          <TagStatus
            onSeeAllActivity={vi.fn()}
            tagIsInstalled={true}
            tagConfig={mockTagConfig}
            tagActivity={fiveEvents}
          />,
        );

        expect(screen.getByText('Load Experience Config')).toBeInTheDocument();
        expect(screen.getByText('Load Pathfora Tag')).toBeInTheDocument();
        expect(screen.getByText('Load Profile')).toBeInTheDocument();
        expect(screen.queryByText('Collect Data')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'See all (5)' })).toBeInTheDocument();
      });

      it('calls onSeeAllActivity when See all is clicked', () => {
        const onSeeAllActivity = vi.fn();
        renderWithTheme(
          <TagStatus
            onSeeAllActivity={onSeeAllActivity}
            tagIsInstalled={true}
            tagConfig={mockTagConfig}
            tagActivity={mockTagActivity}
          />,
        );

        fireEvent.click(screen.getByRole('button', { name: 'See all (3)' }));

        expect(onSeeAllActivity).toHaveBeenCalledTimes(1);
      });

      it('expands an event to show its description', () => {
        renderWithTheme(
          <TagStatus
            onSeeAllActivity={vi.fn()}
            tagIsInstalled={true}
            tagConfig={mockTagConfig}
            tagActivity={mockTagActivity}
          />,
        );

        fireEvent.click(screen.getByText('Load Profile'));

        expect(screen.getByText('Loaded profile')).toBeInTheDocument();
      });

      it('shows "No activity yet" and no See all button when there is no activity', () => {
        renderWithTheme(
          <TagStatus
            onSeeAllActivity={vi.fn()}
            tagIsInstalled={true}
            tagConfig={mockTagConfig}
            tagActivity={emptyTagActivity}
          />,
        );

        expect(screen.getByText('No activity yet')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /See all/ })).not.toBeInTheDocument();
      });
    });
  });

  describe('when tag is not installed', () => {
    it('shows loading spinner', () => {
      renderWithTheme(
        <TagStatus
          onSeeAllActivity={vi.fn()}
          tagIsInstalled={false}
          tagConfig={mockTagConfig}
          tagActivity={emptyTagActivity}
        />,
      );

      expect(screen.getByRole('progressbar')).toBeInTheDocument();
    });

    it('shows searching message', () => {
      renderWithTheme(
        <TagStatus
          onSeeAllActivity={vi.fn()}
          tagIsInstalled={false}
          tagConfig={mockTagConfig}
          tagActivity={emptyTagActivity}
        />,
      );

      expect(screen.getByText('Searching for Lytics JavaScript SDK')).toBeInTheDocument();
      expect(screen.getByTestId('ErrorIcon')).toBeInTheDocument();
    });
  });
});
