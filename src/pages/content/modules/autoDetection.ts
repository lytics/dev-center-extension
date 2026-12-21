import { EmitLog } from '@src/shared/components/EmitLog';
import extensionStateStorage from '@src/shared/storages/extensionStateStorage';

export const JSTAG_STATUS_REQUEST = 'getJstagStatus';
export const JSTAG_STATUS_RESPONSE = 'jstagStatus';
const JSTAG_STATUS_TIMEOUT_MS = 500;

interface JstagStatusResponse {
  action: typeof JSTAG_STATUS_RESPONSE;
  requestId: string;
  available: boolean;
}

const isJstagStatusResponse = (data: unknown, requestId: string): data is JstagStatusResponse => {
  if (typeof data !== 'object' || data === null) return false;
  const message = data as Partial<JstagStatusResponse>;
  return (
    message.action === JSTAG_STATUS_RESPONSE &&
    message.requestId === requestId &&
    typeof message.available === 'boolean'
  );
};

/**
 * Content scripts run in an isolated world, so the page's window.jstag is not visible here.
 * Ask the injected tagLink script (which runs in the page's main world) instead. Resolves false
 * if tagLink has not loaded yet or does not answer within the timeout.
 */
export const isJstagAvailable = (timeoutMs: number = JSTAG_STATUS_TIMEOUT_MS): Promise<boolean> => {
  return new Promise(resolve => {
    const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const finish = (available: boolean) => {
      clearTimeout(timeoutId);
      window.removeEventListener('message', handleMessage);
      resolve(available);
    };

    function handleMessage(event: MessageEvent) {
      if (event.source !== window || event.origin !== window.location.origin) return;
      if (!isJstagStatusResponse(event.data, requestId)) return;
      finish(event.data.available);
    }

    window.addEventListener('message', handleMessage);
    const timeoutId = setTimeout(() => finish(false), timeoutMs);
    window.postMessage({ action: JSTAG_STATUS_REQUEST, requestId }, '/');
  });
};

// ~30s window, matching tagLink: single-page apps often load jstag only after their own
// boot/auth, which can take well over a few seconds.
export const JSTAG_POLL_MAX_RETRIES = 30;
export const JSTAG_POLL_INTERVAL_MS = 1000;

export const pollForJstag = (domain: string): void => {
  let retryCount = 0;
  const maxRetries = JSTAG_POLL_MAX_RETRIES;
  const retryInterval = JSTAG_POLL_INTERVAL_MS;

  const checkForJstag = async () => {
    const isEnabled = await extensionStateStorage.get();
    if (!isEnabled) {
      EmitLog({ name: 'content', payload: { msg: 'Extension disabled - stopping auto-detection polling' } });
      return;
    }

    retryCount++;

    if (await isJstagAvailable()) {
      EmitLog({ name: 'content', payload: { msg: 'Lytics jstag detected during auto-detection' } });
      await notifyAutoDetectionSuccess(domain);
      return;
    }

    if (retryCount < maxRetries) {
      EmitLog({ name: 'content', payload: { msg: `Auto-detection retry ${retryCount}/${maxRetries}` } });
      setTimeout(checkForJstag, retryInterval);
    } else {
      EmitLog({ name: 'content', payload: { msg: 'Auto-detection failed - no jstag found after max retries' } });
      await notifyAutoDetectionFailed(domain);
    }
  };

  checkForJstag();
};

export const startAutoDetection = async (domain: string): Promise<void> => {
  const isEnabled = await extensionStateStorage.get();
  if (!isEnabled) {
    EmitLog({ name: 'content', payload: { msg: 'Extension disabled - skipping auto-detection', domain } });
    return;
  }

  EmitLog({ name: 'content', payload: { msg: `Starting auto-detection for domain: ${domain}` } });

  if (await isJstagAvailable()) {
    EmitLog({ name: 'content', payload: { msg: 'Lytics jstag found immediately' } });
    await notifyAutoDetectionSuccess(domain);
    return;
  }

  pollForJstag(domain);
};

export const notifyAutoDetectionSuccess = async (domain: string): Promise<void> => {
  const isEnabled = await extensionStateStorage.get();
  if (!isEnabled) {
    EmitLog({ name: 'content', payload: { msg: 'Extension disabled - not notifying detection success', domain } });
    return;
  }

  try {
    await chrome.runtime.sendMessage({
      action: 'recordDetection',
      domain: domain,
      confidence: 0.9,
    });
    EmitLog({ name: 'content', payload: { msg: `Notified background of successful detection for: ${domain}` } });
  } catch (error) {
    EmitLog({
      name: 'content',
      payload: { msg: 'Error notifying background of successful detection', error: error.message },
    });
  }
};

export const notifyAutoDetectionFailed = async (domain: string): Promise<void> => {
  const isEnabled = await extensionStateStorage.get();
  if (!isEnabled) {
    EmitLog({ name: 'content', payload: { msg: 'Extension disabled - not notifying detection failure', domain } });
    return;
  }

  try {
    await chrome.runtime.sendMessage({
      action: 'autoDetectionFailed',
      domain: domain,
      retryCount: 0,
    });
    EmitLog({ name: 'content', payload: { msg: `Notified background of failed detection for: ${domain}` } });
  } catch (error) {
    EmitLog({
      name: 'content',
      payload: { msg: 'Error notifying background of failed detection', error: error.message },
    });
  }
};
