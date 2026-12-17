import { afterEach, describe, expect, it, vi } from 'vitest';

import { LEGACY_LOCAL_STORAGE_KEYS, removeLegacyStorage } from './legacyStorage';

vi.mock('@root/src/shared/components/EmitLog', () => ({ EmitLog: vi.fn() }));

describe('removeLegacyStorage', () => {
  const local = chrome.storage.local as unknown as { remove?: ReturnType<typeof vi.fn> };

  afterEach(() => {
    delete local.remove;
  });

  it('removes the keys earlier versions used for tag configs, profiles and activity', async () => {
    local.remove = vi.fn().mockResolvedValue(undefined);

    await removeLegacyStorage();

    expect(local.remove).toHaveBeenCalledWith(['tagConfigStorage', 'entityStorage', 'tagActivityStorage']);
    expect(LEGACY_LOCAL_STORAGE_KEYS).toHaveLength(3);
  });

  it('does not throw when removal fails', async () => {
    local.remove = vi.fn().mockRejectedValue(new Error('quota'));

    await expect(removeLegacyStorage()).resolves.toBeUndefined();
  });
});
