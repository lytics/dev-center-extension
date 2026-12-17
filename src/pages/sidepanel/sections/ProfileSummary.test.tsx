import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ProfileSummary from './ProfileSummary';
import { ThemeProvider } from '@mui/material/styles';
import { appTheme } from '@root/src/theme';

vi.mock('@root/src/pages/sidepanel/sections/profile/ProfileHeader', () => ({
  default: ({ lyticsId, completeness }) => (
    <div data-testid="profile-header">
      {lyticsId} completeness:{completeness === undefined ? 'none' : completeness}
    </div>
  ),
}));

vi.mock('@root/src/pages/sidepanel/sections/profile/AudienceMembership', () => ({
  default: ({ audiences }) => <div data-testid="audience-membership">{audiences.join(', ')}</div>,
}));

vi.mock('@root/src/pages/sidepanel/sections/profile/Attributes', () => ({
  default: ({ attributes }) => (
    <div data-testid="attributes">
      Count: {attributes.length} [{attributes.map(attribute => `${attribute.name}=${attribute.value}`).join(' ')}]
    </div>
  ),
}));

vi.mock('@root/src/pages/sidepanel/sections/profile/ContentRecommendations', () => ({
  default: ({ accountId, uid }) => (
    <div data-testid="content-recommendations">
      account:{accountId ?? 'none'} uid:{uid ?? 'none'}
    </div>
  ),
}));

vi.mock('@root/src/pages/sidepanel/sections/profile/BehaviorMetrics', () => ({
  default: ({ metrics }) => <div data-testid="behavior-metrics">{metrics.length} metrics</div>,
}));

vi.mock('@root/src/pages/sidepanel/sections/profile/Interests', () => ({
  default: ({ interests }) => (
    <div data-testid="interests">
      {interests.map((interest, index) => (
        <div key={index} data-testid={`interest-${index}`}>
          {interest.label}: {interest.value}%
        </div>
      ))}
    </div>
  ),
}));

vi.mock('@root/src/pages/sidepanel/sections/profile/ProfileMetadata', () => ({
  default: () => <div data-testid="profile-metadata">Metadata</div>,
}));

