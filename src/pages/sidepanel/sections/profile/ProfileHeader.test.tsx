import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { ProfileHeader } from './ProfileHeader';
import { appContent } from '@root/src/shared/content/appContent';

describe('ProfileHeader', () => {
  it('hides the completeness row when there is no completeness value', () => {
    render(<ProfileHeader lyticsId="id-1" lastUid="uid-1" />);

    expect(screen.getByText('id-1')).toBeInTheDocument();
    expect(screen.queryByText(appContent.profileHeader.completenessLabel)).not.toBeInTheDocument();
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('shows the completeness row when a value is provided', () => {
    render(<ProfileHeader lyticsId="id-1" lastUid="uid-1" completeness={40} />);

    expect(screen.getByText(appContent.profileHeader.completenessLabel)).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '40');
  });
});
