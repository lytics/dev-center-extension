import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';
import { appTheme } from '@root/src/theme';
import { ProfileMetadata } from './ProfileMetadata';

describe('ProfileMetadata', () => {
  it('shows when the profile was last updated, and nothing about a "last attribute"', () => {
    render(
      <ThemeProvider theme={appTheme}>
        <ProfileMetadata lastUpdated="5 min. ago" />
      </ThemeProvider>,
    );

    expect(screen.getByText('Profile Last Updated')).toBeInTheDocument();
    expect(screen.getByText('5 min. ago')).toBeInTheDocument();
    expect(screen.queryByText(/last attribute/i)).not.toBeInTheDocument();
  });
});
