import { vi } from 'vitest';

import type { LyticsTokenConnection, LyticsTokenConnections } from '@root/src/shared/storages/tokenStorage';

/*
 * An in-memory stand-in for the session-storage token store. Use it with:
 *
 *   vi.mock('@root/src/shared/storages/tokenStorage', async () => {
 *     const { memoryTokenStore } = await import('@root/test-utils/memoryTokenStore');
 *     return { lyticsTokenStore: memoryTokenStore, default: memoryTokenStore };
 *   });
 */

let connections: LyticsTokenConnections | null = {};
let listeners: Array<() => void> = [];
const emit = () => listeners.forEach(listener => listener());

export const memoryTokenStore = {
  get: async () => connections ?? {},
  set: async () => undefined,
  getSnapshot: () => connections,
  subscribe: (listener: () => void) => {
    listeners = [...listeners, listener];
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  },
  connect: vi.fn(async (accountId: string, connection: LyticsTokenConnection) => {
    connections = { ...(connections ?? {}), [accountId]: connection };
    emit();
  }),
  disconnect: vi.fn(async (accountId: string) => {
    connections = Object.fromEntries(Object.entries(connections ?? {}).filter(([id]) => id !== accountId));
    emit();
  }),
};

/** Starts a test with these tokens connected, and no calls recorded. */
export const resetMemoryTokenStore = (value: LyticsTokenConnections = {}) => {
  connections = value;
  listeners = [];
  memoryTokenStore.connect.mockClear();
  memoryTokenStore.disconnect.mockClear();
};
