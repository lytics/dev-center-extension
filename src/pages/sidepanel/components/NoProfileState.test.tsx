import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';
import { appTheme } from '@root/src/theme';
import { appContent } from '@root/src/shared/content/appContent';
import { NoProfileState } from './NoProfileState';

const renderState = (props: React.ComponentProps<typeof NoProfileState> = {}) =>
  render(
    <ThemeProvider theme={appTheme}>
      <NoProfileState {...props} />
    </ThemeProvider>,
  );

describe('NoProfileState', () => {
  it('says no profile has arrived yet', () => {
    renderState();

    expect(screen.getByRole('status', { name: 'No profile yet' })).toHaveTextContent(appContent.noProfile.description);
    expect(screen.queryByText('jstag.loadEntity()')).not.toBeInTheDocument();
  });

  it("explains that the tag doesn't load profiles when entity preload is off", () => {
    renderState({ preloadDisabled: true });

    const status = screen.getByRole('status', { name: 'No profile yet' });
    expect(status).toHaveTextContent(
      "This tag's config has entity.preload: false, so it doesn't fetch the visitor's profile when the page loads.",
    );
    expect(status).toHaveTextContent(
      'The profile shows here once the page calls jstag.loadEntity(), or after preload is turned on.',
    );
    expect(status).not.toHaveTextContent(appContent.noProfile.description);
  });

  it('uses the text it is given', () => {
    renderState({
      textContent: { ...appContent.noProfile, title: 'Nothing here' } as unknown as typeof appContent.noProfile,
    });

    expect(screen.getByRole('status', { name: 'Nothing here' })).toBeInTheDocument();
  });
});
