import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createNetworkTrafficHandler } from './lyticsNetworkHandler';
import domainStateStore from '@src/shared/storages/tabStateStorage';
import tagActivityStore from '@src/shared/storages/tagActivityStorage';

vi.mock('@root/src/shared/components/EmitLog', () => ({ EmitLog: vi.fn() }));
vi.mock('@src/shared/storages/tagActivityStorage', () => ({ default: { add: vi.fn() } }));
vi.mock('@src/shared/storages/tabStateStorage', () => ({
  default: {
    registerTab: vi.fn(),
    getDomainState: vi.fn(),
    setDomainState: vi.fn(),
    addEvent: vi.fn(),
  },
}));

const TAG_URL = 'https://c.lytics.io/api/tag/abc123/latest.min.js';

describe('createNetworkTrafficHandler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(domainStateStore.getDomainState).mockResolvedValue({ domain: 'example.com', isPinned: false } as never);
  });

  it('records Lytics events for a domain that was never pinned', async () => {
    const handle = createNetworkTrafficHandler();

    handle({ tabId: 7, initiator: 'https://example.com', url: TAG_URL });

    await vi.waitFor(() => expect(domainStateStore.addEvent).toHaveBeenCalledTimes(1));
    expect(domainStateStore.registerTab).toHaveBeenCalledWith('example.com', '7');
    expect(vi.mocked(domainStateStore.addEvent).mock.calls[0][0]).toBe('example.com');
    expect(vi.mocked(domainStateStore.addEvent).mock.calls[0][1]).toMatchObject({ type: 'load-js-tag' });
    expect(tagActivityStore.add).toHaveBeenCalledTimes(1);
  });

  it('initializes state for a domain seen for the first time', async () => {
    vi.mocked(domainStateStore.getDomainState).mockResolvedValue(null);
    const handle = createNetworkTrafficHandler();

    handle({ tabId: 7, initiator: 'https://new.example.com', url: TAG_URL });

    await vi.waitFor(() => expect(domainStateStore.addEvent).toHaveBeenCalledTimes(1));
    expect(domainStateStore.setDomainState).toHaveBeenCalledWith(
      'new.example.com',
      expect.objectContaining({ activeTabIds: ['7'] }),
    );
  });

  it('ignores requests without a tab or initiator', async () => {
    const handle = createNetworkTrafficHandler();

    handle({ initiator: 'https://example.com', url: TAG_URL });
    handle({ tabId: 7, url: TAG_URL });
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(domainStateStore.registerTab).not.toHaveBeenCalled();
    expect(domainStateStore.addEvent).not.toHaveBeenCalled();
  });

  it('does not store requests that are not Lytics tag traffic', async () => {
    const handle = createNetworkTrafficHandler();

    handle({ tabId: 7, initiator: 'https://example.com', url: 'https://api.lytics.io/api/account' });
    await vi.waitFor(() => expect(domainStateStore.registerTab).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 0));

    expect(domainStateStore.addEvent).not.toHaveBeenCalled();
  });
});
