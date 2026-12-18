import { describe, expect, it } from 'vitest';

import { getSenderDomain, toConfidence } from './senderDomain';

const sender = (url?: string): chrome.runtime.MessageSender => ({
  tab: url === undefined ? undefined : ({ url } as chrome.tabs.Tab),
});

describe('getSenderDomain', () => {
  it("returns the hostname of the sender's page", () => {
    expect(getSenderDomain(sender('https://shop.example.com/products?id=1'))).toBe('shop.example.com');
    expect(getSenderDomain(sender('http://localhost:3000/'))).toBe('localhost');
  });

  it('returns undefined without a tab, or when the tab URL is hidden', () => {
    expect(getSenderDomain({})).toBeUndefined();
    expect(getSenderDomain(sender())).toBeUndefined();
    expect(getSenderDomain(sender(''))).toBeUndefined();
  });

  it('ignores pages that are not http(s)', () => {
    expect(getSenderDomain(sender('chrome://extensions/'))).toBeUndefined();
    expect(getSenderDomain(sender('file:///tmp/page.html'))).toBeUndefined();
    expect(getSenderDomain(sender('not a url'))).toBeUndefined();
  });
});

describe('toConfidence', () => {
  it('keeps values between 0 and 1', () => {
    expect(toConfidence(0.95)).toBe(0.95);
    expect(toConfidence(7)).toBe(1);
    expect(toConfidence(-1)).toBe(0);
  });

  it('uses the fallback for anything that is not a finite number', () => {
    expect(toConfidence(undefined)).toBe(0.8);
    expect(toConfidence('1')).toBe(0.8);
    expect(toConfidence(Number.NaN, 0.5)).toBe(0.5);
  });
});
