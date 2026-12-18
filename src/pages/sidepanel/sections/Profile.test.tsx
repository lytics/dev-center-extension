import React from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';
import { appTheme } from '@root/src/theme';
import Profile from './Profile';

vi.mock('@root/src/pages/sidepanel/sections/ProfileSummary', () => ({
  default: () => <div data-testid="profile-summary" />,
}));

vi.mock('@root/src/pages/sidepanel/sections/ProfileDetail', () => ({
  default: () => <div data-testid="profile-detail" />,
}));

const renderProfile = (props: Partial<React.ComponentProps<typeof Profile>> = {}) =>
  render(
    <ThemeProvider theme={appTheme}>
      <Profile profile={null} profileIsLoading={false} getter={0} setter={vi.fn()} {...props} />
    </ThemeProvider>,
  );

describe('Profile', () => {
  it('shows the summary once a profile has arrived', () => {
    renderProfile({ profile: { data: { user: { _id: 'id-1' } } } });

    expect(screen.getByTestId('profile-summary')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'No profile yet' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Details' })).not.toBeDisabled();
  });

  it('says there is no profile, instead of showing an empty one', () => {
    renderProfile({ profile: {} });

    expect(screen.getByRole('status', { name: 'No profile yet' })).toBeInTheDocument();
    expect(screen.queryByTestId('profile-summary')).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Details' })).toBeDisabled();
  });

  it('explains why when the tag has entity preload off', () => {
    renderProfile({ profile: null, preloadDisabled: true });

    expect(screen.getByRole('status', { name: 'No profile yet' })).toHaveTextContent('jstag.loadEntity()');
  });

  it('shows a spinner while the profile is being requested', () => {
    renderProfile({ profileIsLoading: true });

    expect(screen.getByRole('progressbar')).toBeInTheDocument();
    expect(screen.queryByRole('status', { name: 'No profile yet' })).not.toBeInTheDocument();
  });
});
