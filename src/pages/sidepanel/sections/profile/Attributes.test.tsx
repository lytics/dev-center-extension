import React from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { ThemeProvider } from '@mui/material/styles';
import { appTheme } from '@root/src/theme';
import { appContent } from '@root/src/shared/content/appContent';
import { Attributes } from './Attributes';

const renderAttributes = (props: React.ComponentProps<typeof Attributes>) =>
  render(
    <ThemeProvider theme={appTheme}>
      <Attributes {...props} />
    </ThemeProvider>,
  );

const makeAttributes = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ name: `attribute_${index + 1}`, value: `value ${index + 1}` }));

describe('Attributes', () => {
  it('lists each attribute with its value, and counts them', () => {
    renderAttributes({
      attributes: [
        { name: 'channels', value: 'web, email' },
        { name: 'email_domain', value: 'example.com' },
      ],
    });

    const card = screen.getByRole('region', { name: 'Attributes' });
    expect(card).toHaveTextContent('2');
    expect(screen.getByText('channels')).toBeInTheDocument();
    expect(screen.getByText('web, email')).toBeInTheDocument();
    expect(screen.getByText('email_domain')).toBeInTheDocument();
    expect(screen.getByText('example.com')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /show all/i })).not.toBeInTheDocument();
  });

  it('shows the first few, and the rest on "Show all"', async () => {
    const user = userEvent.setup();
    renderAttributes({ attributes: makeAttributes(7), previewLimit: 5 });

    expect(screen.getByText('attribute_5')).toBeInTheDocument();
    expect(screen.queryByText('attribute_6')).not.toBeInTheDocument();

    const toggle = screen.getByRole('button', { name: 'Show all (7)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);
    expect(screen.getByText('attribute_7')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Show less' })).toHaveAttribute('aria-expanded', 'true');

    await user.click(screen.getByRole('button', { name: 'Show less' }));
    expect(screen.queryByText('attribute_6')).not.toBeInTheDocument();
  });

  it('marks attributes that have no value', () => {
    renderAttributes({ attributes: [{ name: 'company', value: '' }] });

    expect(screen.getByText('company')).toBeInTheDocument();
    expect(screen.getByText(appContent.attributes.emptyValue)).toBeInTheDocument();
  });

  it('says so when the profile has no attributes', () => {
    renderAttributes({ attributes: [] });

    expect(screen.getByText(appContent.attributes.emptyMessage)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Attributes' })).toHaveTextContent('0');
  });

  it('uses the text it is given', () => {
    renderAttributes({
      attributes: makeAttributes(2),
      previewLimit: 1,
      textContent: {
        ...appContent.attributes,
        title: 'Fields',
        showAllLabel: 'Expand',
      } as unknown as typeof appContent.attributes,
    });

    expect(screen.getByRole('region', { name: 'Fields' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Expand (2)' })).toBeInTheDocument();
  });
});
