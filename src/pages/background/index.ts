import 'webextension-polyfill';

import { currentTabAutoDetector } from '@root/src/pages/background/currentTabAutoDetector';
import { createNetworkTrafficHandler } from '@root/src/pages/background/lyticsNetworkHandler';
import { getSenderDomain, toConfidence } from '@root/src/pages/background/senderDomain';
import { EmitLog } from '@root/src/shared/components/EmitLog';
import { autoDetectedDomainsStore } from '@src/shared/storages/autoDetectedDomainsStorage';
import { domainStore } from '@src/shared/storages/extensionDomainStorage';
import extensionStateStorage from '@src/shared/storages/extensionStateStorage';
import { removeLegacyStorage } from '@src/shared/storages/legacyStorage';
import domainStateStore from '@src/shared/storages/tabStateStorage';

import { messageBroker } from '../../shared/message-broker';
import { IMessage } from '../../shared/message-broker/types';

// --------------------------------------------------------
// Service Worker Keep-Alive Mechanism
// --------------------------------------------------------
let keepAliveInterval: NodeJS.Timeout | null = null;

/**
 * Starts the keep-alive mechanism to prevent service worker from going inactive
 * Chrome Manifest V3 service workers can become inactive after ~30 seconds of inactivity
 * This function pings the Chrome API every 20 seconds to keep the worker alive
 */
const startKeepAlive = () => {
  // Clear any existing interval
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
  }

  // Ping every 20 seconds to prevent service worker from going inactive
  keepAliveInterval = setInterval(() => {
    chrome.runtime.getPlatformInfo(() => {
      // Just accessing chrome API keeps the worker alive
      EmitLog({ name: 'background', payload: { msg: 'Keep-alive ping' } });
    });
  }, 20000); // 20 seconds

  EmitLog({ name: 'background', payload: { msg: 'Keep-alive mechanism started' } });
};

/**
 * Stops the keep-alive mechanism when extension is disabled
 */
const stopKeepAlive = () => {
  if (keepAliveInterval) {
    clearInterval(keepAliveInterval);
    keepAliveInterval = null;
    EmitLog({ name: 'background', payload: { msg: 'Keep-alive mechanism stopped' } });
  }
};

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch(error => console.error(error));

chrome.tabs.onUpdated.addListener(async (tabId, info, tab) => {
  if (!tab.url) return;
  try {
    await chrome.sidePanel.setOptions({
      tabId,
      path: 'src/pages/sidepanel/index.html',
      enabled: true,
    });
  } catch (error) {
    EmitLog({ name: 'background', payload: { msg: 'Failed to set side panel options', error: error.message, tabId } });
  }
});

// --------------------------------------------------------
// Handle State Management
// --------------------------------------------------------
const handleStateChange = () => {
  extensionStateStorage
    .get()
    .then(state => {
      try {
        if (state === true) {
          chrome.action
            .setIcon({
              path: {
                '16': '../../../assets/img/icon-active.png',
                '48': '../../../assets/img/icon-active.png',
                '128': '../../../assets/img/icon-active.png',
              },
            })
            .catch(error => {
              EmitLog({ name: 'background', payload: { msg: 'Failed to set active icon', error: error.message } });
            });
          EmitLog({ name: 'background', payload: { msg: 'Extension Activated' } });
          clearAllThings();

          // Start keep-alive mechanism to prevent service worker from going inactive
          startKeepAlive();

          try {
            chrome.webRequest.onBeforeRequest.addListener(
              handleNetworkTraffic,
              {
                urls: ['*://*.lytics.io/*'],
              },
              ['requestBody'],
            );
          } catch (error) {
            EmitLog({
              name: 'background',
              payload: { msg: 'Failed to add web request listener', error: error.message },
            });
          }
        } else {
          chrome.action
            .setIcon({
              path: {
                '16': '../../../assets/img/icon-inactive.png',
                '48': '../../../assets/img/icon-inactive.png',
                '128': '../../../assets/img/icon-inactive.png',
              },
            })
            .catch(error => {
              EmitLog({ name: 'background', payload: { msg: 'Failed to set inactive icon', error: error.message } });
            });
          EmitLog({ name: 'background', payload: { msg: 'Extension Deactivated' } });
          clearAllThings();

          // Stop keep-alive mechanism when extension is disabled
          stopKeepAlive();

          try {
            chrome.webRequest.onBeforeRequest.removeListener(handleNetworkTraffic);
          } catch (error) {
            EmitLog({
              name: 'background',
              payload: { msg: 'Failed to remove web request listener', error: error.message },
            });
          }
        }
      } catch (error) {
        EmitLog({ name: 'background', payload: { msg: 'Error in handleStateChange', error: error.message } });
      }
    })
    .catch(error => {
      EmitLog({ name: 'background', payload: { msg: 'Failed to get extension state', error: error.message } });
    });
};
extensionStateStorage.subscribe(handleStateChange);

