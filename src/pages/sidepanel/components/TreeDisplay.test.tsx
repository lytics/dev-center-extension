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
});
