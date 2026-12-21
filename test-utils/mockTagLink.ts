import { vi } from 'vitest';

interface JstagStatusRequest {
  action?: string;
  requestId?: string;
}

interface PageWindow {
  jstag?: { call?: unknown } | null;
}

/**
 * Simulates the injected tagLink script answering the content script's jstag status requests,
 * based on the current window.jstag. jsdom's postMessage never sets event.source or event.origin,
 * so the response is dispatched directly (and synchronously) instead.
 */
export const mockTagLinkResponder = () =>
  vi.spyOn(window, 'postMessage').mockImplementation((message: unknown) => {
    const request = message as JstagStatusRequest | null;
    if (request?.action !== 'getJstagStatus') return;

    const jstag = (window as unknown as PageWindow).jstag;
    window.dispatchEvent(
      new MessageEvent('message', {
        data: { action: 'jstagStatus', requestId: request.requestId, available: typeof jstag?.call === 'function' },
        source: window,
        origin: window.location.origin,
      }),
    );
  });
