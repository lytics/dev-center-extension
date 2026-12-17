import { describe, expect, it, vi } from 'vitest';

vi.mock('@crxjs/vite-plugin', () => ({ defineManifest: <T>(manifest: T): T => manifest }));

describe('manifest', () => {
  it('requests only the permissions the extension uses', async () => {
    // defineManifest is mocked to return the object itself
    const manifest = (await import('@root/manifest.config')).default as unknown as chrome.runtime.ManifestV3;

    // Adding one shows users a new install warning. Add it here on purpose, with a reason in the manifest.
    expect(manifest.permissions).toEqual(['storage', 'webRequest', 'sidePanel']);
    expect(manifest).not.toHaveProperty('declarative_net_request');
    expect(manifest).not.toHaveProperty('externally_connectable');
  });
});
