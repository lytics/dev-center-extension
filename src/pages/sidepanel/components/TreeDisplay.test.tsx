import React from 'react';
import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';

import TreeDisplay from './TreeDisplay';

describe('TreeDisplay', () => {
  it('offers a copy-to-clipboard button for the payload', () => {
    const { container } = render(<TreeDisplay data={{ event: 'pageview', url: 'https://example.com/' }} />);

    const copyButton = container.querySelector('.copy-to-clipboard-container');
    expect(copyButton).toBeInTheDocument();
    expect(copyButton).toHaveAttribute('title', 'Copy to clipboard');
  });

  it('shows keys without quotes', () => {
    const { container } = render(<TreeDisplay data={{ event: 'pageview' }} />);

    expect(container.querySelector('.object-key')).toHaveTextContent(/^event$/);
  });

  it('shows a typical URL in full instead of cutting it short', () => {
    const url = 'shop.example.com/products/blue-widget?utm_source=newsletter';
    const { container } = render(<TreeDisplay data={{ url }} />);

    expect(container.querySelector('.string-value')).toHaveTextContent(`"${url}"`);
  });
});
