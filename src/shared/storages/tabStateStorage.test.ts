import { describe, expect, it, vi } from 'vitest';

vi.mock('@src/shared/components/EmitLog', () => ({ EmitLog: vi.fn() }));

describe('tabStateStorage', () => {
  it('does not open session storage to content scripts', async () => {
    vi.resetModules();
    vi.mocked(chrome.storage.session.setAccessLevel).mockClear();

    await import('./tabStateStorage');

    expect(chrome.storage.session.setAccessLevel).not.toHaveBeenCalled();
  });
});
