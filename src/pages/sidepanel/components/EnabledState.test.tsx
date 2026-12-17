import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { EnabledState } from './EnabledState';
import { appContent } from '@src/shared/content/appContent';
import { ThemeProvider } from '@mui/material/styles';
import { appTheme } from '@src/theme';

describe('EnabledState', () => {
  const documentationUrl = 'https://docs.lytics.com/test';

  const renderWithTheme = (ui: React.ReactElement) => render(<ThemeProvider theme={appTheme}>{ui}</ThemeProvider>);

  it('renders the no-SDK message with default content', () => {
    renderWithTheme(<EnabledState documentationUrl={documentationUrl} />);

    expect(screen.getByText(appContent.enabledState.noSdkTitle)).toBeInTheDocument();
    expect(screen.getByText(appContent.enabledState.adBlockerNotice)).toBeInTheDocument();
  });

  it('links to the SDK documentation', () => {
    renderWithTheme(<EnabledState documentationUrl={documentationUrl} />);

    const link = screen.getByText(appContent.enabledState.noSdkDocumentationText);
    expect(link.closest('a')).toHaveAttribute('href', documentationUrl);
  });

  it('does not ask the user to configure or pin the domain', () => {
    renderWithTheme(<EnabledState documentationUrl={documentationUrl} />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders with custom textContent', () => {
    const customContent = {
      adBlockerNotice: 'Custom ad blocker notice',
      noSdkTitle: 'Custom no SDK title',
      noSdkDescription: 'Custom description',
      noSdkDocumentationText: 'custom docs',
      noSdkSuffix: ' custom suffix',
    } as unknown as typeof appContent.enabledState;

    renderWithTheme(<EnabledState documentationUrl={documentationUrl} textContent={customContent} />);

    expect(screen.getByText('Custom no SDK title')).toBeInTheDocument();
    expect(screen.getByText('custom docs')).toBeInTheDocument();
    expect(screen.getByText('Custom ad blocker notice')).toBeInTheDocument();
  });
});
