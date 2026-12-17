import { EmitLog } from '@root/src/shared/components/EmitLog';

/**
 * chrome.storage.local keys that earlier versions wrote and nothing reads any more.
 *
 * They held the last tag config, visitor profile and every collect payload from every site, on disk and with no
 * size limit. Per-domain data now lives in session storage (tabStateStorage), so these are only ever removed.
 */
export const LEGACY_LOCAL_STORAGE_KEYS = ['tagConfigStorage', 'entityStorage', 'tagActivityStorage'];

/**
 * Removes the legacy keys. Called on install/update, so existing installs drop the data, and whenever the
 * extension is turned on or off.
 */
export const removeLegacyStorage = async (): Promise<void> => {
  try {
    await chrome.storage.local.remove(LEGACY_LOCAL_STORAGE_KEYS);
  } catch (error) {
    EmitLog({
      name: 'background',
      payload: { msg: 'Failed to remove legacy storage', error: (error as Error).message },
    });
  }
};
