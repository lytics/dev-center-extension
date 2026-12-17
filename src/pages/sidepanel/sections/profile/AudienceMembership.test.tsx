import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';

import { AudienceMembership } from './AudienceMembership';
import { appContent } from '@root/src/shared/content/appContent';

describe('AudienceMembership', () => {
  it('lists each audience', () => {
    render(<AudienceMembership audiences={['all', 'known_users']} />);

    expect(screen.getByLabelText('all audience')).toBeInTheDocument();
    expect(screen.getByLabelText('known_users audience')).toBeInTheDocument();
    expect(screen.queryByText(appContent.audienceMembership.emptyText)).not.toBeInTheDocument();
  });

  it('shows an empty message when there are no audiences', () => {
    render(<AudienceMembership audiences={[]} />);

    expect(screen.getByText(appContent.audienceMembership.emptyText)).toBeInTheDocument();
  });

  it('accepts overridden text content', () => {
    // appContent is `as const`, so test strings need a cast to its literal types.
    const testContent = {
      title: 'Test title',
      emptyText: 'Test empty',
    } as unknown as typeof appContent.audienceMembership;
    render(<AudienceMembership audiences={[]} textContent={testContent} />);

    expect(screen.getByText('Test title')).toBeInTheDocument();
    expect(screen.getByText('Test empty')).toBeInTheDocument();
  });
});