// --------------------------------------------------------
// Handle Storage Clear on Tab Change
// --------------------------------------------------------
const clearAllThings = () => {
  void removeLegacyStorage();
  domainStore.clear();
};

// --------------------------------------------------------
// Handle Listen for Requests to lytics.io
// --------------------------------------------------------
const handleNetworkTraffic = createNetworkTrafficHandler();

// --------------------------------------------------------
// Handle Auto-Detection Messages
// --------------------------------------------------------
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'autoDetectionSuccess') {
    EmitLog({
      name: 'background',
      payload: {
        msg: 'Auto-detection success',
        domain: message.domain,
        confidence: message.confidence,
      },
    });
    sendResponse({ success: true });
  }

  if (message.action === 'autoDetectionFailed') {
    EmitLog({
      name: 'background',
      payload: {
        msg: 'Auto-detection failed',
        domain: message.domain,
        retryCount: message.retryCount,
      },
    });
    sendResponse({ success: true });
  }
});

// --------------------------------------------------------
// Handle Extension Lifecycle
// --------------------------------------------------------
chrome.runtime.onInstalled.addListener(async () => {
  EmitLog({ name: 'background', payload: { msg: 'Extension installed/updated' } });
  // Drop data older versions kept on disk (tag configs, profiles, collect payloads from every site)
  await removeLegacyStorage();
  // Clear cache and re-detect on installation/update
  await currentTabAutoDetector.clearCacheAndRedetect();
  // Run cleanup on storage
  await autoDetectedDomainsStore.cleanup();
});

chrome.runtime.onSuspend.addListener(() => {
  EmitLog({ name: 'background', payload: { msg: 'Extension suspending' } });
  // Stop keep-alive on suspension
  stopKeepAlive();
});

// --------------------------------------------------------
// Initialize Keep-Alive on Service Worker Startup
// --------------------------------------------------------
// When the service worker first loads, check if extension is enabled
// and start keep-alive mechanism if needed
extensionStateStorage
  .get()
  .then(state => {
    if (state === true) {
      EmitLog({
        name: 'background',
        payload: { msg: 'Service worker initialized - extension is enabled, starting keep-alive' },
      });
      startKeepAlive();
    } else {
      EmitLog({ name: 'background', payload: { msg: 'Service worker initialized - extension is disabled' } });
    }
  })
  .catch(error => {
    EmitLog({
      name: 'background',
      payload: { msg: 'Failed to check extension state on service worker startup', error: error.message },
    });
  });

// --------------------------------------------------------
// Current Tab Auto-Detection
// --------------------------------------------------------

// Current tab auto-detection monitoring - only when extension is enabled
chrome.tabs.onActivated.addListener(activeInfo => {
  extensionStateStorage
    .get()
    .then(state => {
      try {
        if (state === true) {
          currentTabAutoDetector.onTabActivated(activeInfo);
        }
      } catch (error) {
        EmitLog({
          name: 'background',
          payload: { msg: 'Error in tab activation handler', error: error.message, tabId: activeInfo?.tabId },
        });
      }
    })
    .catch(error => {
      EmitLog({
        name: 'background',
        payload: { msg: 'Failed to get extension state for tab activation', error: error.message },
      });
    });
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  extensionStateStorage
    .get()
    .then(state => {
      try {
        if (state === true) {
          currentTabAutoDetector.onTabUpdated(tabId, changeInfo, tab);
        }
      } catch (error) {
        EmitLog({ name: 'background', payload: { msg: 'Error in tab update handler', error: error.message, tabId } });
      }
    })
    .catch(error => {
      EmitLog({
        name: 'background',
        payload: { msg: 'Failed to get extension state for tab update', error: error.message },
      });
    });
});

