import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  JSTAG_POLL_INTERVAL_MS,
  JSTAG_POLL_MAX_RETRIES,
  isJstagAvailable,
  notifyAutoDetectionFailed,
  notifyAutoDetectionSuccess,
  pollForJstag,
  startAutoDetection,
} from '../modules/autoDetection';

import { mockTagLinkResponder } from '@root/test-utils/mockTagLink';

// Mock EmitLog
vi.mock('@src/shared/components/EmitLog', () => ({
  EmitLog: vi.fn(),
}));

// Mock storage modules
vi.mock('@src/shared/storages/entityStorage', () => ({
  default: {
    set: vi.fn().mockResolvedValue(undefined),
    get: vi.fn().mockResolvedValue({}),
    clear: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@src/shared/storages/tagConfigStorage', () => ({
  default: {
    set: vi.fn().mockResolvedValue(undefined),
    get: vi.fn().mockResolvedValue({}),
    clear: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@src/shared/storages/extensionStateStorage', () => ({
  default: {
    get: vi.fn().mockResolvedValue(true),
    set: vi.fn().mockResolvedValue(undefined),
    subscribe: vi.fn(() => vi.fn()), // Returns unsubscribe function
  },
}));

// Mock chrome.runtime
global.chrome = {
  runtime: {
    sendMessage: vi.fn(),
    getURL: vi.fn(),
  },
} as any;

// Mock window.location
Object.defineProperty(window, 'location', {
  value: { hostname: 'example.com' },
  writable: true,
});

// Mock document methods used in the component
Object.defineProperty(document, 'createElement', {
  writable: true,
  value: vi.fn(() => ({
    onload: null,
    onerror: null,
    remove: vi.fn(),
  })),
});

Object.defineProperty(document, 'documentElement', {
  writable: true,
  value: { appendChild: vi.fn() },
});

Object.defineProperty(document, 'addEventListener', {
  writable: true,
  value: vi.fn(),
});

describe('Auto-Detection Functions', () => {
  let mockChromeRuntime: any;
  let mockExtensionStateStorage: any;

  beforeEach(async () => {
    vi.clearAllMocks();

    // Setup Chrome API mocks
    global.chrome = {
      runtime: {
        sendMessage: vi.fn().mockResolvedValue({ success: true }),
        getURL: vi.fn().mockReturnValue('chrome-extension://test/path'),
      },
    } as any;

    mockChromeRuntime = global.chrome.runtime;

    // Mock window.jstag property
    Object.defineProperty(window, 'jstag', {
      writable: true,
      value: undefined,
    });

    // Get the mocked extension state storage and ensure it returns true by default
    const extensionStateStorage = await import('@src/shared/storages/extensionStateStorage');
    mockExtensionStateStorage = extensionStateStorage.default;
    vi.mocked(mockExtensionStateStorage.get).mockResolvedValue(true);

    mockTagLinkResponder();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  describe('isJstagAvailable', () => {
    test('should resolve true when jstag is available in the page', async () => {
      // Setup jstag as available
      (window as any).jstag = { call: vi.fn() };

      await expect(isJstagAvailable()).resolves.toBe(true);
    });

    test('should resolve false when jstag is not available in the page', async () => {
      // Ensure jstag is undefined
      (window as any).jstag = undefined;

      await expect(isJstagAvailable()).resolves.toBe(false);
    });

    test('should resolve false when jstag is null', async () => {
      (window as any).jstag = null;

      await expect(isJstagAvailable()).resolves.toBe(false);
    });
  });

  describe('pollForJstag', () => {
    test('should detect jstag immediately and notify success', async () => {
      // Setup jstag as available
      (window as any).jstag = { call: vi.fn() };

      pollForJstag('example.com');

      // Wait for next tick to allow async operations
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });

    test('should poll and detect jstag after retries', async () => {
      vi.useFakeTimers();
      // Setup jstag as initially unavailable, then available after some time
      (window as any).jstag = undefined;

      // Start polling
      pollForJstag('example.com');
      await vi.advanceTimersByTimeAsync(JSTAG_POLL_INTERVAL_MS);

      // Make jstag available
      (window as any).jstag = { call: vi.fn() };

      // Wait for the next poll to detect it
      await vi.advanceTimersByTimeAsync(JSTAG_POLL_INTERVAL_MS);

      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });

    test('should fail after max retries and notify failure', async () => {
      vi.useFakeTimers();
      // Ensure jstag remains unavailable
      (window as any).jstag = undefined;

      pollForJstag('example.com');

      // Wait for all retries to complete
      await vi.advanceTimersByTimeAsync(JSTAG_POLL_MAX_RETRIES * JSTAG_POLL_INTERVAL_MS);

      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'autoDetectionFailed',
        domain: 'example.com',
        retryCount: 0,
      });
    });

    test('should handle sendMessage errors gracefully', async () => {
      // Setup jstag as available but sendMessage to fail
      (window as any).jstag = { call: vi.fn() };
      mockChromeRuntime.sendMessage.mockRejectedValue(new Error('Network error'));

      pollForJstag('example.com');

      // Wait for detection
      await new Promise(resolve => setTimeout(resolve, 100));

      // Should have attempted to send message despite error
      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });
  });

  describe('startAutoDetection', () => {
    test('should detect jstag immediately when available', async () => {
      // Setup jstag as available
      (window as any).jstag = { call: vi.fn() };

      await startAutoDetection('example.com');

      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });

    test('should start polling when jstag is not immediately available', async () => {
      // Setup jstag as unavailable
      (window as any).jstag = undefined;

      await startAutoDetection('example.com');

      // Should not have sent success message immediately
      expect(mockChromeRuntime.sendMessage).not.toHaveBeenCalled();
    });

    test('should handle sendMessage errors during immediate detection', async () => {
      // Setup jstag as available but sendMessage to fail
      (window as any).jstag = { call: vi.fn() };
      mockChromeRuntime.sendMessage.mockRejectedValue(new Error('Network error'));

      await startAutoDetection('example.com');

      // Should have attempted to send message despite error
      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });
  });

  describe('notifyAutoDetectionSuccess', () => {
    test('should send success message to background', async () => {
      await notifyAutoDetectionSuccess('example.com');

      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });

    test('should handle sendMessage errors gracefully', async () => {
      mockChromeRuntime.sendMessage.mockRejectedValue(new Error('Network error'));

      await notifyAutoDetectionSuccess('example.com');

      // Function should not throw despite error
      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });
  });

  describe('notifyAutoDetectionFailed', () => {
    test('should send failure message to background', async () => {
      await notifyAutoDetectionFailed('example.com');

      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'autoDetectionFailed',
        domain: 'example.com',
        retryCount: 0,
      });
    });

    test('should handle sendMessage errors gracefully', async () => {
      mockChromeRuntime.sendMessage.mockRejectedValue(new Error('Network error'));

      await notifyAutoDetectionFailed('example.com');

      // Function should not throw despite error
      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'autoDetectionFailed',
        domain: 'example.com',
        retryCount: 0,
      });
    });
  });

  describe('Extension State Guards', () => {
    test('should respect extension state when disabled', async () => {
      // Mock extension as disabled
      vi.mocked(mockExtensionStateStorage.get).mockResolvedValue(false);

      // Setup jstag as available
      (window as any).jstag = { call: vi.fn() };

      // Attempt auto-detection
      await startAutoDetection('example.com');

      // Should not send message when disabled
      expect(mockChromeRuntime.sendMessage).not.toHaveBeenCalled();
    });

    test('should allow operations when extension is enabled', async () => {
      // Mock extension as enabled (already set in beforeEach, but being explicit)
      vi.mocked(mockExtensionStateStorage.get).mockResolvedValue(true);

      // Setup jstag as available
      (window as any).jstag = { call: vi.fn() };

      // Attempt auto-detection
      await startAutoDetection('example.com');

      // Should successfully send detection message
      expect(mockChromeRuntime.sendMessage).toHaveBeenCalledWith({
        action: 'recordDetection',
        domain: 'example.com',
        confidence: 0.9,
      });
    });

    test('should stop polling when extension is disabled mid-detection', async () => {
      vi.useFakeTimers();
      // Setup jstag as unavailable initially
      (window as any).jstag = undefined;

      // Start polling
      pollForJstag('example.com');
      await vi.advanceTimersByTimeAsync(0);

      // Disable extension mid-detection
      vi.mocked(mockExtensionStateStorage.get).mockResolvedValue(false);

      // Run past the whole polling window
      await vi.advanceTimersByTimeAsync(JSTAG_POLL_MAX_RETRIES * JSTAG_POLL_INTERVAL_MS);

      // Should not have sent any messages
      expect(mockChromeRuntime.sendMessage).not.toHaveBeenCalled();
    });
  });
});
