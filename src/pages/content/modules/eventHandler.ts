import { EmitLog } from '@src/shared/components/EmitLog';
import extensionStateStorage from '@src/shared/storages/extensionStateStorage';

export const setupConfigEventListener = () => {
  const handleConfigEvent = async function (event) {
    const currentState = await extensionStateStorage.get();
    if (!currentState) {
      EmitLog({ name: 'content', payload: { msg: 'Extension disabled - ignoring config event' } });
      return;
    }

    EmitLog({ name: 'content', payload: { msg: 'Config event received', data: (event as any).detail } });
    const payload = (event as any).detail.data;

    // The background stores it for this page's domain (in session storage, not on disk)
    chrome.runtime.sendMessage({
      action: 'saveTagConfig',
      payload: payload,
    });

    const domain = window.location.hostname;
    EmitLog({
      name: 'content',
      payload: { msg: `Config event received - triggering auto-detection for: ${domain}` },
    });

    chrome.runtime.sendMessage({
      action: 'recordDetection',
      domain: domain,
      confidence: 0.95,
    });
  };
  document.addEventListener('config', handleConfigEvent);
  return handleConfigEvent;
};

export const setupEntityEventListener = () => {
  const handleEntityEvent = async function (event) {
    const currentState = await extensionStateStorage.get();
    if (!currentState) {
      EmitLog({ name: 'content', payload: { msg: 'Extension disabled - ignoring entity event' } });
      return;
    }

    const payload = (event as any).detail.data;

    // The background stores it for this page's domain (in session storage, not on disk)
    chrome.runtime.sendMessage({
      action: 'saveEntity',
      payload: payload,
    });
  };
  document.addEventListener('entity', handleEntityEvent);
  return handleEntityEvent;
};
