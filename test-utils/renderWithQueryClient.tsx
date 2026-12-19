import React from 'react';

import { ThemeProvider } from '@mui/material/styles';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';

import { appTheme } from '@root/src/theme';

/**
 * Renders with the app theme and a fresh React Query client, so no answer is shared between tests.
 * The providers are a wrapper, so `rerender` keeps them. Returns the client too, to set up cached data.
 */
export const renderWithQueryClient = (ui: React.ReactElement) => {
  const queryClient = new QueryClient();
  const Providers = ({ children }: { children: React.ReactNode }) => (
    <ThemeProvider theme={appTheme}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </ThemeProvider>
  );
  return { ...render(ui, { wrapper: Providers }), queryClient };
};
