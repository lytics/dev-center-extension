import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';

import { ActivityItem } from './ActivityItem';

describe('ActivityItem', () => {
  it('shows the event type and how long ago it happened', () => {
    render(<ActivityItem event={{ ts: Date.now() - 2 * 60 * 1000, type: 'load-profile', description: 'Loaded' }} />);

    expect(screen.getByText('Load Profile')).toBeInTheDocument();
    expect(screen.getByText('2 minutes ago')).toBeInTheDocument();
  });

  it('shows the payload of a collect event when expanded', () => {
    const { container } = render(
      <ActivityItem
        event={{ ts: Date.now(), type: 'collect-data', description: 'Collected data', queryParamObj: { _e: 'pv' } }}
      />,
    );

    fireEvent.click(screen.getByText('Collect Data'));

    expect(screen.getByText('Collected data')).toBeInTheDocument();
    expect(container.querySelector('.react-json-view')).toHaveTextContent('_e');
  });

  it('labels a collect event with its event name and page path, and shows the POST body payload', () => {
    const { container } = render(
      <ActivityItem
        event={{
          ts: Date.now(),
          type: 'collect-data',
          description: 'Collected data',
          queryParamObj: {},
          parsedBodyDataObj: { _e: 'pv', url: 'shop.example.com/products/blue-widget' },
        }}
      />,
    );

    expect(screen.getByText('pv · /products/blue-widget')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Collect Data'));

    expect(container.querySelector('.react-json-view')).toHaveTextContent('/products/blue-widget');
  });

  it('shows no payload for other events', () => {
    const { container } = render(
      <ActivityItem event={{ ts: Date.now(), type: 'load-js-tag', description: 'Loaded JS tag' }} />,
    );

    fireEvent.click(screen.getByText('Load JS Tag'));

    expect(screen.getByText('Loaded JS tag')).toBeInTheDocument();
    expect(container.querySelector('.react-json-view')).not.toBeInTheDocument();
  });

  it('falls back to the raw type for an unknown event type', () => {
    render(<ActivityItem event={{ ts: Date.now(), type: 'something-new' }} />);

    expect(screen.getByText('something-new')).toBeInTheDocument();
  });
});