// Handle detection success messages from content scripts.
// The domain always comes from the sender's tab (getSenderDomain), never from the message, so a page can only
// report on itself.
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  try {
    if (message.action === 'autoDetectionSuccess') {
      const domain = getSenderDomain(sender);
      if (domain) {
        await currentTabAutoDetector.recordDetection(domain, toConfidence(message.confidence));
      }
      sendResponse({ success: true });
    }

    if (message.action === 'recordDetection') {
      const domain = getSenderDomain(sender);
      if (domain) {
        const confidence = toConfidence(message.confidence);

        // Record in both the current tab detector and the persistent storage (for UI display)
        await currentTabAutoDetector.recordDetection(domain, confidence);
        await autoDetectedDomainsStore.recordDomain(domain, confidence);

        EmitLog({
          name: 'background',
          payload: { msg: 'Auto-detection recorded in persistent storage', domain, confidence },
        });
      }
      sendResponse({ success: true });
    }

    // Handle tagConfig save from content script
    if (message.action === 'saveTagConfig') {
      const tabId = sender.tab?.id?.toString();
      const domain = getSenderDomain(sender);
      if (tabId && domain && message.payload) {
        // Parse the payload if it's a string (tagLink sends stringified data)
        let parsedConfig = message.payload;
        if (typeof message.payload === 'string') {
          try {
            parsedConfig = JSON.parse(message.payload);
          } catch (error) {
            EmitLog({
              name: 'background',
              payload: { msg: `Error parsing tag config`, error: error.message },
            });
            sendResponse({ success: false, error: 'Invalid JSON' });
            return;
          }
        }

        // Save to domain state (shared across all tabs on this domain)
        await domainStateStore.updateDomainState(domain, {
          tagConfig: parsedConfig,
        });
        EmitLog({
          name: 'background',
          payload: {
            msg: `Tag config saved for domain ${domain}`,
            hasData: Object.keys(parsedConfig).length > 0,
            tabId,
          },
        });
      }
      sendResponse({ success: true });
    }

    // Handle entity save from content script
    if (message.action === 'saveEntity') {
      const tabId = sender.tab?.id?.toString();
      const domain = getSenderDomain(sender);
      if (tabId && domain && message.payload) {
        // Parse the payload if it's a string (tagLink sends stringified data)
        let parsedProfile = message.payload;
        if (typeof message.payload === 'string') {
          try {
            parsedProfile = JSON.parse(message.payload);
          } catch (error) {
            EmitLog({
              name: 'background',
              payload: { msg: `Error parsing entity profile`, error: error.message },
            });
            sendResponse({ success: false, error: 'Invalid JSON' });
            return;
          }
        }

        // Save to domain state (shared across all tabs on this domain)
        await domainStateStore.updateDomainState(domain, {
          profile: parsedProfile,
        });
        EmitLog({
          name: 'background',
          payload: { msg: `Entity profile saved for domain ${domain}`, tabId },
        });
      }
      sendResponse({ success: true });
    }
  } catch (error) {
    EmitLog({
      name: 'background',
      payload: { msg: 'Error handling detection message', error: error.message, action: message?.action },
    });
    sendResponse({ success: false, error: error.message });
  }

  // Return true for async operations
  return true;
});

// --------------------------------------------------------
// Per-Domain Storage Cleanup
// --------------------------------------------------------

// Unregister tab from domain when tab is closed
chrome.tabs.onRemoved.addListener(async (tabId: number) => {
  try {
    const tabIdStr = tabId.toString();

    // Get all domains and unregister this tab from each
    const allDomains = await domainStateStore.getAllDomains();
    for (const domain of allDomains) {
      await domainStateStore.unregisterTab(domain, tabIdStr);
    }

    // Immediately cleanup domains with no active tabs
    await domainStateStore.cleanupInactiveDomains();

    EmitLog({
      name: 'background',
      payload: { msg: `Tab ${tabIdStr} closed, unregistered and cleaned up inactive domains` },
    });
  } catch (error) {
    EmitLog({
      name: 'background',
      payload: { msg: 'Error cleaning up closed tab', error: error.message, tabId },
    });
  }
});

// Periodic cleanup of inactive domains (every 60 seconds)
setInterval(async () => {
  try {
    await domainStateStore.cleanupInactiveDomains();
  } catch (error) {
    EmitLog({
      name: 'background',
      payload: { msg: 'Error in periodic domain cleanup', error: error.message },
    });
  }
}, 60000);
messageBroker.handle('GET_CONFIG', async (message: IMessage) => {
  const tabMessage: IMessage = {
    key: 'GET_CONFIG',
  };

  return await messageBroker.sendToTab(message.payload.currentTabId, tabMessage);
});