describe('ProfileSummary', () => {
  const renderWithTheme = component => {
    return render(<ThemeProvider theme={appTheme}>{component}</ThemeProvider>);
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('transforms lytics_content object to interests array correctly', () => {
    const mockProfile = {
      data: {
        user: {
          _id: 'test-id',
          _uid: 'test-uid',
          lytics_content: {
            Home: 1,
            Soap: 0.8409454388537114,
          },
        },
      },
    };

    renderWithTheme(<ProfileSummary profile={mockProfile} />);

    const interestsContainer = screen.getByTestId('interests');
    expect(interestsContainer).toBeInTheDocument();

    expect(screen.getByTestId('interest-0')).toHaveTextContent('Home: 100%');
    expect(screen.getByTestId('interest-1')).toHaveTextContent('Soap: 84%');
  });

  it('handles missing lytics_content gracefully', () => {
    const mockProfile = {
      data: {
        user: {
          _id: 'test-id',
          _uid: 'test-uid',
        },
      },
    };

    renderWithTheme(<ProfileSummary profile={mockProfile} />);

    const interestsContainer = screen.getByTestId('interests');
    expect(interestsContainer).toBeInTheDocument();
    expect(interestsContainer.children).toHaveLength(0);
  });

  it('converts interest values to percentages correctly', () => {
    const mockProfile = {
      data: {
        user: {
          _id: 'test-id',
          _uid: 'test-uid',
          lytics_content: {
            Technology: 0.95,
            Sports: 0.6,
            Music: 0.45,
            Full: 1.0,
            Zero: 0,
          },
        },
      },
    };

    renderWithTheme(<ProfileSummary profile={mockProfile} />);

    expect(screen.getByTestId('interest-0')).toHaveTextContent('Technology: 95%');
    expect(screen.getByTestId('interest-1')).toHaveTextContent('Sports: 60%');
    expect(screen.getByTestId('interest-2')).toHaveTextContent('Music: 45%');
    expect(screen.getByTestId('interest-3')).toHaveTextContent('Full: 100%');
    expect(screen.getByTestId('interest-4')).toHaveTextContent('Zero: 0%');
  });

  it('handles null or undefined lytics_content', () => {
    const mockProfile = {
      data: {
        user: {
          _id: 'test-id',
          _uid: 'test-uid',
          lytics_content: null,
        },
      },
    };

    renderWithTheme(<ProfileSummary profile={mockProfile} />);

    const interestsContainer = screen.getByTestId('interests');
    expect(interestsContainer.children).toHaveLength(0);
  });

  describe('placeholder data', () => {
    const profileWithoutSegments = {
      data: {
        user: {
          _id: 'test-id',
          _uid: 'test-uid',
        },
      },
    };

    it('does not show made-up audiences when the profile has none', () => {
      renderWithTheme(<ProfileSummary profile={profileWithoutSegments} />);

      expect(screen.getByTestId('audience-membership')).toHaveTextContent(/^$/);
    });

    it('shows the profile segments as audiences', () => {
      const profile = { data: { user: { _id: 'test-id', segments: ['all', 'known_users'] } } };

      renderWithTheme(<ProfileSummary profile={profile} />);

      expect(screen.getByTestId('audience-membership')).toHaveTextContent('all, known_users');
    });

    it('lists only real attributes, leaving out internal fields and those with their own card', () => {
      const profile = {
        data: {
          user: {
            _id: 'test-id',
            _uid: 'test-uid',
            _modified: '2026-06-01T00:00:00Z',
            segments: ['all'],
            score_frequency: 40,
            lytics_content: { Home: 1 },
            email_domain: 'example.com',
            channels: ['web', 'email'],
          },
        },
      };

      renderWithTheme(<ProfileSummary profile={profile} />);

      expect(screen.getByTestId('attributes')).toHaveTextContent(
        'Count: 2 [channels=web, email email_domain=example.com]',
      );
    });

    it('shows zero attributes when the profile has none', () => {
      const { unmount } = renderWithTheme(<ProfileSummary profile={profileWithoutSegments} />);
      expect(screen.getByTestId('attributes')).toHaveTextContent('Count: 0');
      unmount();

      renderWithTheme(<ProfileSummary profile={{ data: {} }} />);
      expect(screen.getByTestId('attributes')).toHaveTextContent('Count: 0');
    });

    it('does not pass a made-up completeness value', () => {
      renderWithTheme(<ProfileSummary profile={profileWithoutSegments} />);

      expect(screen.getByTestId('profile-header')).toHaveTextContent('completeness:none');
    });
  });

  describe('content recommendations', () => {
    it('asks for recommendations with the account ID and the visitor ID the tag added', () => {
      const profile = { data: { _uid: 'uid-1', user: { _id: 'test-id' } } };

      renderWithTheme(<ProfileSummary profile={profile} accountId="acct-1" />);

      expect(screen.getByTestId('content-recommendations')).toHaveTextContent('account:acct-1 uid:uid-1');
    });

    it('passes no visitor ID when the profile has none', () => {
      renderWithTheme(<ProfileSummary profile={{ data: { user: { _id: 'test-id' } } }} accountId="acct-1" />);

      expect(screen.getByTestId('content-recommendations')).toHaveTextContent('uid:none');
    });
  });

  it('handles empty lytics_content object', () => {
    const mockProfile = {
      data: {
        user: {
          _id: 'test-id',
          _uid: 'test-uid',
          lytics_content: {},
        },
      },
    };

    renderWithTheme(<ProfileSummary profile={mockProfile} />);

    const interestsContainer = screen.getByTestId('interests');
    expect(interestsContainer.children).toHaveLength(0);
  });
});
