import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { EmitLog } from '@src/shared/components/EmitLog';
import { mockTagLinkResponder } from '@root/test-utils/mockTagLink';

import {
  JSTAG_POLL_INTERVAL_MS,
  JSTAG_POLL_MAX_RETRIES,
  isJstagAvailable,
  notifyAutoDetectionFailed,
  notifyAutoDetectionSuccess,
  pollForJstag,
  startAutoDetection,
} from './autoDetection';

vi.mock('@src/shared/components/EmitLog');

describe('autoDetection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    delete (window as any).jstag;
    global.chrome = {
      runtime: {
        sendMessage: vi.fn().mockResolvedValue({}),
      },
      storage: {
        local: {
          get: vi.fn().mockResolvedValue({ extensionState: true }),
          set: vi.fn().mockResolvedValue(undefined),
        },
      },
    } as any;
    mockTagLinkResponder();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('isJstagAvailable', () => {
    it('should resolve true when tagLink reports jstag in the page', async () => {
      (window as any).jstag = { call: vi.fn() };
      await expect(isJstagAvailable()).resolves.toBe(true);
    });

    it('should resolve false when jstag is undefined', async () => {
      delete (window as any).jstag;
      await expect(isJstagAvailable()).resolves.toBe(false);
    });

    it('should resolve false when jstag is null', async () => {
      (window as any).jstag = null;
      await expect(isJstagAvailable()).resolves.toBe(false);
    });

    it('should resolve false for a placeholder jstag without call()', async () => {
      (window as any).jstag = { config: {} };
      await expect(isJstagAvailable()).resolves.toBe(false);
    });

    it('should not read window.jstag from the content script world', async () => {
      // No tagLink answer: even with window.jstag set here, the check must time out to false.
      vi.mocked(window.postMessage).mockImplementation(() => undefined);
      (window as any).jstag = { call: vi.fn() };

      const result = isJstagAvailable(500);
      await vi.advanceTimersByTimeAsync(500);

      await expect(result).resolves.toBe(false);
    });

    it('should ignore responses for other requests and from other sources', async () => {
      vi.mocked(window.postMessage).mockImplementation(() => undefined);

      const result = isJstagAvailable(500);
      const { requestId } = vi.mocked(window.postMessage).mock.calls[0][0] as { requestId: string };
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { action: 'jstagStatus', requestId: 'other', available: true },
          source: window,
        }),
      );
      window.dispatchEvent(
        new MessageEvent('message', { data: { action: 'jstagStatus', requestId, available: true } }),
      );
      await vi.advanceTimersByTimeAsync(500);

      await expect(result).resolves.toBe(false);
    });

    it('should accept the response on pages with an opaque origin, such as file:// and sandboxed ones', async () => {
      vi.stubGlobal('origin', 'null');
      vi.mocked(window.postMessage).mockImplementation(() => undefined);

      const result = isJstagAvailable(500);
      const [request] = vi.mocked(window.postMessage).mock.calls[0] as [{ requestId: string }, string];
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { action: 'jstagStatus', requestId: request.requestId, available: true },
          source: window,
          origin: 'null',
        }),
      );
      await vi.advanceTimersByTimeAsync(500);
      vi.unstubAllGlobals();

      await expect(result).resolves.toBe(true);
    });

    it('should ignore a matching response from another origin, and target its request at this page', async () => {
      vi.mocked(window.postMessage).mockImplementation(() => undefined);

      const result = isJstagAvailable(500);
      const [request, targetOrigin] = vi.mocked(window.postMessage).mock.calls[0] as [{ requestId: string }, string];
      expect(targetOrigin).toBe('/');
      window.dispatchEvent(
        new MessageEvent('message', {
          data: { action: 'jstagStatus', requestId: request.requestId, available: true },
          source: window,
          origin: 'https://evil.example',
        }),
      );
      await vi.advanceTimersByTimeAsync(500);

      await expect(result).resolves.toBe(false);
    });
  });

  describe('notifyAutoDetectionSuccess', () => {
    it('should send message to background with correct payload', async () => {
      const domain = 'example.com';
      await notifyAutoDetectionSuccess(domain);

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: domain,
        confidence: 0.9,
      });
      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: `Notified background of successful detection for: ${domain}` },
      });
    });

    it('should handle sendMessage error gracefully', async () => {
      const domain = 'example.com';
      const error = new Error('Send failed');
      (chrome.runtime.sendMessage as any).mockRejectedValue(error);

      await notifyAutoDetectionSuccess(domain);

      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: 'Error notifying background of successful detection', error: error.message },
      });
    });
  });

  describe('notifyAutoDetectionFailed', () => {
    it('should send failure message to background', async () => {
      const domain = 'example.com';
      await notifyAutoDetectionFailed(domain);

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'autoDetectionFailed',
        domain: domain,
        retryCount: 0,
      });
      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: `Notified background of failed detection for: ${domain}` },
      });
    });

    it('should handle sendMessage error gracefully', async () => {
      const domain = 'example.com';
      const error = new Error('Send failed');
      (chrome.runtime.sendMessage as any).mockRejectedValue(error);

      await notifyAutoDetectionFailed(domain);

      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: 'Error notifying background of failed detection', error: error.message },
      });
    });
  });

  describe('pollForJstag', () => {
    it('should detect jstag on first check', async () => {
      const domain = 'example.com';
      (window as any).jstag = { call: vi.fn() };

      pollForJstag(domain);

      await vi.runAllTimersAsync();

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: domain,
        confidence: 0.9,
      });
    });

    it('should retry and eventually find jstag', async () => {
      const domain = 'example.com';

      pollForJstag(domain);

      await vi.advanceTimersByTimeAsync(JSTAG_POLL_INTERVAL_MS);
      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: `Auto-detection retry 1/${JSTAG_POLL_MAX_RETRIES}` },
      });

      (window as any).jstag = { call: vi.fn() };
      await vi.advanceTimersByTimeAsync(JSTAG_POLL_INTERVAL_MS);

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: domain,
        confidence: 0.9,
      });
    });

    it('should keep polling long enough for a tag that loads after app boot', async () => {
      const domain = 'example.com';

      pollForJstag(domain);

      await vi.advanceTimersByTimeAsync(7000);
      expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();

      (window as any).jstag = { call: vi.fn() };
      await vi.advanceTimersByTimeAsync(JSTAG_POLL_INTERVAL_MS);

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: domain,
        confidence: 0.9,
      });
    });

    it('should fail after max retries', async () => {
      const domain = 'example.com';

      pollForJstag(domain);

      await vi.advanceTimersByTimeAsync((JSTAG_POLL_MAX_RETRIES - 2) * JSTAG_POLL_INTERVAL_MS);
      expect(chrome.runtime.sendMessage).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(2 * JSTAG_POLL_INTERVAL_MS);

      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: 'Auto-detection failed - no jstag found after max retries' },
      });
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'autoDetectionFailed',
        domain: domain,
        retryCount: 0,
      });
    });
  });

  describe('startAutoDetection', () => {
    it('should detect jstag immediately if available', async () => {
      const domain = 'example.com';
      (window as any).jstag = { call: vi.fn() };

      await startAutoDetection(domain);

      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: 'Lytics jstag found immediately' },
      });
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: domain,
        confidence: 0.9,
      });
    });

    it('should start polling if jstag not immediately available', async () => {
      const domain = 'example.com';

      await startAutoDetection(domain);

      expect(EmitLog).toHaveBeenCalledWith({
        name: 'content',
        payload: { msg: `Starting auto-detection for domain: ${domain}` },
      });

      (window as any).jstag = { call: vi.fn() };
      await vi.runAllTimersAsync();

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: domain,
        confidence: 0.9,
      });
    });
  });
});
